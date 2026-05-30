import { Transaction, DedupeResult } from './types';
import { parseSMS } from './sms-parser-index';
import { deduplicationEngine } from './dedup-engine';
import { normalizeMerchantName } from './merchant-normalizer';
import { getDatabaseInstance } from './db-client';
import { v4 as uuidv4 } from 'uuid';
import { useAppState } from './useAppState';

/**
 * Transaction Ingestion Pipeline
 * Orchestrates: Parse → Dedup → Categorize → Validate → Store
 */

export interface IngestResult {
  transactionId: string;
  status: 'created' | 'duplicate' | 'possibleDuplicate' | 'error';
  transaction: Transaction | null;
  duplicateId?: string;
  possibleDuplicateIds?: string[];
  error?: string;
}

export class TransactionIngestPipeline {
  private db = getDatabaseInstance();
  private categoryMap: Map<string, { category: string; subcategory?: string }> = new Map();
  private merchantCorrections: Map<string, { category: string; subcategory?: string }> = new Map();

  /**
   * Initialize pipeline: load category data from database
   */
  async initialize(): Promise<void> {
    try {
      // Load merchant category map
      const mapData = await this.db.query<{
        merchantNormalized: string;
        category: string;
        subcategory?: string;
      }>('SELECT merchantNormalized, category, subcategory FROM merchantCategoryMap');

      for (const item of mapData) {
        this.categoryMap.set(item.merchantNormalized, {
          category: item.category,
          subcategory: item.subcategory,
        });
      }

      // Load merchant corrections
      const corrections = await this.db.query<{
        merchantNormalized: string;
        correctCategory: string;
        correctSubcategory?: string;
      }>('SELECT merchantNormalized, correctCategory, correctSubcategory FROM merchantCorrections');

      for (const correction of corrections) {
        this.merchantCorrections.set(correction.merchantNormalized, {
          category: correction.correctCategory,
          subcategory: correction.correctSubcategory,
        });
      }

      console.log(`Loaded ${this.categoryMap.size} merchant mappings and ${this.merchantCorrections.size} corrections`);
    } catch (error) {
      console.error('Pipeline initialization failed:', error);
      throw error;
    }
  }

  /**
   * Step 1: Parse SMS message
   */
  private parseSMSMessage(smsBody: string): Partial<Transaction> | null {
    return parseSMS(smsBody);
  }

  /**
   * Step 2: Deduplication check
   */
  private async checkDuplicates(
    txn: Partial<Transaction>,
    existingTransactions: Transaction[]
  ): Promise<DedupeResult> {
    return deduplicationEngine.findDuplicates(txn, existingTransactions, 5);
  }

  /**
   * Step 3: Categorization
   */
  private categorizeTransaction(txn: Partial<Transaction>): {
    category: string;
    subcategory?: string;
    confidence: number;
  } {
    const merchantNormalized = txn.merchantNormalized || '';

    // Check user corrections first (highest priority)
    if (this.merchantCorrections.has(merchantNormalized)) {
      const correction = this.merchantCorrections.get(merchantNormalized)!;
      return {
        category: correction.category,
        subcategory: correction.subcategory,
        confidence: 1.0,
      };
    }

    // Check merchant category map
    if (this.categoryMap.has(merchantNormalized)) {
      const mapEntry = this.categoryMap.get(merchantNormalized)!;
      return {
        category: mapEntry.category,
        subcategory: mapEntry.subcategory,
        confidence: 0.95,
      };
    }

    // Keyword-based fallback
    const merchant = merchantNormalized.toUpperCase();
    if (merchant.includes('RESTAURANT') || merchant.includes('FOOD')) {
      return { category: 'Food', confidence: 0.7 };
    }
    if (merchant.includes('HOTEL') || merchant.includes('TRAVEL')) {
      return { category: 'Travel', confidence: 0.7 };
    }
    if (merchant.includes('SHOPPING') || merchant.includes('STORE')) {
      return { category: 'Shopping', confidence: 0.7 };
    }
    if (merchant.includes('ENTERTAINMENT') || merchant.includes('MOVIE')) {
      return { category: 'Entertainment', confidence: 0.7 };
    }

    // Default uncategorized
    return {
      category: 'Uncategorized',
      confidence: 0.0,
    };
  }

  /**
   * Step 4: Validate transaction
   */
  private validateTransaction(txn: Partial<Transaction>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!txn.amount || txn.amount <= 0) {
      errors.push('Invalid amount');
    }
    if (!txn.merchant) {
      errors.push('Missing merchant');
    }
    if (!txn.date) {
      errors.push('Missing date');
    }
    if (!txn.transactionType) {
      errors.push('Missing transaction type');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Step 5: Store transaction
   */
  private async storeTransaction(
    txn: Transaction & { duplicateScore?: number; isDuplicate: boolean }
  ): Promise<string> {
    const result = await this.db.insert('transactions', {
      id: txn.id,
      amount: txn.amount,
      merchant: txn.merchant,
      merchantNormalized: txn.merchantNormalized,
      category: txn.category,
      subcategory: txn.subcategory || null,
      date: txn.date,
      accountLast4: txn.accountLast4,
      bankName: txn.bankName,
      transactionType: txn.transactionType,
      source: txn.source,
      referenceId: txn.referenceId || null,
      notes: txn.notes || null,
      tags: txn.tags ? JSON.stringify(txn.tags) : null,
      moodEmoji: txn.moodEmoji || null,
      isRecurring: txn.isRecurring ? 1 : 0,
      isReimbursed: txn.isReimbursed ? 1 : 0,
      isDuplicate: txn.isDuplicate ? 1 : 0,
      confidence: txn.confidence,
      createdAt: txn.createdAt,
      updatedAt: txn.updatedAt,
    });

    // Notify UI to refresh transaction lists (Zustand store)
    try {
      if (useAppState && typeof useAppState.getState === 'function') {
        const s = useAppState.getState();
        if (s && typeof s.triggerTransactionRefresh === 'function') {
          s.triggerTransactionRefresh();
        }
      }
    } catch (e) {
      console.warn('Failed to notify app state after storing transaction', e);
    }

    return result;
  }

  /**
   * Main ingest method for SMS
   */
  async ingestSMS(smsBody: string): Promise<IngestResult> {
    try {
      // Step 1: Parse
      const parsed = this.parseSMSMessage(smsBody);
      if (!parsed) {
        return {
          transactionId: '',
          status: 'error',
          transaction: null,
          error: 'Could not parse SMS from any supported bank',
        };
      }

      // Normalize merchant
      if (parsed.merchant) {
        parsed.merchantNormalized = normalizeMerchantName(parsed.merchant);
      }

      // Validate
      const validation = this.validateTransaction(parsed);
      if (!validation.valid) {
        return {
          transactionId: '',
          status: 'error',
          transaction: null,
          error: `Validation failed: ${validation.errors.join(', ')}`,
        };
      }

      // Step 2: Dedup check
      const existingTxns = await this.db.query<Transaction>(
        'SELECT * FROM transactions WHERE deletedAt IS NULL ORDER BY date DESC LIMIT 100'
      );
      const dedupeResult = await this.checkDuplicates(parsed, existingTxns);

      if (dedupeResult.isDuplicate) {
        return {
          transactionId: dedupeResult.duplicateId || '',
          status: 'duplicate',
          transaction: null,
          duplicateId: dedupeResult.duplicateId,
          error: `Duplicate transaction detected (score: ${dedupeResult.score})`,
        };
      }

      if (dedupeResult.possibleDuplicate) {
        console.warn(`Possible duplicate detected (score: ${dedupeResult.score})`);
        // Store but flag for review
      }

      // Step 3: Categorize
      const categoryResult = this.categorizeTransaction(parsed);

      // Build complete transaction
      const txnId = uuidv4();
      const now = new Date().toISOString();
      const transaction: Transaction = {
        id: txnId,
        amount: parsed.amount!,
        merchant: parsed.merchant!,
        merchantNormalized: parsed.merchantNormalized || '',
        category: categoryResult.category,
        subcategory: categoryResult.subcategory,
        date: parsed.date!,
        accountLast4: parsed.accountLast4 || '',
        bankName: parsed.bankName!,
        transactionType: parsed.transactionType!,
        source: parsed.source!,
        referenceId: parsed.referenceId,
        notes: parsed.notes,
        tags: parsed.tags,
        moodEmoji: parsed.moodEmoji,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: dedupeResult.possibleDuplicate || false,
        confidence: categoryResult.confidence,
        createdAt: now,
        updatedAt: now,
      };

      // Step 5: Store
      const storedId = await this.storeTransaction({
        ...transaction,
        isDuplicate: dedupeResult.possibleDuplicate || false,
      });

      const status = dedupeResult.possibleDuplicate ? 'possibleDuplicate' : 'created';

      return {
        transactionId: storedId,
        status,
        transaction,
        possibleDuplicateIds: dedupeResult.possibleDuplicateIds,
      };
    } catch (error) {
      console.error('Ingestion error:', error);
      return {
        transactionId: '',
        status: 'error',
        transaction: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Batch ingest SMS messages
   */
  async ingestSMSBatch(smsBodies: string[]): Promise<IngestResult[]> {
    const results: IngestResult[] = [];

    for (const smsBody of smsBodies) {
      const result = await this.ingestSMS(smsBody);
      results.push(result);
    }

    return results;
  }

  /**
   * Store user merchant correction (user override)
   */
  async storeMerchantCorrection(
    merchantNormalized: string,
    correctCategory: string,
    correctSubcategory?: string
  ): Promise<void> {
    try {
      const id = `correction_${merchantNormalized}_${Date.now()}`;

      await this.db.insert('merchantCorrections', {
        id,
        merchantNormalized,
        correctCategory,
        correctSubcategory: correctSubcategory || null,
        count: 1,
        timestamp: new Date().toISOString(),
      });

      // Update in-memory map
      this.merchantCorrections.set(merchantNormalized, {
        category: correctCategory,
        subcategory: correctSubcategory,
      });

      console.log(`Stored correction: ${merchantNormalized} → ${correctCategory}`);
    } catch (error) {
      console.error('Failed to store correction:', error);
      throw error;
    }
  }
}

// Export singleton
export const transactionIngestPipeline = new TransactionIngestPipeline();

export default TransactionIngestPipeline;
