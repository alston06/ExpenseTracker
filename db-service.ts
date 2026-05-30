/**
 * Frontend Database Service Layer
 * Bridges UI screens with backend database queries
 * All queries are async and cache-friendly
 */

import * as SQLite from 'expo-sqlite';
import { Transaction, Budget, CreditCard } from '../types';

let db: SQLite.Database | null = null;

export async function initializeDatabase(): Promise<SQLite.Database> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('fintrack.db');
  }
  return db;
}

/**
 * Dashboard Queries
 */

export async function getMonthlyMetrics(month: string): Promise<{
  totalSpend: number;
  totalIncome: number;
  savingsAmount: number;
  savingsRate: number;
  debitCount: number;
  creditCount: number;
}> {
  const database = await initializeDatabase();
  
  try {
    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum}-01`;
    
    // Last day of month
    const nextMonth = new Date(parseInt(year), parseInt(monthNum), 1);
    const lastDayOfMonth = new Date(nextMonth.getTime() - 1).getDate();
    const endDate = `${year}-${monthNum}-${String(lastDayOfMonth).padStart(2, '0')}`;

    const result = await database.getAllAsync<any[]>(
      `SELECT
        SUM(CASE WHEN transactionType = 'credit' THEN amount ELSE 0 END) as totalIncome,
        SUM(CASE WHEN transactionType = 'debit' THEN amount ELSE 0 END) as totalSpend,
        COUNT(CASE WHEN transactionType = 'debit' THEN 1 END) as debitCount,
        COUNT(CASE WHEN transactionType = 'credit' THEN 1 END) as creditCount
       FROM transactions
       WHERE date BETWEEN ? AND ? AND isDuplicate = 0`,
      [startDate, endDate]
    );

    const row = result?.[0] || {};
    const totalIncome = parseFloat(row.totalIncome) || 0;
    const totalSpend = parseFloat(row.totalSpend) || 0;
    const savingsAmount = totalIncome - totalSpend;
    const savingsRate = totalIncome > 0 ? Math.round((savingsAmount / totalIncome) * 100) : 0;

    return {
      totalSpend,
      totalIncome,
      savingsAmount,
      savingsRate,
      debitCount: row.debitCount || 0,
      creditCount: row.creditCount || 0,
    };
  } catch (error) {
    console.error('Failed to fetch monthly metrics:', error);
    return {
      totalSpend: 0,
      totalIncome: 0,
      savingsAmount: 0,
      savingsRate: 0,
      debitCount: 0,
      creditCount: 0,
    };
  }
}

export async function getTopMerchants(
  month: string,
  limit: number = 5
): Promise<Array<{ merchant: string; amount: number; category: string }>> {
  const database = await initializeDatabase();

  try {
    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum}-01`;
    const nextMonth = new Date(parseInt(year), parseInt(monthNum), 1);
    const lastDayOfMonth = new Date(nextMonth.getTime() - 1).getDate();
    const endDate = `${year}-${monthNum}-${String(lastDayOfMonth).padStart(2, '0')}`;

    const results = await database.getAllAsync<any[]>(
      `SELECT
        merchantNormalized as merchant,
        category,
        SUM(amount) as amount
       FROM transactions
       WHERE date BETWEEN ? AND ? 
         AND transactionType = 'debit' 
         AND isDuplicate = 0
       GROUP BY merchantNormalized
       ORDER BY amount DESC
       LIMIT ?`,
      [startDate, endDate, limit]
    );

    return results.map((row) => ({
      merchant: row.merchant || 'Unknown',
      amount: parseFloat(row.amount) || 0,
      category: row.category || 'Uncategorized',
    }));
  } catch (error) {
    console.error('Failed to fetch top merchants:', error);
    return [];
  }
}

export async function getMonthlyTransactions(month: string): Promise<Transaction[]> {
  const database = await initializeDatabase();

  try {
    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum}-01`;
    const nextMonth = new Date(parseInt(year), parseInt(monthNum), 1);
    const lastDayOfMonth = new Date(nextMonth.getTime() - 1).getDate();
    const endDate = `${year}-${monthNum}-${String(lastDayOfMonth).padStart(2, '0')}`;

    const results = await database.getAllAsync<any[]>(
      `SELECT * FROM transactions
       WHERE date BETWEEN ? AND ? AND isDuplicate = 0
       ORDER BY date DESC`,
      [startDate, endDate]
    );

    return results.map((row) => parseTransactionRow(row));
  } catch (error) {
    console.error('Failed to fetch monthly transactions:', error);
    return [];
  }
}

export async function getSevenDaySpends(endDate: string = new Date().toISOString().split('T')[0]): Promise<number[]> {
  const database = await initializeDatabase();

  try {
    const spends: number[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const result = await database.getAllAsync<any[]>(
        `SELECT SUM(amount) as total FROM transactions
         WHERE date = ? AND transactionType = 'debit' AND isDuplicate = 0`,
        [dateStr]
      );

      const total = result?.[0]?.total ? parseFloat(result[0].total) : 0;
      spends.push(total);
    }

    return spends;
  } catch (error) {
    console.error('Failed to fetch 7-day spends:', error);
    return Array(7).fill(0);
  }
}

/**
 * Transaction Queries
 */

export async function getAllTransactions(
  filters?: {
    category?: string;
    bank?: string;
    startDate?: string;
    endDate?: string;
  }
): Promise<Transaction[]> {
  const database = await initializeDatabase();

  try {
    let query = `SELECT * FROM transactions WHERE isDuplicate = 0`;
    const params: any[] = [];

    if (filters?.category) {
      query += ` AND category = ?`;
      params.push(filters.category);
    }
    if (filters?.bank) {
      query += ` AND bankName = ?`;
      params.push(filters.bank);
    }
    if (filters?.startDate) {
      query += ` AND date >= ?`;
      params.push(filters.startDate);
    }
    if (filters?.endDate) {
      query += ` AND date <= ?`;
      params.push(filters.endDate);
    }

    query += ` ORDER BY date DESC LIMIT 1000`;

    const results = await database.getAllAsync<any[]>(query, params);
    return results.map((row) => parseTransactionRow(row));
  } catch (error) {
    console.error('Failed to fetch transactions:', error);
    return [];
  }
}

export async function insertTransaction(txn: Partial<Transaction>): Promise<string> {
  const database = await initializeDatabase();

  try {
    const now = new Date().toISOString();
    await database.runAsync(
      `INSERT INTO transactions (
        id, amount, merchant, merchantNormalized, category, subcategory,
        date, accountLast4, bankName, transactionType, source, referenceId,
        notes, tags, moodEmoji, isRecurring, isReimbursed, isDuplicate,
        confidence, createdAt, updatedAt
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        txn.id || generateId(),
        txn.amount || 0,
        txn.merchant || '',
        txn.merchantNormalized || txn.merchant || '',
        txn.category || 'Uncategorized',
        txn.subcategory || '',
        txn.date || new Date().toISOString().split('T')[0],
        txn.accountLast4 || '',
        txn.bankName || 'Manual',
        txn.transactionType || 'debit',
        txn.source || 'manual',
        txn.referenceId || '',
        txn.notes || '',
        JSON.stringify(txn.tags || []),
        txn.moodEmoji || '',
        txn.isRecurring ? 1 : 0,
        txn.isReimbursed ? 1 : 0,
        txn.isDuplicate ? 1 : 0,
        txn.confidence || 0,
        now,
        now,
      ]
    );

    return txn.id || generateId();
  } catch (error) {
    console.error('Failed to insert transaction:', error);
    throw error;
  }
}

export async function updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
  const database = await initializeDatabase();

  try {
    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (key === 'id' || key === 'createdAt') return;
      fields.push(`${key} = ?`);
      if (typeof value === 'object' && value !== null) {
        values.push(JSON.stringify(value));
      } else {
        values.push(value);
      }
    });

    if (fields.length === 0) return;

    fields.push('updatedAt = ?');
    values.push(new Date().toISOString());
    values.push(id);

    await database.runAsync(
      `UPDATE transactions SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
  } catch (error) {
    console.error('Failed to update transaction:', error);
    throw error;
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const database = await initializeDatabase();

  try {
    await database.runAsync(
      `DELETE FROM transactions WHERE id = ?`,
      [id]
    );
  } catch (error) {
    console.error('Failed to delete transaction:', error);
    throw error;
  }
}

/**
 * Budget Queries
 */

export async function getBudget(category: string): Promise<Budget | null> {
  const database = await initializeDatabase();

  try {
    const result = await database.getAllAsync<any[]>(
      `SELECT * FROM budgets WHERE category = ?`,
      [category]
    );

    return result?.[0] || null;
  } catch (error) {
    console.error('Failed to fetch budget:', error);
    return null;
  }
}

export async function getAllBudgets(): Promise<Budget[]> {
  const database = await initializeDatabase();

  try {
    const results = await database.getAllAsync<any[]>(
      `SELECT * FROM budgets ORDER BY category`
    );

    return results as Budget[];
  } catch (error) {
    console.error('Failed to fetch budgets:', error);
    return [];
  }
}

export async function upsertBudget(budget: Budget): Promise<void> {
  const database = await initializeDatabase();

  try {
    await database.runAsync(
      `INSERT OR REPLACE INTO budgets (category, amount, alertThreshold, lastAlertDate, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        budget.category,
        budget.amount,
        budget.alertThreshold || 100,
        budget.lastAlertDate || null,
        budget.createdAt || new Date().toISOString(),
        new Date().toISOString(),
      ]
    );
  } catch (error) {
    console.error('Failed to upsert budget:', error);
    throw error;
  }
}

/**
 * Merchant Correction Queries
 */

export async function getMerchantCategory(merchant: string): Promise<string | null> {
  const database = await initializeDatabase();

  try {
    const result = await database.getAllAsync<any[]>(
      `SELECT * FROM merchantCorrections WHERE merchant = ? ORDER BY createdAt DESC LIMIT 1`,
      [merchant]
    );

    return result?.[0]?.category || null;
  } catch (error) {
    console.error('Failed to fetch merchant category:', error);
    return null;
  }
}

export async function storeMerchantCorrection(merchant: string, category: string): Promise<void> {
  const database = await initializeDatabase();

  try {
    await database.runAsync(
      `INSERT OR REPLACE INTO merchantCorrections (merchant, category, createdAt)
       VALUES (?, ?, ?)`,
      [merchant, category, new Date().toISOString()]
    );
  } catch (error) {
    console.error('Failed to store merchant correction:', error);
    throw error;
  }
}

/**
 * Helper Functions
 */

function parseTransactionRow(row: any): Transaction {
  return {
    id: row.id,
    amount: parseFloat(row.amount) || 0,
    merchant: row.merchant || '',
    merchantNormalized: row.merchantNormalized || '',
    category: row.category || 'Uncategorized',
    subcategory: row.subcategory || '',
    date: row.date || new Date().toISOString().split('T')[0],
    accountLast4: row.accountLast4 || '',
    bankName: row.bankName || '',
    transactionType: row.transactionType || 'debit',
    source: row.source || 'manual',
    referenceId: row.referenceId || '',
    notes: row.notes || '',
    tags: row.tags ? JSON.parse(row.tags) : [],
    moodEmoji: row.moodEmoji || '',
    isRecurring: Boolean(row.isRecurring),
    isReimbursed: Boolean(row.isReimbursed),
    isDuplicate: Boolean(row.isDuplicate),
    confidence: parseFloat(row.confidence) || 0,
    createdAt: row.createdAt || new Date().toISOString(),
    updatedAt: row.updatedAt || new Date().toISOString(),
  };
}

function generateId(): string {
  return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
