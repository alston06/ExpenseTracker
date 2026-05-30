import { SMSParserPlugin, Transaction, TransactionType } from '../types';

/**
 * HDFC Bank SMS Parser
 * Parses SMS messages from HDFC debit/credit transactions
 */

// Sample HDFC SMS patterns:
// Debit: "Dear Customer, INR 500 debited from A/c XXXXXX5678 on 28-May-2024 via UPI/ZOMATO. Ref No: 12345ABCDE. Balance: 50000."
// ATM: "Dear Customer, INR 10000 debited from A/c XXXXXX5678 on 28-May-2024 via ATM. Ref No: 12345ABCDE. Balance: 40000."
// Credit: "Dear Customer, INR 100000 credited to A/c XXXXXX5678 on 28-May-2024 as SALARY. Ref No: 12345ABCDE. Balance: 140000."

const HDFC_PATTERNS = [
  // Debit/Credit patterns
  /INR\s+([\d,]+)\s+(debited|credited)\s+from\s+A\/c\s+[A-Z0-9]*(\d{4})/i,
  // Transaction type and merchant
  /via\s+([A-Z0-9\/\-\s]+?)\./i,
  // Reference ID
  /Ref\s+No:\s+([A-Z0-9]+)/i,
  // Balance
  /Balance:\s+INR\s+([\d,]+)/i,
];

const hdfc: SMSParserPlugin = {
  bankName: 'HDFC',
  patterns: HDFC_PATTERNS,
  
  parse(smsBody: string): Partial<Transaction> | null {
    try {
      // Amount and transaction type
      const amountMatch = smsBody.match(/INR\s+([\d,]+)\s+(debited|credited)/i);
      if (!amountMatch) return null;

      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      const txType = amountMatch[2].toLowerCase() === 'debited' ? 'debit' : 'credit';

      // Account last 4
      const accountMatch = smsBody.match(/A\/c\s+[A-Z0-9]*(\d{4})/i);
      const accountLast4 = accountMatch ? accountMatch[1] : '';

      // Merchant/Channel
      let merchant = 'Unknown';
      let transactionType: TransactionType = txType === 'debit' ? 'debit' : 'credit';

      const viaMatch = smsBody.match(/via\s+([A-Za-z0-9\s\-\/\.]+?)[\.\s]/i);
      if (viaMatch) {
        merchant = viaMatch[1].trim();
        
        // Determine transaction type
        if (merchant.toUpperCase().includes('ATM')) {
          transactionType = 'atm';
        } else if (merchant.toUpperCase().includes('TRANSFER')) {
          transactionType = 'transfer';
        }
      }

      // Reference ID
      const refMatch = smsBody.match(/Ref\s+No:\s+([A-Z0-9]+)/i);
      const referenceId = refMatch ? refMatch[1] : '';

      // Date extraction - HDFC format: "on 28-May-2024"
      const dateMatch = smsBody.match(/on\s+(\d{1,2})-(\w+)-(\d{4})/i);
      let date = new Date().toISOString();
      if (dateMatch) {
        const [, day, month, year] = dateMatch;
        const monthNum = new Date(`${month} 1, 2000`).getMonth();
        date = new Date(parseInt(year), monthNum, parseInt(day)).toISOString();
      }

      // Normalize merchant name
      const merchantNormalized = normalizeMerchant(merchant);

      return {
        amount,
        merchant,
        merchantNormalized,
        date,
        accountLast4,
        bankName: 'HDFC',
        transactionType,
        source: 'sms',
        referenceId,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.95,
      };
    } catch (error) {
      console.error('HDFC parser error:', error);
      return null;
    }
  },
};

// Normalize merchant name: remove POS, UPI/, trailing codes, etc.
function normalizeMerchant(merchant: string): string {
  return merchant
    .replace(/^UPI\//i, '')
    .replace(/\bPOS\b/i, '')
    .replace(/\s+\d+$/g, '') // Remove trailing numbers
    .replace(/\s{2,}/g, ' ') // Remove extra spaces
    .trim()
    .toUpperCase();
}

export default hdfc;
