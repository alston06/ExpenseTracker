import { SMSParserPlugin, Transaction, TransactionType } from '../types';

/**
 * Kotak Mahindra Bank SMS Parser
 * Parses SMS messages from Kotak debit/credit transactions
 */

// Sample Kotak SMS patterns:
// Debit: "Kotak: INR 500 debited from your account *5678 on 28-May-2024 via UPI/ZOMATO. Ref: 12345ABCDE"
// ATM: "Kotak: INR 10000 withdrawn from ATM on 28-May-2024. Ref: 12345ABCDE"
// Credit: "Kotak: INR 100000 credited to your account *5678 on 28-May-2024 as Salary"

const KOTAK_PATTERNS = [
  /INR\s+([\d,]+)\s+(debited|credited|withdrawn)/i,
  /account\s+\*?(\d{4})/i,
  /via\s+([A-Za-z0-9\s\-\/\.]+?)[\s\.]/i,
  /Ref[:\s]+([A-Z0-9]+)/i,
];

const kotak: SMSParserPlugin = {
  bankName: 'Kotak',
  patterns: KOTAK_PATTERNS,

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
      const accountMatch = smsBody.match(/account\s+\*?(\d{4})/i);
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
      const refMatch = smsBody.match(/Ref[:\s]+([A-Z0-9]+)/i);
      const referenceId = refMatch ? refMatch[1] : '';

      // Date extraction - Kotak format: "on 28-May-2024"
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
        bankName: 'Kotak',
        transactionType,
        source: 'sms',
        referenceId,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.95,
      };
    } catch (error) {
      console.error('Kotak parser error:', error);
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

export default kotak;
