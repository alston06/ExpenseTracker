import { Transaction, StatementParseResult } from './types';
import { v4 as uuidv4 } from 'uuid';
import { normalizeMerchantName } from './merchant-normalizer';

/**
 * Excel Statement Parser
 * Supports multiple bank Excel formats
 * Note: Requires xlsx library (installed in package.json)
 */

export interface ExcelColumnMapping {
  date: number; // Column index
  amount: number;
  merchant: number;
  transactionType?: number;
  referenceId?: number;
  balance?: number;
}

/**
 * Parse date from Excel serial number or string
 */
function parseExcelDate(value: string | number | Date): string {
  try {
    if (typeof value === 'number') {
      // Excel date serial number (days since 1900-01-01)
      const excelEpoch = new Date(1900, 0, 1).getTime();
      const date = new Date(excelEpoch + (value - 1) * 24 * 60 * 60 * 1000);
      return date.toISOString();
    } else if (value instanceof Date) {
      return value.toISOString();
    } else if (typeof value === 'string') {
      // Try parsing string date
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }
    }
  } catch (e) {
    // Fall through
  }

  return new Date().toISOString();
}

/**
 * Auto-detect Excel column mapping from headers
 */
function autoDetectExcelMapping(
  firstRow: (string | number)[]
): ExcelColumnMapping | null {
  const headerLower = firstRow.map(h => String(h).toLowerCase());

  const dateIdx = headerLower.findIndex(h =>
    ['date', 'txn date', 'tran date', 'transaction date', 'posting date'].includes(h)
  );
  const amountIdx = headerLower.findIndex(h =>
    ['amount', 'debit', 'credit', 'withdrawal', 'deposit'].includes(h)
  );
  const merchantIdx = headerLower.findIndex(h =>
    ['description', 'particulars', 'narration', 'merchant', 'reference'].includes(h)
  );

  if (dateIdx === -1 || amountIdx === -1 || merchantIdx === -1) {
    return null;
  }

  return {
    date: dateIdx,
    amount: amountIdx,
    merchant: merchantIdx,
    transactionType: headerLower.findIndex(h =>
      ['type', 'txn type', 'transaction type'].includes(h)
    ),
    referenceId: headerLower.findIndex(h =>
      ['reference', 'ref', 'cheque', 'ref no'].includes(h)
    ),
  };
}

/**
 * Parse Excel worksheet to transactions
 * Assumes first row is headers
 */
export function parseExcelSheet(
  sheetData: (string | number | Date)[][],
  bankName: string = 'Generic',
  accountLast4: string = ''
): Partial<Transaction>[] {
  if (sheetData.length < 2) {
    return []; // Need at least header + 1 row
  }

  // Auto-detect column mapping from headers
  const mapping = autoDetectExcelMapping(sheetData[0]);
  if (!mapping) {
    throw new Error('Cannot determine Excel column mapping from headers');
  }

  const transactions: Partial<Transaction>[] = [];

  // Start from row 1 (skip header row 0)
  for (let i = 1; i < sheetData.length; i++) {
    const row = sheetData[i];

    try {
      const dateValue = row[mapping.date];
      const amountValue = row[mapping.amount];
      const merchantValue = row[mapping.merchant];

      if (!dateValue || !amountValue || !merchantValue) {
        continue; // Skip invalid rows
      }

      const amount = Math.abs(
        typeof amountValue === 'number'
          ? amountValue
          : parseFloat(String(amountValue).replace(/[^0-9.-]/g, ''))
      );

      const date = parseExcelDate(dateValue);
      const merchant = String(merchantValue).trim();
      const merchantNormalized = normalizeMerchantName(merchant);

      let transactionType: 'debit' | 'credit' | 'transfer' | 'atm' = 'debit';
      if (mapping.transactionType !== undefined && mapping.transactionType >= 0) {
        const typeValue = String(row[mapping.transactionType]).toLowerCase();
        if (typeValue.includes('credit')) transactionType = 'credit';
        else if (typeValue.includes('transfer')) transactionType = 'transfer';
        else if (typeValue.includes('atm')) transactionType = 'atm';
      }

      const referenceId =
        mapping.referenceId !== undefined && mapping.referenceId >= 0
          ? String(row[mapping.referenceId])
          : undefined;

      const txn: Partial<Transaction> = {
        id: uuidv4(),
        amount,
        merchant,
        merchantNormalized,
        date,
        accountLast4,
        bankName,
        transactionType,
        source: 'excel',
        referenceId,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.9,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      transactions.push(txn);
    } catch (error) {
      console.error(`Error parsing Excel row ${i}:`, error);
      continue;
    }
  }

  return transactions;
}

/**
 * Parse Excel file with custom mapping
 */
export function parseExcelSheetCustom(
  sheetData: (string | number | Date)[][],
  mapping: ExcelColumnMapping,
  bankName: string = 'Generic',
  accountLast4: string = ''
): Partial<Transaction>[] {
  if (sheetData.length < 2) {
    return [];
  }

  const transactions: Partial<Transaction>[] = [];

  for (let i = 1; i < sheetData.length; i++) {
    const row = sheetData[i];

    try {
      const dateValue = row[mapping.date];
      const amountValue = row[mapping.amount];
      const merchantValue = row[mapping.merchant];

      if (!dateValue || !amountValue || !merchantValue) {
        continue;
      }

      const amount = Math.abs(
        typeof amountValue === 'number'
          ? amountValue
          : parseFloat(String(amountValue).replace(/[^0-9.-]/g, ''))
      );

      const date = parseExcelDate(dateValue);
      const merchant = String(merchantValue).trim();
      const merchantNormalized = normalizeMerchantName(merchant);

      const txn: Partial<Transaction> = {
        id: uuidv4(),
        amount,
        merchant,
        merchantNormalized,
        date,
        accountLast4,
        bankName,
        transactionType: 'debit',
        source: 'excel',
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

  return transactions;
}

/**
 * Parse multiple sheets from Excel workbook
 * Returns all transactions across all sheets
 */
export function parseExcelMultiSheet(
  sheetsData: { [sheetName: string]: (string | number | Date)[][] },
  bankName: string = 'Generic',
  accountLast4: string = ''
): StatementParseResult {
  const allTransactions: Partial<Transaction>[] = [];

  for (const [sheetName, sheetData] of Object.entries(sheetsData)) {
    try {
      const txns = parseExcelSheet(sheetData, bankName, accountLast4);
      allTransactions.push(...txns);
      console.log(`Parsed ${txns.length} transactions from sheet: ${sheetName}`);
    } catch (error) {
      console.error(`Error parsing sheet ${sheetName}:`, error);
      continue;
    }
  }

  return {
    transactions: allTransactions,
    bankName,
    accountLast4,
    format: 'excel',
  };
}

/**
 * Helper: Convert raw Excel workbook to sheet data structure
 * This assumes xlsx library is used elsewhere to read the file
 */
export function prepareExcelSheetsForParsing(
  workbook: any // xlsx.WorkBook type
): { [sheetName: string]: (string | number | Date)[][] } {
  const result: { [sheetName: string]: (string | number | Date)[][] } = {};

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('Workbook has no sheets');
  }

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const sheetData = worksheetToArray(worksheet);
    result[sheetName] = sheetData;
  }

  return result;
}

/**
 * Convert xlsx worksheet to 2D array
 * Note: This is a simplified version; full xlsx integration required for prod
 */
function worksheetToArray(worksheet: any): (string | number | Date)[][] {
  const result: (string | number | Date)[][] = [];
  const range = worksheet['!ref'];

  if (!range) return result;

  // Parse range (e.g., "A1:Z100")
  const match = range.match(/A1:([A-Z])(\d+)/);
  if (!match) return result;

  const maxCol = match[1].charCodeAt(0) - 'A'.charCodeAt(0) + 1;
  const maxRow = parseInt(match[2]);

  for (let row = 0; row <= maxRow; row++) {
    const rowData: (string | number | Date)[] = [];

    for (let col = 0; col < maxCol; col++) {
      const cellRef = `${String.fromCharCode('A'.charCodeAt(0) + col)}${row + 1}`;
      const cell = worksheet[cellRef];
      rowData.push(cell ? cell.v : '');
    }

    result.push(rowData);
  }

  return result;
}

export default {
  parseExcelSheet,
  parseExcelSheetCustom,
  parseExcelMultiSheet,
  prepareExcelSheetsForParsing,
};
