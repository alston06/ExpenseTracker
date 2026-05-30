<div align="center">

# FinTrack 🇮🇳

**Local-first personal finance for India. Automatic. Encrypted. Private.**

[![Status](https://img.shields.io/badge/Status-Phase%203%20Complete-22c55e?style=flat-square)](#roadmap)
[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS-6366f1?style=flat-square)](#stack)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](LICENSE)
[![Cloud](https://img.shields.io/badge/Cloud-None-ef4444?style=flat-square)](#privacy)

[Features](#features) · [Quick Start](#quick-start) · [Architecture](#architecture) · [Roadmap](#roadmap) · [Contributing](#contributing)

---

> *Know your money. Keep your privacy.*  
> No accounts. No subscriptions. No trackers. Just your finances — on your device.

</div>

---

## What is FinTrack?

FinTrack is a **privacy-first, offline-capable** personal finance app built specifically for Indian users. It automatically ingests transactions from SMS alerts and bank statements, categorizes them intelligently, tracks budgets, and surfaces spending insights — all without touching the cloud.

| | |
|---|---|
| **Auto-ingestion** | Parse SMS from 5 major Indian banks the moment it arrives |
| **Multi-format import** | CSV, Excel, and PDF bank statements |
| **Smart categorization** | Rule-based engine with user corrections that stick |
| **Deduplication** | Fuzzy matching prevents the same transaction appearing twice |
| **Budget alerts** | Threshold alerts at 50 / 75 / 90 / 100% spend |
| **Spend trends** | Daily rhythm, category breakdown, savings rate |
| **Recurring detection** | Auto-detect subscriptions, EMIs, and ghost charges |
| **Encrypted storage** | AES-256 via SQLCipher. Your data never leaves your device |

---

## Quick Start

### Prerequisites

```
Node.js >= 16
npm or yarn
```

### Install

```bash
git clone https://github.com/your-org/fintrack
cd fintrack
npm install
```

### Initialize the database

```typescript
import { getDatabaseInstance } from './db-client';

const db = getDatabaseInstance();
await db.initialize('fintrack.db', 'your-secure-password');
// AES-256 encrypted SQLite — ready.
```

### Parse your first SMS

```typescript
import { parseSMS } from './sms-parser-index';

const sms = 'Dear Customer, INR 500 debited from A/c XXXXXX5678 on 28-May-2024 via UPI/ZOMATO. Ref No: 12345ABCDE.';
const txn = parseSMS(sms);

// {
//   amount: 500,
//   merchant: 'ZOMATO',
//   merchantNormalized: 'ZOMATO',
//   category: 'Food',
//   date: '2024-05-28T...',
//   accountLast4: '5678',
//   bankName: 'HDFC',
//   transactionType: 'debit',
//   source: 'sms',
//   confidence: 0.95
// }
```

### Import a bank statement

```typescript
import { StatementUploadOrchestrator } from './statement-upload-orchestrator';

const result = await StatementUploadOrchestrator.processUpload({
  filename: 'hdfc_statement.csv',
  content: csvContent,
  accountLast4: '5678'
});

console.log(`Ingested: ${result.transactionsIngested}`);
console.log(`Duplicates skipped: ${result.duplicatesSkipped}`);
console.log(`Flagged for review: ${result.reviewRequired}`);
```

---

## Features

### SMS Parsing

Transactions are detected and parsed the moment an SMS arrives. Each bank is a self-contained plugin — dropping in a new bank requires zero changes to core logic.

**Supported banks:**

| Bank | SMS | CSV | Excel |
|---|:---:|:---:|:---:|
| HDFC Bank | ✅ | ✅ | ✅ |
| ICICI Bank | ✅ | ✅ | ✅ |
| SBI | ✅ | ✅ | ✅ |
| Axis Bank | ✅ | ✅ | ✅ |
| Kotak Mahindra | ✅ | ✅ | ✅ |
| Generic CSV | — | ✅ | — |
| PDF (OCR-ready) | — | — | ✅ |

Every parser extracts: amount · merchant · date/time · account last 4 · transaction type · bank · reference ID.

---

### Deduplication Engine

When the same transaction arrives from two sources (e.g., both an SMS and a CSV import), the dedup engine catches it before it's written.

**Scoring (0–100):**

| Signal | Points |
|---|:---:|
| Exact amount match | 40 |
| Timestamp within 5 minutes | 30 |
| Merchant similarity ≥ 0.8 (Levenshtein) | 20 |
| Same account last 4 digits | 10 |
| Same-source batch bonus | +10 |

| Score | Decision |
|---|---|
| ≥ 80 | Duplicate — skip and flag |
| 50 – 79 | Possible duplicate — surface for user review |
| < 50 | Unique — process normally |

**Example:**

```
SMS:  ZOMATO · ₹500 · 10:00 AM · account **5678
CSV:  ZOMATO · ₹500 · 10:02 AM · account **5678

Score: 40 (amount) + 30 (timestamp) + 20 (merchant) + 10 (account) = 100 → Duplicate ✓
```

---

### Intelligent Categorization

```
Merchant lookup → Merchant normalization → Keyword rules → Uncategorized
     95%                                        70%               0%
```

**Pre-seeded mappings (27 merchants):**

| Category | Merchants |
|---|---|
| 🍔 Food | Zomato, Swiggy, Uber Eats, Starbucks |
| ✈️ Travel | Uber, Ola, MakeMyTrip, IRCTC, RedBus |
| 🛍️ Shopping | Amazon, Flipkart, Myntra, Meesho |
| 🎬 Entertainment | Netflix, Spotify, Hotstar, BookMyShow |
| 📱 Utilities | Airtel, Jio, Vodafone, BSNL |
| 🏥 Healthcare | 1mg, Practo, Apollo, PharmEasy |

**User corrections are permanent.** Fix a miscategorized merchant once — FinTrack never repeats that mistake. Corrections are stored in a `user_corrections` table designed to be swapped with an ML model in a future phase.

---

### Transaction Pipeline

```
SMS arrives / File uploaded
        ↓
Parse via bank plugin
        ↓
Normalize merchant  ("UPI/ZOMATO_123" → "ZOMATO")
        ↓
Deduplication check  (5-minute window, fuzzy scoring)
        ↓
Categorize  (corrections → map → keywords)
        ↓
Encrypt & store in SQLite
        ↓
Never leaves your device
```

---

## Architecture

```
fintrack/
├── types.ts                             # All TypeScript interfaces
│
├── Phase 1 — SMS Parsing & Core
│   ├── sms-parser-hdfc.ts
│   ├── sms-parser-icici.ts
│   ├── sms-parser-sbi.ts
│   ├── sms-parser-axis.ts
│   ├── sms-parser-kotak.ts
│   ├── sms-parser-index.ts             # Parser orchestrator
│   ├── dedup-engine.ts                 # Fuzzy deduplication
│   ├── db-schema.ts                    # SQLite schema + seed data
│   ├── db-client.ts                    # SQLCipher wrapper
│   ├── merchant-normalizer.ts          # String normalization
│   ├── txn-ingest-pipeline.ts          # End-to-end pipeline
│   └── phase1.tests.ts                 # Unit tests
│
├── Phase 2 — Multi-Format Ingestion
│   ├── statement-parser-csv.ts         # CSV + bank auto-detection
│   ├── statement-parser-excel.ts       # Excel (multi-sheet)
│   ├── statement-parser-pdf.ts         # PDF + manual entry fallback
│   └── statement-upload-orchestrator.ts
│
├── Phase 3 — React Native UI
│   └── (navigation, theme, onboarding, screens)
│
└── docs/
    ├── ARCHITECTURE.md
    ├── PHASE1_README.md
    ├── PHASE2_README.md
    ├── PHASE3_README.md
    └── FILE_INDEX.md                   # Full API reference
```

**17 core files. 0 external APIs. 100% local.**

---

## Privacy & Security

FinTrack is built around a single principle: **your financial data is yours**.

| Layer | Implementation |
|---|---|
| Database encryption | SQLCipher (AES-256) |
| Password hashing | SHA-256 |
| Biometric unlock | Fingerprint / Face ID *(Phase 3)* |
| Network requests | None by default |
| Analytics SDKs | None |
| Crash reporters | None |
| Account requirement | None |
| Cloud sync | Optional, encrypted, user-controlled |

---

## Testing

```typescript
import { runAllTests } from './phase1.tests';

runAllTests();
// ✓ HDFC SMS parser
// ✓ ICICI SMS parser
// ✓ SBI SMS parser
// ✓ Axis SMS parser
// ✓ Kotak SMS parser
// ✓ Merchant normalization
// ✓ Deduplication engine
```

Run individual suites:

```typescript
import { tests } from './phase1.tests';

tests.sms();            // All SMS parsers
tests.normalization();  // Merchant normalization rules
tests.dedup();          // Deduplication scoring
```

---

## Performance

| Operation | Typical time |
|---|---|
| Parse single SMS | ~5ms |
| Dedup check (100 transactions) | ~15ms |
| Categorize transaction | ~2ms |
| SQLite indexed query | ~5–50ms |
| Batch ingest (100 transactions) | ~500ms |

---

## Roadmap

### ✅ Complete

- [x] **Phase 1** — SMS parsers (5 banks), dedup engine, SQLite schema, categorization, user corrections, unit tests
- [x] **Phase 2** — CSV / Excel / PDF import, upload orchestrator, custom column mapping
- [x] **Phase 3** — React Native UI framework, onboarding, navigation, theme system

### ⏳ In Progress

- [ ] **Phase 4** — Dashboard & Transaction Integration
  - Live database queries on all screens
  - Transaction list with swipe actions (edit / delete / reimburse)
  - Category-specific budgets and progress tracking

### 🔲 Planned

- [ ] **Phase 5** — Insights & Recurring Detection
  - Spending spike alerts ("30% more on Food this month")
  - Ghost subscription detection (recurring charge, no recent usage)
  - Recurring transaction recognition — subscriptions, EMIs, salary

- [ ] **Phase 6** — Advanced Features
  - Credit card due-date management and utilization alerts
  - CSV / Excel export for tax filing
  - Home screen widgets (today's spend, monthly snapshot)
  - Encrypted cloud backup (user-controlled)
  - Receipt photo attachments

---

## Contributing

### Add a new bank (SMS)

1. Create `sms-parser-{bankname}.ts`
2. Implement the `SMSParserPlugin` interface
3. Export as default
4. Done — no changes to core required

```typescript
// sms-parser-newbank.ts
import { SMSParserPlugin, ParsedTransaction } from './types';

const NewBankParser: SMSParserPlugin = {
  bankName: 'New Bank',
  canParse: (sms: string) => sms.includes('NewBank'),
  parse: (sms: string): ParsedTransaction | null => {
    // Extract fields via regex
    // Return normalized transaction or null
  }
};

export default NewBankParser;
```

### Update categories or merchant rules

Edit `SEED_DATA` in `db-schema.ts`:

```typescript
// Add merchant mapping
merchantCategoryMap: {
  'BLINKIT': 'Food',
  'NYKAA': 'Shopping',
  // ...
}

// Add keyword rule
categoryRules: [
  { keywords: ['pharmacy', 'chemist', 'medplus'], category: 'Healthcare' },
  // ...
]
```

---

## Stack

| Layer | Technology |
|---|---|
| Mobile framework | Expo (React Native) |
| Local database | SQLite 3 + SQLCipher |
| CSV parsing | PapaParse |
| Excel parsing | xlsx |
| PDF parsing | pdfjs-dist *(optional, OCR-ready)* |
| Fuzzy matching | Levenshtein distance |
| Date handling | date-fns |
| Type safety | TypeScript 5.3+ |
| IDs | UUID v4 |

---

## FAQ

**Will my data ever go to the cloud?**  
No. Everything stays on-device by default. You can optionally enable encrypted cloud backup — that's your choice, not ours.

**How is my data protected?**  
SQLCipher (AES-256) encryption, password protection, and optional biometric unlock. There is no way for FinTrack to access your data remotely.

**My bank isn't supported. Can I still use it?**  
Yes — if your bank provides CSV or Excel exports, use the statement importer with custom column mapping. Otherwise, use manual entry. SMS support can be added by contributing a parser plugin.

**I miscategorized a transaction. Will it happen again?**  
No. Fix it once and FinTrack remembers the correction permanently for that merchant.

**Does it work without internet?**  
Fully. Every feature works offline. Internet is only used for optional encrypted cloud backup.

**Can I export my data for tax filing?**  
CSV and Excel export are planned for Phase 4.

---

## License

MIT — free to use, modify, and distribute.

---

<div align="center">

Built for Indians who want financial clarity without compromising privacy.

**FinTrack v1.0** · Phases 1–3 complete · Phase 4 in progress

</div>