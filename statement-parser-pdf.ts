import { Transaction, StatementParseResult } from './types';
import { v4 as uuidv4 } from 'uuid';
import { normalizeMerchantName } from './merchant-normalizer';

/**
 * PDF Statement Parser
 * Extracts transactions from PDF bank statements via OCR
 * Note: Requires pdfjs-dist or similar PDF library for production
 * This is a simplified implementation with fallback to manual entry
 */

export interface PDFExtractionResult {
  success: boolean;
  text?: string;
  error?: string;
}

/**
 * Simple pattern-based transaction extraction from PDF text
 * Looks for common statement line patterns
 */
function extractTransactionsFromText(
  text: string,
  bankName: string,
  accountLast4: string
): Partial<Transaction>[] {
  const transactions: Partial<Transaction>[] = [];

  // Common transaction line patterns:
  // DATE | DESCRIPTION | AMOUNT | BALANCE
  // DATE | MERCHANT | DEBIT/CREDIT | REF
  // etc.

  const lines = text.split('\n').filter(l => l.trim());

  // Pattern: DD-MM-YYYY or DD/MM/YYYY followed by merchant and amount
  const transactionPattern = /(\d{1,2}[-/]\d{1,2}[-/]\d{4})\s+(.+?)\s+(\d+[,.]?\d*)/;

  for (const line of lines) {
    try {
      const match = line.match(transactionPattern);
      if (!match) continue;

      const [, dateStr, merchant, amountStr] = match;

      // Parse date
      const dateParts = dateStr.split(/[-/]/);
      let year, month, day;

      if (dateParts[2].length === 4) {
        // DD-MM-YYYY format
        [day, month, year] = dateParts;
      } else {
        // Try other formats
        [day, month, year] = dateParts;
      }

      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      const amount = parseFloat(amountStr.replace(/[,]/g, ''));

      const merchantNormalized = normalizeMerchantName(merchant);

      const txn: Partial<Transaction> = {
        id: uuidv4(),
        amount,
        merchant,
        merchantNormalized,
        date: date.toISOString(),
        accountLast4,
        bankName,
        transactionType: 'debit',
        source: 'pdf',
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.6, // Lower confidence for OCR-extracted data
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      transactions.push(txn);
    } catch (error) {
      console.error('Error parsing line:', error);
      continue;
    }
  }

  return transactions;
}

/**
 * Parse PDF statement via OCR (simplified)
 * In production, would use pdfjs-dist or similar
 */
export async function parsePDFStatement(
  fileBase64: string,
  bankName: string = 'Generic',
  accountLast4: string = ''
): Promise<StatementParseResult> {
  try {
    // In production, use pdfjs-dist to extract text
    // const pdfjs = require('pdfjs-dist');
    // const pdf = await pdfjs.getDocument({ data: fileBase64 }).promise;
    // const text = await extractTextFromPDF(pdf);

    // For now, return placeholder indicating manual entry needed
    return {
      transactions: [],
      bankName,
      accountLast4,
      format: 'pdf',
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    return {
      transactions: [],
      bankName,
      accountLast4,
      format: 'pdf',
    };
  }
}

/**
 * Manual PDF transaction entry
 * When OCR fails, allow user to manually enter transactions from PDF
 */
export function createManualTransactionFromPDF(
  merchant: string,
  amount: number,
  date: string,
  bankName: string = 'Generic',
  accountLast4: string = '',
  referenceId?: string,
  notes?: string
): Partial<Transaction> {
  const merchantNormalized = normalizeMerchantName(merchant);

  return {
    id: uuidv4(),
    amount,
    merchant,
    merchantNormalized,
    date,
    accountLast4,
    bankName,
    transactionType: amount < 0 ? 'debit' : 'credit',
    source: 'pdf',
    referenceId,
    notes: notes || 'Manually entered from PDF',
    isRecurring: false,
    isReimbursed: false,
    isDuplicate: false,
    confidence: 0.5, // Manual entry has lower confidence
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Batch create manual transactions from PDF
 */
export function createBatchManualTransactionsFromPDF(
  transactions: Array<{
    merchant: string;
    amount: number;
    date: string;
    referenceId?: string;
  }>,
  bankName: string = 'Generic',
  accountLast4: string = ''
): Partial<Transaction>[] {
  return transactions.map(t =>
    createManualTransactionFromPDF(
      t.merchant,
      t.amount,
      t.date,
      bankName,
      accountLast4,
      t.referenceId
    )
  );
}

/**
 * OCR extraction helper (would be implemented with pdfjs-dist)
 * Placeholder for production implementation
 */
export async function extractTextFromPDFBuffer(
  buffer: Buffer
): Promise<string> {
  // In production:
  // const pdfjs = require('pdfjs-dist');
  // const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  // const text = '';
  // for (let i = 1; i <= pdf.numPages; i++) {
  //   const page = await pdf.getPage(i);
  //   const textContent = await page.getTextContent();
  //   for (const item of textContent.items) {
  //     text += item.str + ' ';
  //   }
  //   text += '\n';
  // }
  // return text;

  // Placeholder
  return '';
}

export default {
  parsePDFStatement,
  createManualTransactionFromPDF,
  createBatchManualTransactionsFromPDF,
  extractTransactionsFromText,
};
