import { Transaction, DedupeResult } from './types';

/**
 * Levenshtein distance implementation for fuzzy merchant matching
 */
function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  const matrix: number[][] = Array.from({ length: len2 + 1 }, () => Array(len1 + 1).fill(0));

  for (let i = 0; i <= len1; i++) matrix[0][i] = i;
  for (let i = 0; i <= len2; i++) matrix[i][0] = i;

  for (let i = 1; i <= len2; i++) {
    for (let j = 1; j <= len1; j++) {
      const cost = str1[j - 1] === str2[i - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[len2][len1];
}

/**
 * Calculate similarity score (0-1) based on Levenshtein distance
 */
function calculateSimilarity(str1: string, str2: string): number {
  const distance = levenshteinDistance(str1, str2);
  const maxLen = Math.max(str1.length, str2.length);
  return 1 - distance / maxLen;
}

/**
 * Deduplication scoring engine
 * Compares a new transaction against existing ones
 */
export class DeduplicationEngine {
  /**
   * Score a potential duplicate transaction
   * Scoring:
   * - Amount match (exact): 40 points
   * - Timestamp within 5 minutes: 30 points
   * - Merchant similarity (Levenshtein >= 0.8): 20 points
   * - Same account last 4: 10 points
   * - Same source (SMS/CSV within import): +10 bonus points
   *
   * Score >= 80: Duplicate (skip + flag)
   * Score 50-79: Possible duplicate (surface for review)
   * Score < 50: Unique
   */
  scoreTransactionPair(
    newTxn: Partial<Transaction>,
    existingTxn: Transaction
  ): number {
    let score = 0;

    // Amount match (40 pts)
    if (newTxn.amount === existingTxn.amount) {
      score += 40;
    }

    // Timestamp within 5 minutes (30 pts)
    if (newTxn.date && existingTxn.date) {
      const newTime = new Date(newTxn.date).getTime();
      const existingTime = new Date(existingTxn.date).getTime();
      const diffMs = Math.abs(newTime - existingTime);
      const diffMinutes = diffMs / (1000 * 60);

      if (diffMinutes <= 5) {
        score += 30;
      }
    }

    // Merchant similarity (20 pts)
    if (newTxn.merchantNormalized && existingTxn.merchantNormalized) {
      const similarity = calculateSimilarity(
        newTxn.merchantNormalized,
        existingTxn.merchantNormalized
      );
      if (similarity >= 0.8) {
        score += 20;
      } else if (similarity >= 0.6) {
        score += 10; // Partial credit for moderate similarity
      }
    }

    // Same account last 4 (10 pts)
    if (
      newTxn.accountLast4 &&
      existingTxn.accountLast4 &&
      newTxn.accountLast4 === existingTxn.accountLast4
    ) {
      score += 10;
    }

    // Source bonus (10 pts): both SMS or both from same import batch
    if (newTxn.source === existingTxn.source) {
      score += 10;
    }

    return score;
  }

  /**
   * Find potential duplicates in a list of existing transactions
   * Checks against last 5-minute window by default
   */
  findDuplicates(
    newTxn: Partial<Transaction>,
    existingTransactions: Transaction[],
    windowMinutes: number = 5
  ): DedupeResult {
    const potentialDupes: Array<{ txn: Transaction; score: number }> = [];

    // Filter to only check transactions within the time window
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMinutes * 60 * 1000);
    const windowTransactions = existingTransactions.filter(txn => {
      const txnTime = new Date(txn.date);
      return txnTime >= windowStart && txnTime <= now;
    });

    // Score each potential duplicate
    for (const existingTxn of windowTransactions) {
      const score = this.scoreTransactionPair(newTxn, existingTxn);
      if (score >= 50) {
        // Only consider scores 50+
        potentialDupes.push({ txn: existingTxn, score });
      }
    }

    // Sort by score descending
    potentialDupes.sort((a, b) => b.score - a.score);

    // Determine result
    if (potentialDupes.length === 0) {
      return {
        isDuplicate: false,
        possibleDuplicate: false,
        score: 0,
      };
    }

    const topScore = potentialDupes[0].score;

    if (topScore >= 80) {
      // Clear duplicate
      return {
        isDuplicate: true,
        duplicateId: potentialDupes[0].txn.id,
        score: topScore,
      };
    }

    if (topScore >= 50 && topScore < 80) {
      // Possible duplicate - surface for review
      return {
        isDuplicate: false,
        possibleDuplicate: true,
        possibleDuplicateIds: potentialDupes.map(p => p.txn.id),
        score: topScore,
      };
    }

    return {
      isDuplicate: false,
      possibleDuplicate: false,
      score: topScore,
    };
  }

  /**
   * Batch deduplication: check all transactions in a batch against existing ones
   */
  deduplicateBatch(
    newTransactions: Partial<Transaction>[],
    existingTransactions: Transaction[],
    windowMinutes: number = 5
  ): Array<{
    transaction: Partial<Transaction>;
    dedupeResult: DedupeResult;
  }> {
    return newTransactions.map(txn => ({
      transaction: txn,
      dedupeResult: this.findDuplicates(txn, existingTransactions, windowMinutes),
    }));
  }
}

export const deduplicationEngine = new DeduplicationEngine();

export default deduplicationEngine;
