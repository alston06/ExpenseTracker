import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { SCHEMA, SEED_DATA } from './db-schema';

/**
 * SQLite Database Client with SQLCipher Encryption
 * Provides safe CRUD operations and migration management
 */
export class DatabaseClient {
  private db: SQLite.SQLiteDatabase | null = null;
  private isInitialized = false;
  private encryptionKey: string = '';

  /**
   * Initialize database with encryption
   * @param databaseName - Name of the database file
   * @param encryptionPassword - Password for SQLCipher encryption
   */
  async initialize(
    databaseName: string = 'fintrack.db',
    encryptionPassword: string = ''
  ): Promise<void> {
    try {
      // Generate encryption key from password
      if (encryptionPassword) {
        this.encryptionKey = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          encryptionPassword,
          { encoding: Crypto.CryptoEncoding.HEX }
        );
      }

      // Open or create database
      this.db = await SQLite.openDatabaseAsync(databaseName);

      // Enable write-ahead logging for better concurrency
      await this.db.execAsync('PRAGMA journal_mode = WAL');

      // Set encryption if password provided
      if (this.encryptionKey) {
        await this.db.execAsync(`PRAGMA key = '${this.encryptionKey}'`);
      }

      // Run migrations and seeding
      await this.runMigrations();
      await this.seedData();

      this.isInitialized = true;
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  /**
   * Run all migrations (create tables)
   */
  private async runMigrations(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // Execute all schema tables
      const schemaKeys = Object.keys(SCHEMA);
      for (const key of schemaKeys) {
        const sql = SCHEMA[key as keyof typeof SCHEMA];
        await this.db.execAsync(sql);
      }
      console.log('Migrations completed');
    } catch (error) {
      console.error('Migration failed:', error);
      throw error;
    }
  }

  /**
   * Seed initial data
   */
  private async seedData(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // Check if already seeded
      const result = await this.db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM merchantCategoryMap'
      );

      if (result && result.count > 0) {
        console.log('Database already seeded');
        return;
      }

      // Seed merchant category map
      for (const item of SEED_DATA.merchantCategoryMap) {
        await this.db.runAsync(
          `INSERT INTO merchantCategoryMap (id, merchantNormalized, category, subcategory, confidence, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `mcm_${item.merchantNormalized.replace(/\s/g, '_')}`,
            item.merchantNormalized,
            item.category,
            item.subcategory || null,
            0.95,
            new Date().toISOString(),
            new Date().toISOString(),
          ]
        );
      }

      // Seed category rules
      for (const rule of SEED_DATA.categoryRules) {
        await this.db.runAsync(
          `INSERT INTO categoryRules (id, category, ruleType, ruleValue, confidence, priority, createdAt)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `rule_${rule.ruleType}_${rule.ruleValue}`,
            rule.category,
            rule.ruleType,
            rule.ruleValue,
            rule.confidence,
            rule.priority,
            new Date().toISOString(),
          ]
        );
      }

      console.log('Seeding completed');
    } catch (error) {
      console.error('Seeding failed:', error);
      // Don't throw - seeding failures shouldn't block app startup
    }
  }

  /**
   * Execute a raw SQL query
   */
  async exec(sql: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.execAsync(sql);
  }

  /**
   * Run a query that returns rows
   */
  async query<T>(sql: string, params?: any[]): Promise<T[]> {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.getAllAsync<T>(sql, params);
  }

  /**
   * Get first result
   */
  async queryOne<T>(sql: string, params?: any[]): Promise<T | null> {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.getFirstAsync<T>(sql, params) || null;
  }

  /**
   * Insert a record
   */
  async insert(table: string, data: Record<string, any>): Promise<string> {
    if (!this.db) throw new Error('Database not initialized');

    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(',');

    const sql = `INSERT INTO ${table} (${columns.join(',')}) VALUES (${placeholders})`;
    await this.db.runAsync(sql, values);

    return data.id || '';
  }

  /**
   * Update a record
   */
  async update(
    table: string,
    id: string,
    data: Record<string, any>
  ): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const columns = Object.keys(data);
    const values = Object.values(data);
    const sets = columns.map(col => `${col} = ?`).join(',');

    const sql = `UPDATE ${table} SET ${sets} WHERE id = ?`;
    await this.db.runAsync(sql, [...values, id]);
  }

  /**
   * Delete a record (soft delete via deletedAt)
   */
  async delete(table: string, id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const sql = `UPDATE ${table} SET deletedAt = ? WHERE id = ?`;
    await this.db.runAsync(sql, [new Date().toISOString(), id]);
  }

  /**
   * Hard delete (completely remove record)
   */
  async hardDelete(table: string, id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const sql = `DELETE FROM ${table} WHERE id = ?`;
    await this.db.runAsync(sql, [id]);
  }

  /**
   * Get record by ID
   */
  async getById<T>(table: string, id: string): Promise<T | null> {
    if (!this.db) throw new Error('Database not initialized');

    const sql = `SELECT * FROM ${table} WHERE id = ? AND deletedAt IS NULL`;
    return this.db.getFirstAsync<T>(sql, [id]) || null;
  }

  /**
   * Begin transaction
   */
  async beginTransaction(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.execAsync('BEGIN TRANSACTION');
  }

  /**
   * Commit transaction
   */
  async commit(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.execAsync('COMMIT');
  }

  /**
   * Rollback transaction
   */
  async rollback(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.execAsync('ROLLBACK');
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      await this.db.closeAsync();
      this.db = null;
      this.isInitialized = false;
    }
  }

  /**
   * Check if database is initialized
   */
  isReady(): boolean {
    return this.isInitialized && this.db !== null;
  }
}

// Global database instance
let dbInstance: DatabaseClient | null = null;

/**
 * Get or create database instance
 */
export function getDatabaseInstance(): DatabaseClient {
  if (!dbInstance) {
    dbInstance = new DatabaseClient();
  }
  return dbInstance;
}

export default DatabaseClient;
