// SchemaAdapter.ts
// ADAPTER PATTERN - Converts SQL and NoSQL schemas to unified frontend format

// ============================================================================
// TYPE MAPPERS
// ============================================================================

export class TypeMapper {
  static sqlToFrontendType: Record<string, string> = {
    // String types
    'varchar': 'String',
    'text': 'String',
    'char': 'String',
    'string': 'String',
    
    // Number types
    'int': 'Number',
    'integer': 'Number',
    'bigint': 'Number',
    'smallint': 'Number',
    'decimal': 'Number',
    'numeric': 'Number',
    'float': 'Number',
    'double': 'Number',
    'real': 'Number',
    
    // Boolean
    'boolean': 'Boolean',
    'bool': 'Boolean',
    
    // Date/Time
    'date': 'Date',
    'datetime': 'Date',
    'timestamp': 'Date',
    'timestamptz': 'Date',
    'time': 'Date',
    
    // JSON
    'json': 'String',
    'jsonb': 'String',
    
    // Binary
    'blob': 'File',
    'bytea': 'File',
    'binary': 'File',
    
    // UUID
    'uuid': 'String'
  };

  static nosqlToFrontendType: Record<string, string> = {
    'string': 'String',
    'number': 'Number',
    'boolean': 'Boolean',
    'Date': 'Date',
    'ObjectId': 'Reference',
    'Binary': 'File',
    'null': 'String',
    'undefined': 'String'
  };

  static mapSQLType(sqlType: string, columnName: string = ''): string {
    const normalized = sqlType.toLowerCase();
    
    // Check for file-related names
    if (columnName.toLowerCase().includes('image') || 
        columnName.toLowerCase().includes('photo') ||
        columnName.toLowerCase().includes('file') ||
        columnName.toLowerCase().includes('avatar') ||
        columnName.toLowerCase().includes('picture')) {
      return 'File';
    }

    return this.sqlToFrontendType[normalized] || 'String';
  }

  static mapNoSQLType(nosqlType: any): string {
    if (typeof nosqlType === 'string') {
      return this.nosqlToFrontendType[nosqlType] || 'String';
    }
    
    if (typeof nosqlType === 'object') {
      if (nosqlType.type === 'array') {
        return 'String'; // Arrays will be marked as isArray=true
      }
      return 'String'; // Objects become JSON strings
    }

    return 'String';
  }
}

// ============================================================================
// METADATA BUILDER
// ============================================================================

export class MetadataBuilder {
  static buildMetadata(schema: any, dbType: string) {
    const hasAuth = this.detectAuthentication(schema);
    const hasFileStorage = this.detectFileStorage(schema);

    return {
      runtime: "nodejs",
      authentication: hasAuth,
      authenticationMethods: {
        emailPassword: hasAuth,
        googleAuth: false
      },
      fileStorage: hasFileStorage,
      databaseType: dbType,
      storageType: hasFileStorage ? "AWS S3" : null,
      rateLimiterEnabled: false,
      corsEnabled: false,
      websocketEnabled: false
    };
  }

  static detectAuthentication(schema: any): boolean {
    const authKeywords = ['user', 'auth', 'account', 'login', 'password', 'email'];
    
    if (schema.tables) {
      // SQL
      return schema.tables.some((table: any) => 
        authKeywords.some(keyword => table.name.toLowerCase().includes(keyword)) &&
        table.columns.some((col: any) => 
          col.name.toLowerCase().includes('password') || 
          col.name.toLowerCase().includes('email')
        )
      );
    } else if (schema.databases) {
      // NoSQL - MongoDB
      return schema.databases.some((db: any) =>
        db.collections && db.collections.some((coll: any) =>
          authKeywords.some(keyword => coll.name.toLowerCase().includes(keyword)) &&
          coll.schema && (
            coll.schema.password !== undefined ||
            coll.schema.email !== undefined
          )
        )
      );
    } else if (schema.tables && schema.databaseType === 'DynamoDB') {
      // DynamoDB
      return schema.tables.some((table: any) =>
        authKeywords.some(keyword => table.name.toLowerCase().includes(keyword))
      );
    }

    return false;
  }

  static detectFileStorage(schema: any): boolean {
    const fileKeywords = ['file', 'image', 'photo', 'avatar', 'picture', 'media', 'upload', 'attachment'];
    
    if (schema.tables) {
      // SQL
      return schema.tables.some((table: any) =>
        table.columns.some((col: any) =>
          fileKeywords.some(keyword => col.name.toLowerCase().includes(keyword))
        )
      );
    } else if (schema.databases) {
      // NoSQL - MongoDB
      return schema.databases.some((db: any) =>
        db.collections && db.collections.some((coll: any) =>
          coll.schema && Object.keys(coll.schema).some(key =>
            fileKeywords.some(keyword => key.toLowerCase().includes(keyword))
          )
        )
      );
    } else if (schema.tables && schema.databaseType === 'DynamoDB') {
      // DynamoDB
      return schema.tables.some((table: any) =>
        table.schema && Object.keys(table.schema).some(key =>
          fileKeywords.some(keyword => key.toLowerCase().includes(keyword))
        )
      );
    }

    return false;
  }
}

// ============================================================================
// MODEL BUILDERS
// ============================================================================

export class SQLModelBuilder {
  static buildModels(schema: any) {
    const models: any[] = [];

    for (const table of schema.tables || []) {
      const model = {
        name: this.formatName(table.name),
        properties: this.buildProperties(table),
        options: {
          timestamps: this.hasTimestamps(table)
        }
      };

      models.push(model);
    }

    return models;
  }

  static buildProperties(table: any) {
    const properties: any[] = [];

    for (const column of table.columns || []) {
      // Skip auto-generated fields
      if (column.name === 'id' && column.isPrimaryKey) continue;
      if (column.name === 'created_at' || column.name === 'createdAt') continue;
      if (column.name === 'updated_at' || column.name === 'updatedAt') continue;

      const property: any = {
        name: this.toCamelCase(column.name),
        type: TypeMapper.mapSQLType(column.dataType, column.name)
      };

      // Check if it's a foreign key (reference)
      const foreignKey = table.foreignKeys?.find((fk: any) => fk.column === column.name);
      if (foreignKey) {
        property.type = 'Reference';
        property.reference = this.formatName(foreignKey.referencesTable);
      }

      // Add required only if true
      if (!column.nullable && !column.defaultValue) {
        property.required = true;
      }

      // Add unique only if true
      if (column.unique || (column.isPrimaryKey && column.name !== 'id')) {
        property.unique = true;
      }

      // Add isArray only if true
      // (SQL columns are rarely arrays, but we keep this for consistency)

      // Add constraints
      if (column.maxLength) {
        property.maxLength = column.maxLength;
      }

      if (column.minLength) {
        property.minLength = column.minLength;
      }

      if (column.defaultValue !== null && column.defaultValue !== undefined) {
        property.default = this.parseDefaultValue(column.defaultValue, column.dataType);
      }

      // Add min/max for numbers
      if (property.type === 'Number') {
        if (column.min !== undefined) property.min = column.min;
        if (column.max !== undefined) property.max = column.max;
      }

      properties.push(property);
    }

    return properties;
  }

  static hasTimestamps(table: any): boolean {
    const timestampFields = ['created_at', 'updated_at', 'createdAt', 'updatedAt'];
    return table.columns.some((col: any) => 
      timestampFields.includes(col.name.toLowerCase())
    );
  }

  static formatName(name: string): string {
    // Convert snake_case or kebab-case to PascalCase
    return name
      .split(/[_-]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('');
  }

  static toCamelCase(name: string): string {
    // Convert snake_case to camelCase
    const pascal = this.formatName(name);
    return pascal.charAt(0).toLowerCase() + pascal.slice(1);
  }

  static parseDefaultValue(defaultValue: any, dataType: string): any {
    const str = String(defaultValue).replace(/'/g, '');
    
    if (str === 'true') return true;
    if (str === 'false') return false;
    if (!isNaN(str as any) && str !== '') return Number(str);
    
    return str;
  }
}

export class NoSQLModelBuilder {
  static buildModels(schema: any) {
    const models: any[] = [];

    if (schema.databases) {
      // MongoDB
      for (const db of schema.databases) {
        if (db.collections) {
          for (const collection of db.collections) {
            const model = this.buildModelFromCollection(collection);
            if (model) models.push(model);
          }
        }
      }
    } else if (schema.tables) {
      // DynamoDB
      for (const table of schema.tables) {
        const model = this.buildModelFromDynamoTable(table);
        if (model) models.push(model);
      }
    }

    return models;
  }

  static buildModelFromCollection(collection: any) {
    if (collection.error) return null;

    const model = {
      name: this.formatName(collection.name),
      properties: this.buildPropertiesFromSchema(collection.schema),
      options: {
        timestamps: true // MongoDB typically has timestamps
      }
    };

    return model;
  }

  static buildModelFromDynamoTable(table: any) {
    if (table.error) return null;

    const model = {
      name: this.formatName(table.name),
      properties: this.buildPropertiesFromSchema(table.schema),
      options: {
        timestamps: true
      }
    };

    return model;
  }

  static buildPropertiesFromSchema(schema: any, path: string = '') {
    const properties: any[] = [];

    for (const [key, value] of Object.entries(schema || {})) {
      // Skip MongoDB internal fields
      if (key === '_id' || key === '__v') continue;

      const property: any = {
        name: key,
        type: 'String' // Default type
      };

      if (typeof value === 'string') {
        property.type = TypeMapper.mapNoSQLType(value);
        
        // Detect references
        if (key.endsWith('Id') || key.includes('Ref')) {
          property.type = 'Reference';
          const refName = key.replace(/Id$/, '').replace(/Ref$/, '');
          property.reference = this.formatName(refName);
        }
      } else if (typeof value === 'object' && (value as any).type === 'array') {
        property.isArray = true;
        const itemType = TypeMapper.mapNoSQLType((value as any).items);
        property.type = itemType;
        
        // Arrays of references
        if (typeof (value as any).items === 'string' && (value as any).items === 'ObjectId') {
          property.type = 'Reference';
          const refName = key.replace(/s$/, ''); // Remove plural
          property.reference = this.formatName(refName);
        }
      } else if (typeof value === 'object') {
        // Nested object - convert to String (JSON)
        property.type = 'String';
      }

      // Add constraints based on field name (only if true)
      if (key.toLowerCase().includes('email')) {
        property.required = true;
        property.unique = true;
      }

      if (key.toLowerCase().includes('password')) {
        property.required = true;
      }

      if (key.toLowerCase().includes('username')) {
        property.required = true;
        property.unique = true;
      }

      properties.push(property);
    }

    return properties;
  }

  static formatName(name: string): string {
    return name
      .split(/[_-]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('');
  }
}

// ============================================================================
// MAIN ADAPTER
// ============================================================================

export class SchemaAdapter {
  /**
   * Adapt schema to frontend format
   * Returns an array of models matching the TemplateModels.ts format
   */
  static adapt(rawSchema: any, dbType: string) {
    console.log(`\nAdapting ${dbType} schema to frontend format...`);

    const isSQL = ['PostgreSQL', 'MySQL', 'SQLite'].includes(dbType);
    
    // Build models
    let models = isSQL 
      ? SQLModelBuilder.buildModels(rawSchema)
      : NoSQLModelBuilder.buildModels(rawSchema);

    // Filter out models with no properties
    const initialCount = models.length;
    models = models.filter(model => model.properties.length > 0);
    
    if (models.length < initialCount) {
      console.log(`ℹ Filtered out ${initialCount - models.length} empty models`);
    }

    console.log(`✓ Adapted ${models.length} models\n`);

    // Return just the models array to match TemplateModels.ts format
    return models;
  }

  /**
   * Pretty print the adapted schema
   */
  static prettyPrint(models: any[]) {
    console.log('\n' + '='.repeat(80));
    console.log('ADAPTED SCHEMA SUMMARY');
    console.log('='.repeat(80) + '\n');

    // Print models summary
    console.log('MODELS:');
    console.log(`  Total: ${models.length}`);
    console.log('');

    // Print each model
    for (const model of models) {
      console.log(`  ${model.name}`);
      console.log(`  ${'─'.repeat(model.name.length)}`);
      console.log(`  Properties: ${model.properties.length}`);
      
      for (const prop of model.properties) {
        let line = `    • ${prop.name}: ${prop.type}`;
        if (prop.isArray) line += '[]';
        if (prop.required) line += ' (required)';
        if (prop.unique) line += ' (unique)';
        if (prop.reference) line += ` → ${prop.reference}`;
        console.log(line);
      }
      console.log('');
    }

    console.log('='.repeat(80) + '\n');
  }
}
