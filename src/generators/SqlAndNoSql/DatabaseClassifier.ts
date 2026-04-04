// DatabaseClassifier.ts
// Classifies database connection strings into SQL or NoSQL types

export class DatabaseClassifier {
  static DatabaseTypes = {
    // SQL Databases
    POSTGRESQL: 'PostgreSQL',
    MYSQL: 'MySQL',
    SQLITE: 'SQLite',
    
    // NoSQL Databases
    MONGODB: 'MongoDB',
    CASSANDRA: 'Cassandra',
    DYNAMODB: 'DynamoDB',
    REDIS: 'Redis',
    COUCHDB: 'CouchDB',
    
    // Unknown
    UNKNOWN: 'Unknown'
  };

  static DatabaseCategories = {
    SQL: 'SQL',
    NOSQL: 'NoSQL',
    UNKNOWN: 'Unknown'
  };

  /**
   * Classifies a database connection string
   * @param connectionString - Database connection URL
   * @returns Classification result
   */
  static classify(connectionString: string) {
    if (!connectionString || typeof connectionString !== 'string') {
      return {
        category: this.DatabaseCategories.UNKNOWN,
        type: this.DatabaseTypes.UNKNOWN,
        isValid: false,
        error: 'Invalid connection string'
      };
    }

    const lowerStr = connectionString.toLowerCase().trim();

    // SQL Database Detection
    if (lowerStr.startsWith('postgresql://') || lowerStr.startsWith('postgres://')) {
      return {
        category: this.DatabaseCategories.SQL,
        type: this.DatabaseTypes.POSTGRESQL,
        isValid: true,
        protocol: 'postgresql'
      };
    }

    if (lowerStr.startsWith('mysql://')) {
      return {
        category: this.DatabaseCategories.SQL,
        type: this.DatabaseTypes.MYSQL,
        isValid: true,
        protocol: 'mysql'
      };
    }

    if (lowerStr.endsWith('.db') || lowerStr.endsWith('.sqlite') || 
        lowerStr.endsWith('.sqlite3') || lowerStr.startsWith('sqlite://')) {
      return {
        category: this.DatabaseCategories.SQL,
        type: this.DatabaseTypes.SQLITE,
        isValid: true,
        protocol: 'file'
      };
    }

    // NoSQL Database Detection
    if (lowerStr.startsWith('mongodb://') || lowerStr.startsWith('mongodb+srv://')) {
      return {
        category: this.DatabaseCategories.NOSQL,
        type: this.DatabaseTypes.MONGODB,
        isValid: true,
        protocol: 'mongodb'
      };
    }

    if (lowerStr.startsWith('cassandra://') || lowerStr.includes('cassandra')) {
      return {
        category: this.DatabaseCategories.NOSQL,
        type: this.DatabaseTypes.CASSANDRA,
        isValid: true,
        protocol: 'cassandra'
      };
    }

    if (lowerStr === 'dynamodb' || lowerStr.startsWith('dynamodb:') || 
        lowerStr.includes('amazonaws.com/dynamodb')) {
      return {
        category: this.DatabaseCategories.NOSQL,
        type: this.DatabaseTypes.DYNAMODB,
        isValid: true,
        protocol: 'aws'
      };
    }

    if (lowerStr.startsWith('redis://') || lowerStr.startsWith('rediss://')) {
      return {
        category: this.DatabaseCategories.NOSQL,
        type: this.DatabaseTypes.REDIS,
        isValid: true,
        protocol: 'redis'
      };
    }

    if (lowerStr.startsWith('http://') && lowerStr.includes('5984')) {
      return {
        category: this.DatabaseCategories.NOSQL,
        type: this.DatabaseTypes.COUCHDB,
        isValid: true,
        protocol: 'http'
      };
    }

    return {
      category: this.DatabaseCategories.UNKNOWN,
      type: this.DatabaseTypes.UNKNOWN,
      isValid: false,
      error: 'Unsupported database type'
    };
  }

  /**
   * Check if the connection string is for a SQL database
   */
  static isSQL(connectionString: string): boolean {
    const result = this.classify(connectionString);
    return result.category === this.DatabaseCategories.SQL;
  }

  /**
   * Check if the connection string is for a NoSQL database
   */
  static isNoSQL(connectionString: string): boolean {
    const result = this.classify(connectionString);
    return result.category === this.DatabaseCategories.NOSQL;
  }

  /**
   * Get detailed information about the database type
   */
  static getDetails(connectionString: string) {
    const classification = this.classify(connectionString);
    
    const details = {
      ...classification,
      supportedFeatures: this.getSupportedFeatures(classification.type),
      recommendedSampleSize: this.getRecommendedSampleSize(classification.type)
    };

    return details;
  }

  /**
   * Get supported features for a database type
   */
  static getSupportedFeatures(dbType: string) {
    const features: Record<string, any> = {
      [this.DatabaseTypes.POSTGRESQL]: {
        schemas: true,
        foreignKeys: true,
        indexes: true,
        views: true,
        transactions: true,
        jsonSupport: true
      },
      [this.DatabaseTypes.MYSQL]: {
        schemas: false,
        foreignKeys: true,
        indexes: true,
        views: true,
        transactions: true,
        jsonSupport: true
      },
      [this.DatabaseTypes.SQLITE]: {
        schemas: false,
        foreignKeys: true,
        indexes: true,
        views: true,
        transactions: true,
        jsonSupport: true
      },
      [this.DatabaseTypes.MONGODB]: {
        collections: true,
        indexes: true,
        aggregation: true,
        transactions: true,
        schemaValidation: true
      },
      [this.DatabaseTypes.CASSANDRA]: {
        keyspaces: true,
        columnFamilies: true,
        clustering: true,
        replication: true
      },
      [this.DatabaseTypes.DYNAMODB]: {
        tables: true,
        indexes: true,
        streams: true,
        ttl: true
      },
      [this.DatabaseTypes.REDIS]: {
        keyValueStore: true,
        pubsub: true,
        transactions: true,
        ttl: true
      }
    };

    return features[dbType] || {};
  }

  /**
   * Get recommended sample size for schema extraction
   */
  static getRecommendedSampleSize(dbType: string): number {
    const sizes: Record<string, number> = {
      [this.DatabaseTypes.POSTGRESQL]: 100,
      [this.DatabaseTypes.MYSQL]: 100,
      [this.DatabaseTypes.SQLITE]: 50,
      [this.DatabaseTypes.MONGODB]: 200,
      [this.DatabaseTypes.CASSANDRA]: 100,
      [this.DatabaseTypes.DYNAMODB]: 100,
      [this.DatabaseTypes.REDIS]: 100
    };

    return sizes[dbType] || 100;
  }
}

export default DatabaseClassifier;
