// Core transaction type
export type TransactionType = 'debit' | 'credit' | 'transfer' | 'atm';
export type TransactionSource = 'sms' | 'csv' | 'pdf' | 'excel' | 'manual';

export interface Transaction {
  id: string;
  amount: number;
  merchant: string;
  merchantNormalized: string;
  category: string;
  subcategory?: string;
  date: string; // ISO 8601
  accountLast4: string;
  bankName: string;
  transactionType: TransactionType;
  source: TransactionSource;
  referenceId?: string;
  notes?: string;
  tags?: string[];
  moodEmoji?: string;
  isRecurring: boolean;
  isReimbursed: boolean;
  isDuplicate: boolean;
  confidence: number; // 0-1, for auto-categorization
  createdAt: string;
  updatedAt: string;
}

// SMS Parser Plugin Interface
export interface SMSParserPlugin {
  bankName: string;
  patterns: RegExp[];
  parse(smsBody: string): Partial<Transaction> | null;
}

// Deduplication result
export interface DedupeResult {
  isDuplicate: boolean;
  duplicateId?: string;
  possibleDuplicate?: boolean;
  possibleDuplicateIds?: string[];
  score: number;
}
