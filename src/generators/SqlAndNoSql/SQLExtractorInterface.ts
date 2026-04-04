// SQLExtractorInterface.ts
// Interfaces and implementations for SQL database extraction using proper design patterns

import { Client as PgClient } from 'pg';
import mysql from 'mysql2/promise';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

// ============================================================================
// STRATEGY PATTERN - Different extraction strategies for different SQL DBs
// ============================================================================

/**
 * Abstract base class for SQL extraction strategies
 */
export abstract class SQLExtractionStrategy {
  /**
   * List available databases/schemas (optional, for multi-database systems)
   */
  async listDatabases?(connectionString: string, options?: any): Promise<any[]>;

  /**
   * Extract schema from database
   */
  abstract extract(connectionString: string, options?: any): Promise<any>;

  /**
   * Normalize column type to standard format
   */
  normalizeType(type: string): string {
    const typeMap: Record<string, string> = {
      'character varying': 'varchar',
      'integer': 'int',
      'bigint': 'bigint',
      'smallint': 'smallint',
      'boolean': 'boolean',
      'timestamp without time zone': 'timestamp',
      'timestamp with time zone': 'timestamptz',
      'double precision': 'double',
      'real': 'float',
      'text': 'text',
      'json': 'json',
      'jsonb': 'jsonb',
      'uuid': 'uuid',
      'date': 'date'
    };

    const lowerType = type.toLowerCase();
    return typeMap[lowerType] || type;
  }
}

// ============================================================================
// CONCRETE STRATEGIES
// ============================================================================

/**
 * PostgreSQL extraction strategy
 */
export class PostgreSQLStrategy extends SQLExtractionStrategy {
  /**
   * List available schemas (PostgreSQL uses schemas, not separate databases in most cases)
   */
  async listDatabases(connectionString: string, options: any = {}) {
    const { timeoutMs = 30000 } = options;
    
    const client = new PgClient({
      connectionString,
      ssl: connectionString.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: timeoutMs,
      query_timeout: timeoutMs
    } as any);

    try {
      await client.connect();
      console.log('✓ Connected to PostgreSQL to list schemas...');

      // Get all non-system schemas
      const schemasQuery = `
        SELECT schema_name
        FROM information_schema.schemata
        WHERE schema_name NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
        ORDER BY schema_name;
      `;

      const schemasResult = await client.query(schemasQuery);
      await client.end();

      return schemasResult.rows.map((row: any) => ({
        name: row.schema_name,
        type: 'schema'
      }));

    } catch (error) {
      try { await client.end(); } catch (e) {}
      throw error;
    }
  }

  async extract(connectionString: string, options: any = {}) {
    const { timeoutMs = 30000, selectedDatabase = null } = options;
    
    const client = new PgClient({
      connectionString,
      ssl: connectionString.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: timeoutMs,
      query_timeout: timeoutMs
    } as any);

    try {
      await client.connect();
      console.log('✓ Connected to PostgreSQL');

      const result: any = {
        databaseType: 'PostgreSQL',
        tables: [],
        views: []
      };

      // Get all tables
      let tablesQuery = `
        SELECT table_schema, table_name, table_type
        FROM information_schema.tables
        WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
          AND table_type IN ('BASE TABLE', 'VIEW')
      `;

      // If a specific schema is selected, filter by it
      if (selectedDatabase) {
        tablesQuery += ` AND table_schema = '${selectedDatabase}'`;
      }

      tablesQuery += ` ORDER BY table_schema, table_name;`;

      const tablesResult = await client.query(tablesQuery);
      console.log(`Found ${tablesResult.rows.length} tables/views`);

      for (const table of tablesResult.rows) {
        try {
          const tableData = await this.extractTableData(client, table);
          result.tables.push(tableData);
          console.log(`  ✓ ${table.table_schema}.${table.table_name}`);
        } catch (e: any) {
          console.warn(`  ✗ ${table.table_name}: ${e.message}`);
        }
      }

      await client.end();
      return result;

    } catch (error) {
      try { await client.end(); } catch (e) {}
      throw error;
    }
  }

  async extractTableData(client: PgClient, table: any) {
    const schemaName = table.table_schema;
    const tableName = table.table_name;

    // Get columns
    const columnsQuery = `
      SELECT 
        column_name,
        data_type,
        character_maximum_length,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_schema = $1 AND table_name = $2
      ORDER BY ordinal_position;
    `;
    const columnsResult = await client.query(columnsQuery, [schemaName, tableName]);

    // Get primary keys
    let primaryKeys: string[] = [];
    try {
      const pkQuery = `
        SELECT column_name
        FROM information_schema.key_column_usage
        WHERE table_schema = $1 AND table_name = $2
          AND constraint_name IN (
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_schema = $1 AND table_name = $2
              AND constraint_type = 'PRIMARY KEY'
          );
      `;
      const pkResult = await client.query(pkQuery, [schemaName, tableName]);
      primaryKeys = pkResult.rows.map((r: any) => r.column_name);
    } catch (e: any) {
      console.warn(`    Could not get primary keys: ${e.message}`);
    }

    // Get foreign keys
    let foreignKeys: any[] = [];
    try {
      const fkQuery = `
        SELECT
          kcu.column_name,
          ccu.table_schema AS foreign_table_schema,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = $1 AND tc.table_name = $2;
      `;
      const fkResult = await client.query(fkQuery, [schemaName, tableName]);
      foreignKeys = fkResult.rows;
    } catch (e: any) {
      console.warn(`    Could not get foreign keys: ${e.message}`);
    }

    // Get indexes
    let indexes: any[] = [];
    try {
      const indexQuery = `
        SELECT indexname, indexdef
        FROM pg_indexes
        WHERE schemaname = $1 AND tablename = $2;
      `;
      const indexResult = await client.query(indexQuery, [schemaName, tableName]);
      indexes = indexResult.rows;
    } catch (e: any) {
      console.warn(`    Could not get indexes: ${e.message}`);
    }

    return {
      schema: schemaName,
      name: tableName,
      type: table.table_type,
      columns: columnsResult.rows.map((col: any) => ({
        name: col.column_name,
        dataType: this.normalizeType(col.data_type),
        maxLength: col.character_maximum_length,
        nullable: col.is_nullable === 'YES',
        defaultValue: col.column_default,
        isPrimaryKey: primaryKeys.includes(col.column_name)
      })),
      foreignKeys: foreignKeys.map((fk: any) => ({
        column: fk.column_name,
        referencesTable: fk.foreign_table_name,
        referencesSchema: fk.foreign_table_schema,
        referencesColumn: fk.foreign_column_name
      })),
      indexes: indexes.map((idx: any) => ({
        name: idx.indexname,
        definition: idx.indexdef
      }))
    };
  }
}

/**
 * MySQL extraction strategy
 */
export class MySQLStrategy extends SQLExtractionStrategy {
  async extract(connectionString: string, options: any = {}) {
    const url = new URL(connectionString);
    
    const connection = await mysql.createConnection({
      host: url.hostname,
      port: parseInt(url.port) || 3306,
      user: url.username,
      password: url.password,
      database: url.pathname.slice(1),
      connectTimeout: 10000
    });

    try {
      console.log('✓ Connected to MySQL');

      const databaseName = url.pathname.slice(1);
      const result: any = {
        databaseType: 'MySQL',
        database: databaseName,
        tables: []
      };

      const [tables] = await connection.query(`
        SELECT TABLE_NAME, TABLE_TYPE
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = ?
      `, [databaseName]);

      console.log(`Found ${(tables as any[]).length} tables`);

      for (const table of tables as any[]) {
        try {
          const tableData = await this.extractTableData(connection, databaseName, table.TABLE_NAME);
          result.tables.push(tableData);
          console.log(`  ✓ ${table.TABLE_NAME}`);
        } catch (e: any) {
          console.warn(`  ✗ ${table.TABLE_NAME}: ${e.message}`);
        }
      }

      await connection.end();
      return result;

    } catch (error) {
      try { await connection.end(); } catch (e) {}
      throw error;
    }
  }

  async extractTableData(connection: any, databaseName: string, tableName: string) {
    const [columns] = await connection.query(`
      SELECT 
        COLUMN_NAME,
        DATA_TYPE,
        CHARACTER_MAXIMUM_LENGTH,
        IS_NULLABLE,
        COLUMN_DEFAULT,
        COLUMN_KEY,
        EXTRA
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
      ORDER BY ORDINAL_POSITION
    `, [databaseName, tableName]);

    let foreignKeys: any[] = [];
    try {
      const [fks] = await connection.query(`
        SELECT 
          COLUMN_NAME,
          REFERENCED_TABLE_NAME,
          REFERENCED_COLUMN_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
          AND REFERENCED_TABLE_NAME IS NOT NULL
      `, [databaseName, tableName]);
      foreignKeys = fks as any[];
    } catch (e) {}

    let indexes: any[] = [];
    try {
      const [idxs] = await connection.query(`SHOW INDEX FROM \`${tableName}\``);
      indexes = idxs as any[];
    } catch (e) {}

    return {
      name: tableName,
      columns: (columns as any[]).map((col: any) => ({
        name: col.COLUMN_NAME,
        dataType: this.normalizeType(col.DATA_TYPE),
        maxLength: col.CHARACTER_MAXIMUM_LENGTH,
        nullable: col.IS_NULLABLE === 'YES',
        defaultValue: col.COLUMN_DEFAULT,
        isPrimaryKey: col.COLUMN_KEY === 'PRI',
        autoIncrement: col.EXTRA.includes('auto_increment')
      })),
      foreignKeys: foreignKeys.map((fk: any) => ({
        column: fk.COLUMN_NAME,
        referencesTable: fk.REFERENCED_TABLE_NAME,
        referencesColumn: fk.REFERENCED_COLUMN_NAME
      })),
      indexes: indexes.map((idx: any) => ({
        name: idx.Key_name,
        column: idx.Column_name,
        unique: idx.Non_unique === 0
      }))
    };
  }
}

/**
 * SQLite extraction strategy
 */
export class SQLiteStrategy extends SQLExtractionStrategy {
  async extract(filePath: string, options: any = {}) {
    const db = await open({
      filename: filePath,
      driver: sqlite3.Database
    });

    try {
      console.log('✓ Connected to SQLite');

      const result: any = {
        databaseType: 'SQLite',
        file: filePath,
        tables: []
      };

      const tables = await db.all(`
        SELECT name, type, sql
        FROM sqlite_master
        WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
        ORDER BY name
      `);

      console.log(`Found ${tables.length} tables`);

      for (const table of tables) {
        try {
          const tableData = await this.extractTableData(db, table);
          result.tables.push(tableData);
          console.log(`  ✓ ${table.name}`);
        } catch (e: any) {
          console.warn(`  ✗ ${table.name}: ${e.message}`);
        }
      }

      await db.close();
      return result;

    } catch (error) {
      try { await db.close(); } catch (e) {}
      throw error;
    }
  }

  async extractTableData(db: any, table: any) {
    const columns = await db.all(`PRAGMA table_info(${table.name})`);
    const foreignKeys = await db.all(`PRAGMA foreign_key_list(${table.name})`);
    const indexes = await db.all(`PRAGMA index_list(${table.name})`);

    return {
      name: table.name,
      createSQL: table.sql,
      columns: columns.map((col: any) => ({
        name: col.name,
        dataType: this.normalizeType(col.type),
        nullable: col.notnull === 0,
        defaultValue: col.dflt_value,
        isPrimaryKey: col.pk > 0
      })),
      foreignKeys: foreignKeys.map((fk: any) => ({
        column: fk.from,
        referencesTable: fk.table,
        referencesColumn: fk.to
      })),
      indexes: indexes.map((idx: any) => ({
        name: idx.name,
        unique: idx.unique === 1
      }))
    };
  }
}

// ============================================================================
// FACTORY PATTERN - Creates appropriate strategy based on database type
// ============================================================================

export class SQLExtractorFactory {
  static strategies: Record<string, any> = {
    'PostgreSQL': PostgreSQLStrategy,
    'MySQL': MySQLStrategy,
    'SQLite': SQLiteStrategy
  };

  /**
   * Create extraction strategy for given database type
   */
  static createExtractor(dbType: string): SQLExtractionStrategy {
    const StrategyClass = this.strategies[dbType];
    
    if (!StrategyClass) {
      throw new Error(`No extraction strategy found for database type: ${dbType}`);
    }

    return new StrategyClass();
  }

  /**
   * Register a new extraction strategy
   */
  static registerStrategy(dbType: string, StrategyClass: any) {
    this.strategies[dbType] = StrategyClass;
  }
}

// ============================================================================
// FACADE PATTERN - Simplified interface for SQL extraction
// ============================================================================

export class SQLExtractor {
  /**
   * List available databases/schemas from connection string
   */
  static async listDatabases(connectionString: string, dbType: string, options: any = {}) {
    console.log(`\nListing databases/schemas from ${dbType}...`);
    
    const strategy = SQLExtractorFactory.createExtractor(dbType);
    
    if (!strategy.listDatabases) {
      // If the strategy doesn't support listing, return empty array
      // This means single-database systems will skip the selection step
      return [];
    }
    
    const databases = await strategy.listDatabases(connectionString, options);
    console.log(`✓ Found ${databases.length} database(s)/schema(s)\n`);
    
    return databases;
  }

  /**
   * Extract schema from SQL database
   */
  static async extract(connectionString: string, dbType: string, options: any = {}) {
    console.log(`\nExtracting schema from ${dbType}...`);
    
    const strategy = SQLExtractorFactory.createExtractor(dbType);
    const schema = await strategy.extract(connectionString, options);
    
    console.log(`✓ Extraction complete: ${schema.tables.length} tables found\n`);
    
    return schema;
  }
}
