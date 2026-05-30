# FinTrack Phase 1 - Core Infrastructure ✅

Personal finance app for Indian users with SMS & bank statement ingestion.

## Phase 1 Complete: Core Infrastructure

### ✅ Completed Components

#### 1. **SMS Parser Architecture** 
- **Plugin Pattern**: Each bank is a standalone module (no core coupling)
- **Supported Banks**: HDFC, ICICI, SBI, Axis, Kotak (5 parsers)
- **Parser Interface**:
  ```typescript
  {
    bankName: string;
    patterns: RegExp[];
    parse(smsBody: string): Partial<Transaction> | null;
  }
  ```
- **Output**: Normalized transaction with: amount, merchant (normalized), date, account last4, txn type, reference ID
- **Files**: `sms-parser-*.ts` (individual banks), `sms-parser-index.ts` (orchestrator)

#### 2. **Deduplication Engine**
- **Scoring Algorithm**:
  - Amount match (exact): 40 points
  - Timestamp within 5 minutes: 30 points
  - Merchant similarity (Levenshtein ≥0.8): 20 points
  - Same account last4: 10 points
  - Source match bonus: +10 points
- **Results**:
  - Score ≥80: Duplicate (skip + flag)
  - Score 50–79: Possible duplicate (surface for review)
  - Score <50: Unique
- **Features**: Single check, batch processing, configurable time windows
- **File**: `dedup-engine.ts`

#### 3. **SQLite Schema with Encryption**
- **Tables Created**:
  - `transactions` — all txn data with indices on date, merchant, category, source
  - `merchantCategoryMap` — merchant → category lookup
  - `merchantCorrections` — user overrides (never repeat mistakes)
  - `budgets` — monthly budgets per category
  - `creditCards` — card metadata
  - `recurringTransactions` — detected recurring patterns
  - `alerts` — notification history
  - `insightCards` — generated insights
  - `categoryRules` — keyword-based categorization rules
  - `bankAccounts` — linked account metadata
  - `appSettings` — app configuration
- **Encryption**: SQLCipher via password hash (SHA-256)
- **Seeding**: 27 merchant mappings + 8 category rules pre-populated
- **Files**: `db-schema.ts`, `db-client.ts`

#### 4. **Merchant Normalization**
- Strips: "UPI/", "POS", bank prefixes, trailing codes
- Removes extra whitespace, converts to uppercase
- Batch normalization support
- Merchant alias resolution
- **File**: `merchant-normalizer.ts`

#### 5. **Transaction Data Model**
- Complete TypeScript interfaces for all data types
- Transaction, SMS parser plugin, dedup result, budget, credit card, etc.
- **File**: `types.ts`

#### 6. **Transaction Ingest Pipeline**
- Orchestrates: Parse → Dedup → Categorize → Validate → Store
- **Flow**:
  1. Parse SMS (try all 5 banks)
  2. Normalize merchant
  3. Check dedup (5-min window)
  4. Categorize (corrections > merchant map > keywords > uncategorized)
  5. Validate (amount, merchant, date, type required)
  6. Store to DB
- **User Corrections**: Stored & never repeated (highest priority)
- **Batch Support**: Process multiple SMS at once
- **File**: `txn-ingest-pipeline.ts`

#### 7. **Unit Tests**
- SMS parser tests for all 5 banks
- Merchant normalization tests
- Deduplication engine tests (exact, possible, batch)
- **File**: `phase1.tests.ts`

### 📁 File Structure

```
fintrack/
├── package.json                    # Dependencies
├── types.ts                        # Core TypeScript interfaces
├── sms-parser-hdfc.ts             # HDFC SMS parser
├── sms-parser-icici.ts            # ICICI SMS parser
├── sms-parser-sbi.ts              # SBI SMS parser
├── sms-parser-axis.ts             # Axis SMS parser
├── sms-parser-kotak.ts            # Kotak SMS parser
├── sms-parser-index.ts            # SMS parser orchestrator
├── dedup-engine.ts                # Deduplication scoring engine
├── merchant-normalizer.ts         # Merchant normalization utilities
├── db-schema.ts                   # SQLite schema definitions
├── db-client.ts                   # SQLCipher database client
├── txn-ingest-pipeline.ts         # Complete ingest orchestration
└── phase1.tests.ts                # Unit tests
```

### 🚀 Usage

#### Initialize Database
```typescript
import { getDatabaseInstance } from './db-client';

const db = getDatabaseInstance();
await db.initialize('fintrack.db', 'user-password-for-encryption');
```

#### Parse SMS
```typescript
import { parseSMS } from './sms-parser-index';

const smsBody = 'Dear Customer, INR 500 debited from A/c XXXXXX5678...';
const transaction = parseSMS(smsBody); // Returns Partial<Transaction> or null
```

#### Ingest SMS (Complete Pipeline)
```typescript
import { transactionIngestPipeline } from './txn-ingest-pipeline';

await transactionIngestPipeline.initialize();
const result = await transactionIngestPipeline.ingestSMS(smsBody);

if (result.status === 'created') {
  console.log('Transaction stored:', result.transactionId);
} else if (result.status === 'duplicate') {
  console.log('Duplicate detected:', result.duplicateId);
} else if (result.status === 'possibleDuplicate') {
  console.log('Review needed:', result.possibleDuplicateIds);
}
```

#### Store User Correction (Never Repeat Mistake)
```typescript
await transactionIngestPipeline.storeMerchantCorrection('ZOMATO', 'Food', 'Restaurants');
// Next time ZOMATO is encountered, it will use 'Food' category automatically
```

#### Batch Ingest
```typescript
const smsBodies = [sms1, sms2, sms3];
const results = await transactionIngestPipeline.ingestSMSBatch(smsBodies);
```

### 🔐 Security Features (Phase 1)

- **SQLCipher Encryption**: Database encrypted with user-provided password
- **No Cleartext Storage**: All queries go through encrypted DB
- **Type Safety**: Full TypeScript for compile-time safety
- **Validation**: Input validation on all transactions

### 📊 Merchant Categorization

**Categorization Priority** (in order):
1. User corrections (100% confidence)
2. Merchant category map (95% confidence)
3. Keyword-based rules (70% confidence)
4. Uncategorized (0% confidence)

**Supported Categories** (pre-seeded):
- Food (Restaurants, Coffee, Fast Food)
- Travel (Ride Sharing, Flights, Railways)
- Shopping (Online, Fashion)
- Entertainment (Streaming, Music, Movies)
- Utilities (Mobile, Broadband)
- Healthcare (Medicines, Consultation, Hospital)

### 🧪 Running Tests

```typescript
import { runAllTests } from './phase1.tests';

runAllTests(); // Logs all test results
```

### 📝 Design Notes

1. **Plugin Architecture**: Adding a new bank requires:
   - Create `sms-parser-{bank}.ts` with `parse()` method
   - Export default plugin object
   - No core code changes needed

2. **Extensible Categorization**: Rules stored in DB, can be updated at runtime
   - Future: ML model can replace keyword layer

3. **Deduplication**: Configurable window (default 5 minutes)
   - Can be adjusted per import batch or use case

4. **User Corrections**: Permanent storage
   - Never repeats same categorization mistake for merchant
   - Highest priority in categorization pipeline

### 🔄 Next Phase (Phase 2)

- Bank statement parsers (CSV, Excel, PDF)
- Statement upload UI
- Column mapping for custom formats
- Merchant category ML model training
- Additional keyword rules

### ✅ Checklist for Phase 1 Sign-Off

- [x] SMS parsers for all 5 banks (HDFC, ICICI, SBI, Axis, Kotak)
- [x] Deduplication engine with fuzzy matching
- [x] SQLite schema with encryption
- [x] Transaction ingest pipeline
- [x] Merchant normalization
- [x] User corrections override system
- [x] Unit tests
- [x] Type definitions
- [x] Documentation

---

**Phase 1 Status**: ✅ **COMPLETE**

Ready for Phase 2: Bank statement ingestion & upload UI
