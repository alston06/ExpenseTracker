import { SMSParserPlugin, Transaction } from './types';
import hdfc from './sms-parser-hdfc';
import icici from './sms-parser-icici';
import sbi from './sms-parser-sbi';
import axis from './sms-parser-axis';
import kotak from './sms-parser-kotak';

/**
 * SMS Parser Orchestrator
 * Dynamically loads and runs all bank SMS parsers
 */

class SMSParserRegistry {
  private plugins: SMSParserPlugin[] = [hdfc, icici, sbi, axis, kotak];

  /**
   * Parse SMS message and return transaction if match found
   * Returns the transaction from the first matching parser
   */
  parse(smsBody: string): Partial<Transaction> | null {
    for (const plugin of this.plugins) {
      const result = plugin.parse(smsBody);
      if (result) {
        return result;
      }
    }
    return null;
  }

  /**
   * Get all available bank parsers
   */
  getPlugins(): SMSParserPlugin[] {
    return this.plugins;
  }

  /**
   * Register a new bank parser (for extensibility)
   */
  registerPlugin(plugin: SMSParserPlugin): void {
    if (!this.plugins.find(p => p.bankName === plugin.bankName)) {
      this.plugins.push(plugin);
    }
  }

  /**
   * Get parser for specific bank
   */
  getParser(bankName: string): SMSParserPlugin | undefined {
    return this.plugins.find(p => p.bankName.toLowerCase() === bankName.toLowerCase());
  }

  /**
   * List supported banks
   */
  getSupportedBanks(): string[] {
    return this.plugins.map(p => p.bankName);
  }
}

export const smsParserRegistry = new SMSParserRegistry();

/**
 * Parse a single SMS message
 */
export function parseSMS(smsBody: string): Partial<Transaction> | null {
  return smsParserRegistry.parse(smsBody);
}

/**
 * Parse multiple SMS messages and return all parsed transactions
 */
export function parseSMSBatch(smsBodies: string[]): Partial<Transaction>[] {
  return smsBodies
    .map(sms => parseSMS(sms))
    .filter((txn) => txn !== null) as Partial<Transaction>[];
}

export default smsParserRegistry;
