/**
 * SQLite Schema for FinTrack
 * All tables with their structure and initial seeding data
 */

export const SCHEMA = {
  transactions: `
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      amount REAL NOT NULL,
      merchant TEXT NOT NULL,
      merchantNormalized TEXT NOT NULL,
      category TEXT,
      subcategory TEXT,
      date TEXT NOT NULL,
      accountLast4 TEXT,
      bankName TEXT NOT NULL,
      transactionType TEXT NOT NULL CHECK(transactionType IN ('debit', 'credit', 'transfer', 'atm')),
      source TEXT NOT NULL CHECK(source IN ('sms', 'csv', 'pdf', 'excel', 'manual')),
      referenceId TEXT,
      notes TEXT,
      tags TEXT,
      moodEmoji TEXT,
      isRecurring INTEGER DEFAULT 0,
      isReimbursed INTEGER DEFAULT 0,
      isDuplicate INTEGER DEFAULT 0,
      confidence REAL DEFAULT 0.5 CHECK(confidence >= 0 AND confidence <= 1),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      deletedAt TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_merchantNormalized ON transactions(merchantNormalized);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
    CREATE INDEX IF NOT EXISTS idx_transactions_source ON transactions(source);
    CREATE INDEX IF NOT EXISTS idx_transactions_isDuplicate ON transactions(isDuplicate);
  `,

  merchantCategoryMap: `
    CREATE TABLE IF NOT EXISTS merchantCategoryMap (
      id TEXT PRIMARY KEY,
      merchantNormalized TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      subcategory TEXT,
      confidence REAL DEFAULT 0.95,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_merchantCategoryMap_normalized ON merchantCategoryMap(merchantNormalized);
  `,

  merchantCorrections: `
    CREATE TABLE IF NOT EXISTS merchantCorrections (
      id TEXT PRIMARY KEY,
      merchantNormalized TEXT NOT NULL,
      correctCategory TEXT NOT NULL,
      correctSubcategory TEXT,
      count INTEGER DEFAULT 1,
      timestamp TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_merchantCorrections_normalized ON merchantCorrections(merchantNormalized);
  `,

  budgets: `
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      month TEXT NOT NULL,
      spent REAL DEFAULT 0,
      lastAlertAt TEXT,
      alertThreshold TEXT DEFAULT 'fifty',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_budgets_month ON budgets(month);
    CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category, month);
  `,

  creditCards: `
    CREATE TABLE IF NOT EXISTS creditCards (
      id TEXT PRIMARY KEY,
      last4 TEXT NOT NULL,
      bankName TEXT NOT NULL,
      statementDate INTEGER,
      dueDate INTEGER,
      creditLimit REAL,
      currentSpend REAL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,

  recurringTransactions: `
    CREATE TABLE IF NOT EXISTS recurringTransactions (
      id TEXT PRIMARY KEY,
      merchantNormalized TEXT NOT NULL,
      category TEXT,
      averageAmount REAL NOT NULL,
      interval TEXT CHECK(interval IN ('weekly', 'monthly', 'quarterly')),
      occurrenceCount INTEGER DEFAULT 3,
      lastOccurrenceDate TEXT,
      nextPredictedDate TEXT,
      isActive INTEGER DEFAULT 1,
      isGhost INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_recurring_merchant ON recurringTransactions(merchantNormalized);
  `,

  alerts: `
    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      category TEXT,
      threshold REAL,
      message TEXT,
      isRead INTEGER DEFAULT 0,
      dismissedAt TEXT,
      createdAt TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_alerts_createdAt ON alerts(createdAt);
  `,

  insightCards: `
    CREATE TABLE IF NOT EXISTS insightCards (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('spending_spike', 'ghost_subscription', 'lifestyle_inflation', 'savings_opportunity', 'pre_pay_alert')),
      title TEXT NOT NULL,
      description TEXT,
      actionUrl TEXT,
      dismissedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,

  categoryRules: `
    CREATE TABLE IF NOT EXISTS categoryRules (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      ruleType TEXT NOT NULL CHECK(ruleType IN ('keyword', 'merchant_exact', 'pattern')),
      ruleValue TEXT NOT NULL,
      confidence REAL DEFAULT 0.8,
      priority INTEGER DEFAULT 100,
      createdAt TEXT NOT NULL
    );
  `,

  bankAccounts: `
    CREATE TABLE IF NOT EXISTS bankAccounts (
      id TEXT PRIMARY KEY,
      bankName TEXT NOT NULL,
      last4 TEXT NOT NULL,
      accountType TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,

  appSettings: `
    CREATE TABLE IF NOT EXISTS appSettings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,
};

export const SEED_DATA = {
  merchantCategoryMap: [
    // Food & Dining
    { merchantNormalized: 'ZOMATO', category: 'Food', subcategory: 'Restaurants' },
    { merchantNormalized: 'SWIGGY', category: 'Food', subcategory: 'Restaurants' },
    { merchantNormalized: 'UBER EATS', category: 'Food', subcategory: 'Restaurants' },
    { merchantNormalized: 'STARBUCKS', category: 'Food', subcategory: 'Coffee' },
    { merchantNormalized: 'MCDONALDS', category: 'Food', subcategory: 'Fast Food' },
    { merchantNormalized: 'SUBWAY', category: 'Food', subcategory: 'Fast Food' },

    // Travel & Transport
    { merchantNormalized: 'UBER', category: 'Travel', subcategory: 'Ride Sharing' },
    { merchantNormalized: 'OLA', category: 'Travel', subcategory: 'Ride Sharing' },
    { merchantNormalized: 'MAKEMYTRIP', category: 'Travel', subcategory: 'Flights' },
    { merchantNormalized: 'GOIBIBO', category: 'Travel', subcategory: 'Flights' },
    { merchantNormalized: 'IRCTC', category: 'Travel', subcategory: 'Railways' },

    // Shopping & Retail
    { merchantNormalized: 'AMAZON', category: 'Shopping', subcategory: 'Online Shopping' },
    { merchantNormalized: 'FLIPKART', category: 'Shopping', subcategory: 'Online Shopping' },
    { merchantNormalized: 'MYNTRA', category: 'Shopping', subcategory: 'Fashion' },
    { merchantNormalized: 'H&M', category: 'Shopping', subcategory: 'Fashion' },
    { merchantNormalized: 'MARK & SPENCER', category: 'Shopping', subcategory: 'Fashion' },

    // Entertainment
    { merchantNormalized: 'NETFLIX', category: 'Entertainment', subcategory: 'Streaming' },
    { merchantNormalized: 'SPOTIFY', category: 'Entertainment', subcategory: 'Music' },
    { merchantNormalized: 'HOTSTAR', category: 'Entertainment', subcategory: 'Streaming' },
    { merchantNormalized: 'PRIME VIDEO', category: 'Entertainment', subcategory: 'Streaming' },
    { merchantNormalized: 'BOOKMYSHOW', category: 'Entertainment', subcategory: 'Movies' },

    // Utilities
    { merchantNormalized: 'AIRTEL', category: 'Utilities', subcategory: 'Mobile' },
    { merchantNormalized: 'JIO', category: 'Utilities', subcategory: 'Mobile' },
    { merchantNormalized: 'VODAFONE', category: 'Utilities', subcategory: 'Mobile' },
    { merchantNormalized: 'BSNL', category: 'Utilities', subcategory: 'Mobile' },

    // Healthcare
    { merchantNormalized: '1MG', category: 'Healthcare', subcategory: 'Medicines' },
    { merchantNormalized: 'PRACTO', category: 'Healthcare', subcategory: 'Consultation' },
    { merchantNormalized: 'APOLLO', category: 'Healthcare', subcategory: 'Hospital' },
  ],

  categoryRules: [
    // Keyword-based rules for categories
    { category: 'Food', ruleType: 'keyword', ruleValue: 'RESTAURANT', confidence: 0.9 },
    { category: 'Food', ruleType: 'keyword', ruleValue: 'CAFE', confidence: 0.85 },
    { category: 'Travel', ruleType: 'keyword', ruleValue: 'TAXI', confidence: 0.9 },
    { category: 'Travel', ruleType: 'keyword', ruleValue: 'HOTEL', confidence: 0.9 },
    { category: 'Shopping', ruleType: 'keyword', ruleValue: 'STORE', confidence: 0.8 },
    { category: 'Entertainment', ruleType: 'keyword', ruleValue: 'TICKET', confidence: 0.85 },
    { category: 'Healthcare', ruleType: 'keyword', ruleValue: 'CLINIC', confidence: 0.9 },
    { category: 'Healthcare', ruleType: 'keyword', ruleValue: 'HOSPITAL', confidence: 0.95 },
  ],
};

export default SCHEMA;
