import { SMSParserPlugin, Transaction, TransactionType } from '../types';

/**
 * Axis Bank SMS Parser
 * Parses SMS messages from Axis debit/credit transactions
 */

// Sample Axis SMS patterns:
// Debit: "Axis Bank: INR 500 debited from a/c xxxx5678 on 28May24 via UPI/ZOMATO. Ref No: 12345ABCDE. Balance: 50000"
// ATM: "Axis Bank: INR 10000 withdrawn from ATM on 28May24. Ref No: 12345ABCDE."
// Credit: "Axis Bank: INR 100000 credited to a/c xxxx5678 on 28May24 as Salary."

const AXIS_PATTERNS = [
  /INR\s+([\d,]+)\s+(debited|credited|withdrawn)/i,
  /a\/c\s+[a-z]*(\d{4})?/i,
  /via\s+([A-Za-z0-9\s\-\/\.]+?)[\s\.]|from\s+([A-Za-z]+)/i,
  /Ref\s+[Nn]o[:\s]+([A-Z0-9]+)/i,
];

const axis: SMSParserPlugin = {
  bankName: 'Axis',
  patterns: AXIS_PATTERNS,

  parse(smsBody: string): Partial<Transaction> | null {
    try {
      // Amount and transaction type
      const amountMatch = smsBody.match(/INR\s+([\d,]+)\s+(debited|credited|withdrawn)/i);
      if (!amountMatch) return null;

      const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
      const amountType = amountMatch[2].toLowerCase();
      const txType = amountType.includes('debited') || amountType.includes('withdrawn') ? 'debit' : 'credit';

      // Account last 4
      let accountLast4 = '';
      const accountMatch = smsBody.match(/a\/c\s+[a-z]*(\d{4})/i);
      if (accountMatch) {
        accountLast4 = accountMatch[1];
      }

      // Merchant/Channel
      let merchant = 'Unknown';
      let transactionType: TransactionType = txType === 'debit' ? 'debit' : 'credit';

      const viaMatch = smsBody.match(/via\s+([A-Za-z0-9\s\-\/\.]+?)[\s\.]/i);
      if (viaMatch) {
        merchant = viaMatch[1].trim();
      } else if (smsBody.match(/withdrawn\s+from\s+ATM/i)) {
        merchant = 'ATM';
        transactionType = 'atm';
      } else {
        const asMatch = smsBody.match(/as\s+([A-Za-z\s]+?)[\s\.]/i);
        if (asMatch) {
          merchant = asMatch[1].trim();
        }
      }

      // Reference ID
      const refMatch = smsBody.match(/Ref\s+[Nn]o[:\s]+([A-Z0-9]+)/i);
      const referenceId = refMatch ? refMatch[1] : '';

      // Date extraction - Axis format: "on 28May24" or "on 28-May-2024"
      let date = new Date().toISOString();
      const dateMatch = smsBody.match(/on\s+(\d{1,2})([A-Za-z]+)(\d{2,4})/i);
      if (dateMatch) {
        const [, day, month, year] = dateMatch;
        const monthNum = new Date(`${month} 1, 2000`).getMonth();
        const fullYear = year.length === 2 ? 2000 + parseInt(year) : parseInt(year);
        date = new Date(fullYear, monthNum, parseInt(day)).toISOString();
      }

      // Normalize merchant name
      const merchantNormalized = normalizeMerchant(merchant);

      return {
        amount,
        merchant,
        merchantNormalized,
        date,
        accountLast4,
        bankName: 'Axis',
        transactionType,
        source: 'sms',
        referenceId,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.95,
      };
    } catch (error) {
      console.error('Axis parser error:', error);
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

export default axis;
