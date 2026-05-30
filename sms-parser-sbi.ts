import { SMSParserPlugin, Transaction, TransactionType } from '../types';

/**
 * SBI Bank SMS Parser
 * Parses SMS messages from SBI debit/credit transactions
 */

// Sample SBI SMS patterns:
// Debit: "SBI: INR 500 debited from your a/c xxxx5678 using UPI/ZOMATO on 28-May-2024. Ref No: 12345ABCDE. Bal: 50000"
// ATM: "SBI: INR 10000 withdrawn from ATM on 28-May-2024. Ref No: 12345ABCDE."
// Credit: "SBI: INR 100000 credited to your a/c xxxx5678 on 28-May-2024. Ref No: 12345ABCDE."

const SBI_PATTERNS = [
  /INR\s+([\d,]+)\s+(debited|credited|withdrawn)/i,
  /a\/c\s+[a-z]*(\d{4})?/i,
  /using\s+([A-Za-z0-9\s\-\/\.]+?)[\s\.]|from\s+([A-Za-z0-9\s]+?)\s+on/i,
  /Ref\s+No[:\s]+([A-Z0-9]+)/i,
];

const sbi: SMSParserPlugin = {
  bankName: 'SBI',
  patterns: SBI_PATTERNS,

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

      const usingMatch = smsBody.match(/using\s+([A-Za-z0-9\s\-\/\.]+?)[\s\.]/i);
      if (usingMatch) {
        merchant = usingMatch[1].trim();
      } else if (smsBody.match(/from\s+ATM/i)) {
        merchant = 'ATM';
        transactionType = 'atm';
      } else {
        const fromMatch = smsBody.match(/from\s+([A-Za-z0-9\s\-]+?)\s+on/i);
        if (fromMatch) {
          merchant = fromMatch[1].trim();
        }
      }

      // Reference ID
      const refMatch = smsBody.match(/Ref\s+No[:\s]+([A-Z0-9]+)/i);
      const referenceId = refMatch ? refMatch[1] : '';

      // Date extraction - SBI format: "on 28-May-2024"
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
        bankName: 'SBI',
        transactionType,
        source: 'sms',
        referenceId,
        isRecurring: false,
        isReimbursed: false,
        isDuplicate: false,
        confidence: 0.95,
      };
    } catch (error) {
      console.error('SBI parser error:', error);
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

export default sbi;
