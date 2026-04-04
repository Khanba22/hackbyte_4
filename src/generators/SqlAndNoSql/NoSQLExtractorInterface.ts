// NoSQLExtractorInterface.ts
// Interfaces and implementations for NoSQL database extraction using proper design patterns

import { MongoClient } from 'mongodb';
import * as AWS from 'aws-sdk';


// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function inferType(value: any): any {
  if (value === null) return "null";
  if (value === undefined) return "undefined";

  if (Array.isArray(value)) {
    if (value.length === 0) return { type: "array", items: "any" };
    const itemTypes = new Set(value.map(v => JSON.stringify(inferType(v))));
    if (itemTypes.size === 1) {
      return { type: "array", items: inferType(value[0]) };
    }
    return { type: "array", items: "mixed" };
  }

  if (typeof value === "object") {
    if ((value as any)._bsontype === 'ObjectID' || value.constructor?.name === 'ObjectId') {
      return "ObjectId";
    }
    if (value instanceof Date || (value as any)._bsontype === 'Date') {
      return "Date";
    }
    if (value.constructor?.name === 'Binary') {
      return "Binary";
    }
    return inferObject(value);
  }

  return typeof value;
}

export function inferObject(obj: any): any {
  const schema: any = {};
  for (const key in obj) {
    if (obj[key] === undefined) continue;
    schema[key] = inferType(obj[key]);
  }
  return schema;
}

// ============================================================================
// STRATEGY PATTERN - Different extraction strategies for different NoSQL DBs
// ============================================================================

/**
 * Abstract base class for NoSQL extraction strategies
 */
export abstract class NoSQLExtractionStrategy {
  /**
   * List available databases (optional, for multi-database systems)
   */
  async listDatabases?(connectionString: string, options?: any): Promise<any[]>;

  /**
   * Extract schema from database
   */
  abstract extract(connectionString: string, options?: any): Promise<any>;

  /**
   * Merge multiple schemas into one
   */
  mergeSchemas(schemas: any[]): any {
    let merged: any = {};
    for (const schema of schemas) {
      merged = { ...merged, ...schema };
    }
    return merged;
  }

  /**
   * Calculate field frequency across documents
   */
  calculateFieldFrequency(documents: any[]): Record<string, number> {
    const frequency: Record<string, number> = {};
    for (const doc of documents) {
      for (const key in doc) {
        if (key === '_id') continue;
        frequency[key] = (frequency[key] || 0) + 1;
      }
    }
    return frequency;
  }
}

// ============================================================================
// CONCRETE STRATEGIES
// ============================================================================

/**
 * MongoDB extraction strategy
 */
export class MongoDBStrategy extends NoSQLExtractionStrategy {
  /**
   * List available databases
   */
  async listDatabases(connectionString: string, options: any = {}) {
    const { timeoutMs = 30000 } = options;
    
    const client = new MongoClient(connectionString, {
      serverSelectionTimeoutMS: timeoutMs,
      connectTimeoutMS: timeoutMs
    });

    try {
      console.log('✓ Connecting to MongoDB to list databases...');
      await client.connect();
      
      const adminDb = client.db().admin();
      const { databases } = await adminDb.listDatabases();

      // Filter system databases
      let userDatabases = databases.filter((db: any) => 
        !['admin', 'local', 'config'].includes(db.name)
      );

      if (userDatabases.length === 0) {
        userDatabases = databases;
      }

      await client.close();
      
      return userDatabases.map((db: any) => ({
        name: db.name,
        sizeOnDisk: db.sizeOnDisk,
        empty: db.empty
      }));

    } catch (error) {
      try { await client.close(); } catch (e) {}
      throw error;
    }
  }

  async extract(connectionString: string, options: any = {}) {
    const { sampleSize = 200, timeoutMs = 30000, selectedDatabase = null } = options;
    
    const client = new MongoClient(connectionString, {
      serverSelectionTimeoutMS: timeoutMs,
      connectTimeoutMS: timeoutMs
    });

    try {
      console.log('✓ Connecting to MongoDB...');
      await client.connect();
      console.log('✓ Connected to MongoDB');

      const adminDb = client.db().admin();
      const { databases } = await adminDb.listDatabases();

      const result: any = {
        databaseType: 'MongoDB',
        databases: []
      };

      // Filter system databases
      let userDatabases = databases.filter((db: any) => 
        !['admin', 'local', 'config'].includes(db.name)
      );

      if (userDatabases.length === 0) {
        userDatabases = databases;
      }

      // If a specific database is selected, only extract that one
      if (selectedDatabase) {
        userDatabases = userDatabases.filter((db: any) => db.name === selectedDatabase);
        if (userDatabases.length === 0) {
          throw new Error(`Database "${selectedDatabase}" not found`);
        }
      }

      console.log(`Found ${userDatabases.length} database(s) to extract`);

      for (const dbInfo of userDatabases) {
        console.log(`  Processing database: ${dbInfo.name}`);
        
        try {
          const dbSchema = await this.extractDatabaseData(client, dbInfo, sampleSize);
          result.databases.push(dbSchema);
          console.log(`  ✓ Processed ${dbSchema.collections.length} collections`);
        } catch (e: any) {
          console.error(`  ✗ Error: ${e.message}`);
          result.databases.push({
            name: dbInfo.name,
            error: e.message
          });
        }
      }

      await client.close();
      console.log('✓ MongoDB extraction complete\n');
      return result;

    } catch (error) {
      try { await client.close(); } catch (e) {}
      throw error;
    }
  }

  async extractDatabaseData(client: MongoClient, dbInfo: any, sampleSize: number) {
    const db = client.db(dbInfo.name);
    const collections = await db.listCollections().toArray();

    const dbSchema: any = {
      name: dbInfo.name,
      sizeOnDisk: dbInfo.sizeOnDisk,
      collections: []
    };

    for (const collInfo of collections) {
      const collName = collInfo.name;
      console.log(`    Processing collection: ${collName}`);

      try {
        const collection = db.collection(collName);

        // Get stats using the correct MongoDB command API
        let stats: any = {};
        try {
          stats = await db.command({ collStats: collName });
        } catch (e: any) {
          console.warn(`      Could not get stats: ${e.message}`);
        }

        // Get indexes
        let indexes: any[] = [];
        try {
          indexes = await collection.indexes();
        } catch (e: any) {
          console.warn(`      Could not get indexes: ${e.message}`);
        }

        // Sample documents
        const documents = await collection.find({}).limit(sampleSize).toArray();

        // Infer schema
        let mergedSchema: any = {};
        for (const doc of documents) {
          const { _id, ...cleanDoc } = doc;
          const inferred = inferObject(cleanDoc);
          mergedSchema = { ...mergedSchema, ...inferred };
        }

        const collectionSchema = {
          name: collName,
          type: collInfo.type || 'collection',
          documentCount: stats.count || 0,
          storageSize: stats.storageSize || 0,
          avgObjSize: stats.avgObjSize || 0,
          sampledDocuments: documents.length,
          indexes: indexes.map((idx: any) => ({
            name: idx.name,
            keys: idx.key,
            unique: idx.unique || false,
            sparse: idx.sparse || false
          })),
          schema: mergedSchema,
          fieldFrequency: this.calculateFieldFrequency(documents),
          sampleDocuments: documents.slice(0, 3).map((doc: any) => ({
            ...doc,
            _id: doc._id ? doc._id.toString() : undefined
          }))
        };

        dbSchema.collections.push(collectionSchema);
        console.log(`      ✓ Sampled ${documents.length} documents`);

      } catch (e: any) {
        console.warn(`      ✗ Error: ${e.message}`);
        dbSchema.collections.push({
          name: collName,
          error: e.message
        });
      }
    }

    return dbSchema;
  }
}

/**
 * DynamoDB extraction strategy
 */
export class DynamoDBStrategy extends NoSQLExtractionStrategy {
  async extract(connectionString: string, options: any = {}) {
    const { region = 'us-east-1', sampleSize = 100 } = options;
    
    AWS.config.update({ region });
    const dynamodb = new AWS.DynamoDB();
    const docClient = new AWS.DynamoDB.DocumentClient();

    try {
      console.log('✓ Connecting to DynamoDB...');

      const result: any = {
        databaseType: 'DynamoDB',
        region: region,
        tables: []
      };

      const { TableNames } = await dynamodb.listTables().promise();
      console.log(`Found ${TableNames?.length || 0} tables`);

      for (const tableName of TableNames || []) {
        console.log(`  Processing table: ${tableName}`);

        try {
          const tableData = await this.extractTableData(dynamodb, docClient, tableName, sampleSize);
          result.tables.push(tableData);
          console.log(`  ✓ Sampled ${tableData.sampledItems} items`);
        } catch (e: any) {
          console.warn(`  ✗ Error: ${e.message}`);
          result.tables.push({
            name: tableName,
            error: e.message
          });
        }
      }

      console.log('✓ DynamoDB extraction complete\n');
      return result;

    } catch (error) {
      throw error;
    }
  }

  async extractTableData(dynamodb: AWS.DynamoDB, docClient: AWS.DynamoDB.DocumentClient, tableName: string, sampleSize: number) {
    const { Table } = await dynamodb.describeTable({ TableName: tableName }).promise();

    const scanParams = {
      TableName: tableName,
      Limit: sampleSize
    };

    const { Items } = await docClient.scan(scanParams).promise();

    // Infer schema
    let mergedSchema: any = {};
    for (const item of Items || []) {
      const inferred = inferObject(item);
      mergedSchema = { ...mergedSchema, ...inferred };
    }

    return {
      name: tableName,
      status: Table?.TableStatus,
      itemCount: Table?.ItemCount,
      tableSizeBytes: Table?.TableSizeBytes,
      keySchema: Table?.KeySchema,
      attributeDefinitions: Table?.AttributeDefinitions,
      globalSecondaryIndexes: Table?.GlobalSecondaryIndexes || [],
      localSecondaryIndexes: Table?.LocalSecondaryIndexes || [],
      schema: mergedSchema,
      sampledItems: Items?.length || 0,
      sampleDocuments: (Items || []).slice(0, 3)
    };
  }
}

/**
 * Cassandra extraction strategy (placeholder for future implementation)
 */
export class CassandraStrategy extends NoSQLExtractionStrategy {
  async extract(connectionString: string, options: any = {}) {
    throw new Error('Cassandra extraction not yet implemented');
  }
}

// ============================================================================
// FACTORY PATTERN - Creates appropriate strategy based on database type
// ============================================================================

export class NoSQLExtractorFactory {
  static strategies: Record<string, any> = {
    'MongoDB': MongoDBStrategy,
    'DynamoDB': DynamoDBStrategy,
    'Cassandra': CassandraStrategy
  };

  /**
   * Create extraction strategy for given database type
   */
  static createExtractor(dbType: string): NoSQLExtractionStrategy {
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
// FACADE PATTERN - Simplified interface for NoSQL extraction
// ============================================================================

export class NoSQLExtractor {
  /**
   * List available databases from connection string
   */
  static async listDatabases(connectionString: string, dbType: string, options: any = {}) {
    console.log(`\nListing databases from ${dbType}...`);
    
    const strategy = NoSQLExtractorFactory.createExtractor(dbType);
    
    if (!strategy.listDatabases) {
      // If the strategy doesn't support listing, return empty array
      // This means single-database systems will skip the selection step
      return [];
    }
    
    const databases = await strategy.listDatabases(connectionString, options);
    console.log(`✓ Found ${databases.length} database(s)\n`);
    
    return databases;
  }

  /**
   * Extract schema from NoSQL database
   */
  static async extract(connectionString: string, dbType: string, options: any = {}) {
    console.log(`\nExtracting schema from ${dbType}...`);
    
    const strategy = NoSQLExtractorFactory.createExtractor(dbType);
    const schema = await strategy.extract(connectionString, options);
    
    const entityCount = schema.databases 
      ? schema.databases.reduce((sum: number, db: any) => sum + db.collections.length, 0)
      : schema.tables?.length || 0;
    
    console.log(`✓ Extraction complete: ${entityCount} collections/tables found\n`);
    
    return schema;
  }
}
