import { SMSParserPlugin, Transaction, TransactionType } from '../types';

/**
 * ICICI Bank SMS Parser
 * Parses SMS messages from ICICI debit/credit transactions
 */

// Sample ICICI SMS patterns:
// Debit: "ICICI Bank: INR 500 debited from A/c xxxx5678 on 28-May-2024 via UPI/ZOMATO. Ref No: 12345ABCDE."
// ATM: "ICICI Bank: INR 10000 debited from ATM at 28-May-2024. Ref No: 12345ABCDE."
// Credit: "ICICI Bank: INR 100000 credited to A/c xxxx5678 on 28-May-2024 as SALARY."

const ICICI_PATTERNS = [
  /INR\s+([\d,]+)\s+(debited|credited)/i,
  /from\s+(A\/c|ATM)\s+[a-z]*(\d{4})?/i,
  /via\s+([A-Za-z0-9\s\-\/\.]+?)[\.\s]/i,
  /Ref\s+No[:\s]+([A-Z0-9]+)/i,
];

const icici: SMSParserPlugin = {
  bankName: 'ICICI',
  patterns: ICICI_PATTERNS,

  parse(smsBody: string): Partial<Transaction> | null {
    try {
      // Amount and transaction type
      const amountMatch = smsBody.match(/INR\s+([\d,]+)\s+(debited|credited)/i);
      if (!amountMatch) return null;

      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      const txType = amountMatch[2].toLowerCase() === 'debited' ? 'debit' : 'credit';

      // Account last 4 or ATM
      let accountLast4 = '';
      let transactionType: TransactionType = txType === 'debit' ? 'debit' : 'credit';

      const accountMatch = smsBody.match(/from\s+A\/c\s+[a-z]*(\d{4})/i);
      if (accountMatch) {
        accountLast4 = accountMatch[1];
      } else if (smsBody.match(/from\s+ATM/i)) {
        transactionType = 'atm';
        accountLast4 = '';
      }

      // Merchant/Channel
      let merchant = 'Unknown';
      const viaMatch = smsBody.match(/via\s+([A-Za-z0-9\s\-\/\.]+?)[\.\s]/i);
      if (viaMatch) {
        merchant = viaMatch[1].trim();
      } else if (transactionType === 'atm') {
        merchant = 'ATM';
      }

      // Reference ID
      const refMatch = smsBody.match(/Ref\s+No[:\s]+([A-Z0-9]+)/i);
      const referenceId = refMatch ? refMatch[1] : '';

      // Date extraction - ICICI format: "on 28-May-2024"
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
        bankName: 'ICICI',
        transactionType,
        source: 'sms',
        referenceId,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.95,
      };
    } catch (error) {
      console.error('ICICI parser error:', error);
      return null;
    }
  },
};

function normalizeMerchant(merchant: string): string {
  return merchant
    .replace(/^UPI\//i, '')
    .replace(/\bPOS\b/i, '')
    .replace(/\s+\d+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .toUpperCase();
}

export default icici;
