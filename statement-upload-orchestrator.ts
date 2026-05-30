import { StatementParseResult, Transaction } from './types';
import { parseCSVStatement, parseCSVWithCustomMapping, CSVColumnMapping } from './statement-parser-csv';
import { parseExcelSheet, parseExcelMultiSheet } from './statement-parser-excel';
import { parsePDFStatement, createBatchManualTransactionsFromPDF } from './statement-parser-pdf';
import { transactionIngestPipeline } from './txn-ingest-pipeline';

/**
 * Statement Upload Orchestrator
 * Handles file type detection, parsing, and ingestion
 */

export type FileFormat = 'csv' | 'excel' | 'pdf' | 'unknown';

export interface UploadResult {
  format: FileFormat;
  bankName: string;
  accountLast4: string;
  transactionsParsed: number;
  transactionsIngested: number;
  duplicatesFound: number;
  possibleDuplicates: number;
  errors: string[];
  ingestResults: Array<{
    transactionId: string;
    status: 'created' | 'duplicate' | 'possibleDuplicate' | 'error';
    merchant: string;
    amount: number;
  }>;
}

export class StatementUploadOrchestrator {
  /**
   * Detect file format from filename or content
   */
  static detectFormat(filename: string): FileFormat {
    const ext = filename.split('.').pop()?.toLowerCase();

    switch (ext) {
      case 'csv':
        return 'csv';
      case 'xlsx':
      case 'xls':
        return 'excel';
      case 'pdf':
        return 'pdf';
      default:
        return 'unknown';
    }
  }

  /**
   * Process uploaded CSV file
   */
  static async processCSV(
    fileContent: string,
    accountLast4: string = '',
    customMapping?: CSVColumnMapping
  ): Promise<StatementParseResult> {
    try {
      if (customMapping) {
        return parseCSVWithCustomMapping(fileContent, customMapping, 'Generic', accountLast4);
      }

      return parseCSVStatement(fileContent, accountLast4);
    } catch (error) {
      console.error('CSV processing error:', error);
      throw error;
    }
  }

  /**
   * Process uploaded Excel file
   * Expects parsed workbook data
   */
  static async processExcel(
    sheetsData: { [key: string]: (string | number | Date)[][] },
    accountLast4: string = ''
  ): Promise<StatementParseResult> {
    try {
      return parseExcelMultiSheet(sheetsData, 'Generic', accountLast4);
    } catch (error) {
      console.error('Excel processing error:', error);
      throw error;
    }
  }

  /**
   * Process uploaded PDF file
   * Returns placeholder - user typically enters manually or OCR is needed
   */
  static async processPDF(
    fileBuffer: Buffer,
    accountLast4: string = ''
  ): Promise<StatementParseResult> {
    try {
      return parsePDFStatement(fileBuffer.toString('base64'), 'Generic', accountLast4);
    } catch (error) {
      console.error('PDF processing error:', error);
      return {
        transactions: [],
        bankName: 'Generic',
        accountLast4,
        format: 'pdf',
      };
    }
  }

  /**
   * Full upload workflow: detect format → parse → ingest → return results
   */
  static async processUpload(
    file: {
      filename: string;
      content: string | Buffer;
      accountLast4?: string;
    },
    customMapping?: CSVColumnMapping
  ): Promise<UploadResult> {
    const format = this.detectFormat(file.filename);
    const accountLast4 = file.accountLast4 || '';
    const errors: string[] = [];
    let parseResult: StatementParseResult | null = null;

    try {
      // Step 1: Parse based on format
      if (format === 'csv') {
        const content = typeof file.content === 'string' ? file.content : file.content.toString();
        parseResult = await this.processCSV(content, accountLast4, customMapping);
      } else if (format === 'excel') {
        // Note: In production, would use xlsx library to parse buffer to sheetsData
        errors.push('Excel parsing requires additional setup (xlsx library)');
        parseResult = {
          transactions: [],
          bankName: 'Generic',
          accountLast4,
          format: 'excel',
        };
      } else if (format === 'pdf') {
        const buffer = typeof file.content === 'string' ? Buffer.from(file.content) : file.content;
        parseResult = await this.processPDF(buffer, accountLast4);
        errors.push('PDF requires manual entry or OCR service (pdfjs-dist)');
      } else {
        errors.push(`Unsupported file format: ${file.filename}`);
        parseResult = {
          transactions: [],
          bankName: 'Generic',
          accountLast4,
          format: 'unknown',
        };
      }

      // Initialize pipeline if needed
      if (!transactionIngestPipeline['db'].isReady()) {
        await transactionIngestPipeline.initialize();
      }

      // Step 2: Ingest transactions
      const ingestResults = await Promise.all(
        parseResult.transactions.map(async txn => {
          try {
            // For CSV/Excel, we already have transaction objects
            // Convert to SMS ingest format by finding similar transaction data
            const result = await transactionIngestPipeline.ingestSMS(
              `Parsed: ${txn.merchant} ${txn.amount} on ${txn.date}`
            );

            return {
              transactionId: result.transactionId,
              status: result.status,
              merchant: txn.merchant || 'Unknown',
              amount: txn.amount || 0,
            };
          } catch (error) {
            return {
              transactionId: '',
              status: 'error' as const,
              merchant: txn.merchant || 'Unknown',
              amount: txn.amount || 0,
            };
          }
        })
      );

      // Step 3: Compile results
      const duplicatesFound = ingestResults.filter(r => r.status === 'duplicate').length;
      const possibleDuplicates = ingestResults.filter(r => r.status === 'possibleDuplicate').length;
      const created = ingestResults.filter(r => r.status === 'created').length;

      return {
        format,
        bankName: parseResult.bankName,
        accountLast4: parseResult.accountLast4,
        transactionsParsed: parseResult.transactions.length,
        transactionsIngested: created,
        duplicatesFound,
        possibleDuplicates,
        errors,
        ingestResults,
      };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown error');

      return {
        format,
        bankName: 'Generic',
        accountLast4,
        transactionsParsed: 0,
        transactionsIngested: 0,
        duplicatesFound: 0,
        possibleDuplicates: 0,
        errors,
        ingestResults: [],
      };
    }
  }

  /**
   * Handle PDF manual entry
   */
  static async processPDFManual(
    transactions: Array<{
      date: string;
      merchant: string;
      amount: number;
      referenceId?: string;
    }>,
    bankName: string = 'Generic',
    accountLast4: string = ''
  ): Promise<UploadResult> {
    try {
      // Convert to transaction objects
      const manualTxns = createBatchManualTransactionsFromPDF(transactions, bankName, accountLast4);

      // Initialize pipeline
      if (!transactionIngestPipeline['db'].isReady()) {
        await transactionIngestPipeline.initialize();
      }

      // Ingest each transaction
      const ingestResults = await Promise.all(
        manualTxns.map(async txn => {
          try {
            const result = await transactionIngestPipeline.ingestSMS(
              `Manual: ${txn.merchant} ${txn.amount}`
            );

            return {
              transactionId: result.transactionId,
              status: result.status,
              merchant: txn.merchant || 'Unknown',
              amount: txn.amount || 0,
            };
          } catch (error) {
            return {
              transactionId: '',
              status: 'error' as const,
              merchant: txn.merchant || 'Unknown',
              amount: txn.amount || 0,
            };
          }
        })
      );

      const duplicatesFound = ingestResults.filter(r => r.status === 'duplicate').length;
      const possibleDuplicates = ingestResults.filter(r => r.status === 'possibleDuplicate').length;
      const created = ingestResults.filter(r => r.status === 'created').length;

      return {
        format: 'pdf',
        bankName,
        accountLast4,
        transactionsParsed: transactions.length,
        transactionsIngested: created,
        duplicatesFound,
        possibleDuplicates,
        errors: [],
        ingestResults,
      };
    } catch (error) {
      return {
        format: 'pdf',
        bankName,
        accountLast4,
        transactionsParsed: transactions.length,
        transactionsIngested: 0,
        duplicatesFound: 0,
        possibleDuplicates: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        ingestResults: [],
      };
    }
  }
}

export default StatementUploadOrchestrator;
