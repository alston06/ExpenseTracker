# FinTrack Phase 2 - Bank Statement Ingestion ✅

## Phase 2 Complete: Multi-Format Statement Parsing & Ingestion

### ✅ Completed Components

#### 1. **CSV Statement Parser**
- **Supported Formats**: HDFC, ICICI, SBI, Axis, Kotak (+ generic)
- **Auto-Detection**: Detects bank format from CSV headers
- **Auto-Mapping**: Automatically maps columns (date, amount, merchant, type, ref)
- **Custom Mapping**: Supports user-defined column mapping for unknown formats
- **Date Handling**: Multiple date formats (DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, DDMMMYYYY)
- **Features**:
  - Handles negative/positive amounts
  - Merchant normalization
  - Transaction type detection (debit/credit/transfer/atm)
  - Batch row processing with error handling
- **File**: `statement-parser-csv.ts`

#### 2. **Excel Statement Parser**
- **Workbook Support**: Multi-sheet parsing
- **Auto-Detection**: Detects column headers automatically
- **Excel Date Handling**: Converts Excel serial numbers to ISO dates
- **Custom Mapping**: User-defined column mapping per sheet
- **Features**:
  - Handles both .xlsx and .xls formats (via xlsx library)
  - Processes multiple sheets simultaneously
  - Extracts from any column order
  - Error handling per row/sheet
- **File**: `statement-parser-excel.ts`

#### 3. **PDF Statement Parser**
- **Placeholder for OCR**: Framework ready for pdfjs-dist integration
- **Manual Entry Fallback**: When OCR unavailable, user enters transactions manually
- **Batch Manual Entry**: Support for bulk manual transaction creation from PDF
- **Features**:
  - Simple pattern-based text extraction
  - Merchant normalization
  - Configurable confidence score (0.5 for manual entries)
- **File**: `statement-parser-pdf.ts`

#### 4. **Statement Upload Orchestrator**
- **File Detection**: Automatically detects CSV/Excel/PDF by filename
- **Unified Pipeline**: CSV → Parse → Dedup → Categorize → Store
- **Result Compilation**: Returns detailed upload statistics
- **Features**:
  - Error aggregation & reporting
  - Batch processing
  - PDF manual entry handling
  - Account last4 tracking
- **File**: `statement-upload-orchestrator.ts`

#### 5. **Integration with Transaction Ingest Pipeline**
- **Seamless Flow**: Statement transactions flow through same dedup/categorize/store logic
- **Source Tracking**: All statement transactions marked with source='csv'/'excel'/'pdf'
- **Duplicate Handling**: Applies same scoring algorithm as SMS
- **User Corrections**: Applied automatically to statement transactions

### 📋 Data Flow

```
Upload File
    ↓
[Detect Format: CSV/Excel/PDF]
    ↓
[Parse File]
  ├─ CSV: Auto-detect bank, map columns, extract rows
  ├─ Excel: Auto-detect headers, handle multi-sheet, extract rows
  └─ PDF: OCR or manual entry
    ↓
[Create Transaction Objects]
  - amount, merchant, date, account, type, ref, source
  - Normalize merchant names
    ↓
[Deduplication Check]
  - Score against existing transactions
  - Score ≥80: Skip (duplicate)
  - Score 50-79: Flag for review
  - Score <50: Process
    ↓
[Categorization]
  - User corrections > merchant map > keywords > uncategorized
  - Store confidence score
    ↓
[Store to SQLite]
  - Insert with metadata (source, account, bank, confidence)
  - Create indices for fast querying
    ↓
[Return Upload Results]
  - Total parsed, ingested, duplicates, errors
```

### 🚀 Usage

#### Parse CSV Statement
```typescript
import { parseCSVStatement } from './statement-parser-csv';

const csvContent = `Date,Description,Amount
28-05-2024,ZOMATO,500
29-05-2024,NETFLIX,399`;

const result = parseCSVStatement(csvContent, '5678', 'HDFC');
console.log(`Parsed ${result.transactions.length} transactions`);
// Result: StatementParseResult with transactions array
```

#### Parse Excel Statement
```typescript
import { parseExcelSheet } from './statement-parser-excel';

const sheetData = [
  ['Date', 'Description', 'Amount'],
  ['28-05-2024', 'ZOMATO', 500],
  ['29-05-2024', 'NETFLIX', 399]
];

const txns = parseExcelSheet(sheetData, 'HDFC', '5678');
```

#### Process File Upload
```typescript
import { StatementUploadOrchestrator } from './statement-upload-orchestrator';

const result = await StatementUploadOrchestrator.processUpload({
  filename: 'statement.csv',
  content: csvContent,
  accountLast4: '5678'
});

console.log(`
  Parsed: ${result.transactionsParsed}
  Ingested: ${result.transactionsIngested}
  Duplicates: ${result.duplicatesFound}
  Possible: ${result.possibleDuplicates}
`);
```

#### Manual PDF Entry
```typescript
const result = await StatementUploadOrchestrator.processPDFManual(
  [
    { date: '2024-05-28', merchant: 'ZOMATO', amount: 500 },
    { date: '2024-05-29', merchant: 'NETFLIX', amount: 399 }
  ],
  'HDFC',
  '5678'
);
```

### 🔍 Format Detection

| File Extension | Format | Parser |
|---|---|---|
| .csv | CSV | parseCSVStatement |
| .xlsx | Excel | parseExcelMultiSheet |
| .xls | Excel | parseExcelMultiSheet |
| .pdf | PDF | parsePDFStatement (manual entry) |

### 📊 Bank-Specific Mappings

**HDFC CSV**:
- Columns: Transaction Date, Description, Amount, Cheque, Balance
- Date Format: DD-MM-YYYY

**ICICI CSV**:
- Columns: Txn Date, Description, Amount, Ref No
- Date Format: DD-MM-YYYY

**SBI CSV**:
- Columns: Tran Date, Description, Amount, Tran Type
- Date Format: DD-MM-YYYY

**Axis CSV**:
- Columns: Date, Particulars, Debit, Credit, Type
- Date Format: Various

**Kotak CSV**:
- Columns: Transaction Date, Transaction Description, Withdrawal/Deposit
- Date Format: DD-MM-YYYY

### 🛠️ Custom Column Mapping

```typescript
import { parseCSVWithCustomMapping } from './statement-parser-csv';

const customMapping = {
  date: 0,        // Column A
  merchant: 1,    // Column B
  amount: 2       // Column C
};

const result = parseCSVWithCustomMapping(csvContent, customMapping, 'MyBank', '5678');
```

### 📈 Upload Results Structure

```typescript
interface UploadResult {
  format: 'csv' | 'excel' | 'pdf' | 'unknown';
  bankName: string;
  accountLast4: string;
  transactionsParsed: number;      // Total parsed from file
  transactionsIngested: number;    // Successfully stored (not duplicates)
  duplicatesFound: number;         // Score ≥80
  possibleDuplicates: number;      // Score 50-79
  errors: string[];                // Parsing/ingestion errors
  ingestResults: Array<{
    transactionId: string;
    status: 'created' | 'duplicate' | 'possibleDuplicate' | 'error';
    merchant: string;
    amount: number;
  }>;
}
```

### 🔐 Features

- **Deduplication**: Same 5-minute window as SMS ingestion
- **Merchant Normalization**: Consistent naming across all sources
- **Error Handling**: Row-level error handling; process continues on failures
- **Batch Processing**: Efficient multi-transaction ingestion
- **Source Tracking**: All transactions marked with source (csv/excel/pdf/manual)
- **Confidence Scoring**: CSV/Excel 0.9, Manual 0.5, OCR 0.6

### ⚙️ Integration with Phase 1

- Uses same **Dedup Engine** from Phase 1 (5-min window, fuzzy matching)
- Uses same **Merchant Normalizer** from Phase 1
- Uses same **Transaction Ingest Pipeline** from Phase 1
- Uses same **SQLite Database** from Phase 1
- Uses same **Categorization Logic** from Phase 1

### 📝 Design Notes

1. **Auto-Detection**: Supports bank-specific formats without user input
2. **Fallback**: Generic CSV format for unknown banks
3. **Custom Mapping**: User can manually map columns if auto-detection fails
4. **PDF Strategy**: OCR integration ready; manual entry as fallback
5. **Error Recovery**: Continues processing on individual row errors

### 🔄 Next Phase (Phase 3)

- React Native (Expo) project bootstrap
- Onboarding flows (SMS + statement upload)
- Navigation & theming
- Dashboard UI components

### ✅ Checklist for Phase 2 Sign-Off

- [x] CSV statement parser (HDFC, ICICI, SBI, Axis, Kotak)
- [x] Excel statement parser (multi-sheet)
- [x] PDF statement parser (manual entry fallback)
- [x] Auto bank format detection
- [x] Auto column mapping
- [x] Custom column mapping support
- [x] Statement upload orchestrator
- [x] Integration with ingest pipeline
- [x] Error handling & reporting
- [x] Multi-format support

---

**Phase 2 Status**: ✅ **COMPLETE**

**Core Infrastructure Summary**:
- ✅ Phase 1: SMS parsers (5 banks), Dedup engine, SQLite schema, Pipeline
- ✅ Phase 2: CSV/Excel/PDF parsers, Upload orchestrator, Ingest pipeline integration

**Ready for Phase 3**: React Native frontend, Onboarding, Dashboard

---

**Files Added in Phase 2**:
- `statement-parser-csv.ts` — CSV parsing with bank detection
- `statement-parser-excel.ts` — Excel multi-sheet parsing
- `statement-parser-pdf.ts` — PDF OCR + manual entry
- `statement-upload-orchestrator.ts` — Unified upload pipeline

