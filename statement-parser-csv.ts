import { Transaction, StatementParseResult } from './types';
import { v4 as uuidv4 } from 'uuid';
import { normalizeMerchantName } from './merchant-normalizer';

/**
 * CSV Statement Parser
 * Supports multiple bank formats: HDFC, ICICI, SBI, Axis, Kotak
 */

export interface CSVRowData {
  [key: string]: string;
}

export interface CSVColumnMapping {
  date: string;
  amount: string;
  merchant: string;
  transactionType?: string;
  referenceId?: string;
  balance?: string;
}

/**
 * Detect bank format from CSV headers
 */
function detectBankFormat(headers: string[]): string | null {
  const headerLower = headers.join('|').toLowerCase();

  if (headerLower.includes('transaction date') && headerLower.includes('cheque')) {
    return 'HDFC';
  }
  if (headerLower.includes('txn date') && headerLower.includes('description')) {
    return 'ICICI';
  }
  if (headerLower.includes('tran date') && headerLower.includes('value date')) {
    return 'SBI';
  }
  if (headerLower.includes('date') && headerLower.includes('debit') && headerLower.includes('credit')) {
    return 'Axis';
  }
  if (headerLower.includes('transaction date') && headerLower.includes('withdrawal')) {
    return 'Kotak';
  }

  return null;
}

/**
 * Get column mapping for detected bank
 */
function getColumnMappingForBank(bank: string, headers: string[]): CSVColumnMapping | null {
  const headerLower = headers.map(h => h.toLowerCase());

  switch (bank.toUpperCase()) {
    case 'HDFC':
      return {
        date: headers[headerLower.indexOf('transaction date')] || 'Transaction Date',
        amount: headers[headerLower.indexOf('amount')] || 'Amount',
        merchant: headers[headerLower.indexOf('description')] || 'Description',
        referenceId: headers[headerLower.indexOf('cheque')] || 'Cheque',
        balance: headers[headerLower.indexOf('balance')] || 'Balance',
      };

    case 'ICICI':
      return {
        date: headers[headerLower.indexOf('txn date')] || 'Txn Date',
        amount: headers[headerLower.indexOf('amount')] || 'Amount',
        merchant: headers[headerLower.indexOf('description')] || 'Description',
        referenceId: headers[headerLower.indexOf('ref no')] || 'Ref No',
      };

    case 'SBI':
      return {
        date: headers[headerLower.indexOf('tran date')] || 'Tran Date',
        amount: headers[headerLower.indexOf('amount')] || 'Amount',
        merchant: headers[headerLower.indexOf('description')] || 'Description',
        transactionType: headers[headerLower.indexOf('tran type')] || 'Tran Type',
      };

    case 'Axis':
      return {
        date: headers[headerLower.indexOf('date')] || 'Date',
        amount: headers[headerLower.indexOf('debit')] || 'Credit',
        merchant: headers[headerLower.indexOf('particulars')] || 'Particulars',
        transactionType: headers[headerLower.indexOf('type')] || 'Type',
      };

    case 'Kotak':
      return {
        date: headers[headerLower.indexOf('transaction date')] || 'Transaction Date',
        amount: headers[headerLower.indexOf('withdrawal')] || 'Deposit',
        merchant: headers[headerLower.indexOf('transaction description')] || 'Transaction Description',
        referenceId: headers[headerLower.indexOf('reference no')] || 'Reference No',
      };

    default:
      // Generic mapping for unknown formats
      return {
        date: headers[0] || 'Date',
        amount: headers[1] || 'Amount',
        merchant: headers[2] || 'Description',
      };
  }
}

/**
 * Parse date string in various formats
 */
function parseStatementDate(dateStr: string): string {
  if (!dateStr) return new Date().toISOString();

  // Common formats: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DDMMMYYYY, etc.
  const formats = [
    /(\d{2})-(\d{2})-(\d{4})/, // DD-MM-YYYY
    /(\d{2})\/(\d{2})\/(\d{4})/, // DD/MM/YYYY
    /(\d{4})-(\d{2})-(\d{2})/, // YYYY-MM-DD
    /(\d{2})([A-Za-z]{3})(\d{4})/, // DDMMMYYYY
  ];

  for (const format of formats) {
    const match = dateStr.match(format);
    if (match) {
      try {
        let year, month, day;

        if (format.source.includes('YYYY')) {
          // YYYY-MM-DD format
          [, year, month, day] = match;
        } else if (format.source.includes('[A-Za-z]')) {
          // DDMMMYYYY format
          [, day, month, year] = match;
          const monthNum = new Date(`${month} 1, 2000`).getMonth();
          month = String(monthNum + 1).padStart(2, '0');
        } else {
          // DD-MM-YYYY or DD/MM/YYYY
          [, day, month, year] = match;
        }

        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return date.toISOString();
      } catch (e) {
        continue;
      }
    }
  }

  return new Date().toISOString();
}

/**
 * Determine transaction type from amount or description
 */
function determineTransactionType(
  amount: number,
  description: string
): 'debit' | 'credit' | 'transfer' | 'atm' {
  const desc = description.toUpperCase();

  if (desc.includes('ATM')) return 'atm';
  if (desc.includes('TRANSFER')) return 'transfer';
  if (amount < 0) return 'debit';
  if (amount > 0) return 'credit';

  return 'debit';
}

/**
 * Parse CSV statement content
 */
export function parseCSVStatement(
  csvContent: string,
  accountLast4: string = '',
  bankNameOverride?: string
): StatementParseResult {
  const lines = csvContent.trim().split('\n');
  const headers = lines[0]
    .split(',')
    .map(h => h.trim().replace(/^"|"$/g, ''))
    .filter(h => h);

  // Detect bank
  let bank = detectBankFormat(headers);
  if (bankNameOverride) bank = bankNameOverride;
  if (!bank) bank = 'Generic';

  // Get column mapping
  const mapping = getColumnMappingForBank(bank, headers);
  if (!mapping) {
    throw new Error(`Unable to parse CSV: unsupported format`);
  }

  // Get column indices
  const dateIdx = headers.indexOf(mapping.date);
  const amountIdx = headers.indexOf(mapping.amount);
  const merchantIdx = headers.indexOf(mapping.merchant);
  const typeIdx = mapping.transactionType ? headers.indexOf(mapping.transactionType) : -1;
  const refIdx = mapping.referenceId ? headers.indexOf(mapping.referenceId) : -1;

  if (dateIdx === -1 || amountIdx === -1 || merchantIdx === -1) {
    throw new Error('CSV missing required columns: date, amount, merchant');
  }

  // Parse rows
  const transactions: Partial<Transaction>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    const values = line
      .split(',')
      .map(v => v.trim().replace(/^"|"$/g, ''))
      .slice(0, headers.length);

    try {
      const dateStr = values[dateIdx];
      const amountStr = values[amountIdx];
      const merchantStr = values[merchantIdx];
      const typeStr = typeIdx >= 0 ? values[typeIdx] : '';
      const refStr = refIdx >= 0 ? values[refIdx] : '';

      if (!dateStr || !amountStr || !merchantStr) {
        continue; // Skip invalid rows
      }

      const amount = Math.abs(parseFloat(amountStr.replace(/[^0-9.-]/g, '')));
      const date = parseStatementDate(dateStr);
      const merchant = merchantStr.trim();
      const merchantNormalized = normalizeMerchantName(merchant);
      const transactionType = typeStr
        ? (typeStr.toLowerCase() as any)
        : determineTransactionType(parseFloat(amountStr), merchant);

      const txn: Partial<Transaction> = {
        id: uuidv4(),
        amount,
        merchant,
        merchantNormalized,
        date,
        accountLast4,
        bankName: bank,
        transactionType,
        source: 'csv',
        referenceId: refStr || undefined,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.9,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      transactions.push(txn);
    } catch (error) {
      console.error(`Error parsing CSV row ${i}:`, error);
      continue;
    }
  }

  return {
    transactions,
    bankName: bank,
    accountLast4,
    format: 'csv',
  };
}

/**
 * Parse CSV with custom column mapping
 */
export function parseCSVWithCustomMapping(
  csvContent: string,
  mapping: CSVColumnMapping,
  bankName: string = 'Generic',
  accountLast4: string = ''
): StatementParseResult {
  const lines = csvContent.trim().split('\n');
  const headers = lines[0]
    .split(',')
    .map(h => h.trim().replace(/^"|"$/g, ''))
    .filter(h => h);

  const dateIdx = headers.indexOf(mapping.date);
  const amountIdx = headers.indexOf(mapping.amount);
  const merchantIdx = headers.indexOf(mapping.merchant);

  if (dateIdx === -1 || amountIdx === -1 || merchantIdx === -1) {
    throw new Error('Column mapping missing required fields');
  }

  const transactions: Partial<Transaction>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    const values = line
      .split(',')
      .map(v => v.trim().replace(/^"|"$/g, ''))
      .slice(0, headers.length);

    try {
      const amount = parseFloat(values[amountIdx].replace(/[^0-9.-]/g, ''));
      const date = parseStatementDate(values[dateIdx]);
      const merchant = values[merchantIdx];
      const merchantNormalized = normalizeMerchantName(merchant);

      const txn: Partial<Transaction> = {
        id: uuidv4(),
        amount: Math.abs(amount),
        merchant,
        merchantNormalized,
        date,
        accountLast4,
        bankName,
        transactionType: amount < 0 ? 'debit' : 'credit',
        source: 'csv',
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.85,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      transactions.push(txn);
    } catch (error) {
      console.error(`Error parsing row ${i}:`, error);
      continue;
    }
  }

  return {
    transactions,
    bankName,
    accountLast4,
    format: 'csv',
  };
}

export default {
  parseCSVStatement,
  parseCSVWithCustomMapping,
  detectBankFormat,
  getColumnMappingForBank,
};
