import { sanitizePrismaModelName } from "../../utils/sanitizeName";

export interface MongoDBModel {
    name: string;
    properties: Property[];
    options?: {
      timestamps?: boolean;
      collection?: string;
      versionKey?: boolean;
    };
  }
  
  export interface Property {
    name: string;
    type: string;
    required?: boolean;
    isArray?: boolean;
    reference?: string;
    unique?: boolean;
    enum?: unknown[];
    schema?: Property[];
    default?: unknown;
    index?: boolean;
    min?: number;
    max?: number;
    match?: string;
    minLength?: number;
    maxLength?: number;
  }
  
  export interface PrismaConfig {
    database: 'postgresql' | 'mysql' | 'sqlite' | 'sqlserver' | 'mongodb' | 'cockroachdb';
    databaseUrl?: string;
    shadowDatabaseUrl?: string;
    directUrl?: string;
  }
  
  class PrismaSchemaGenerator {
    private config: PrismaConfig;
    private models: MongoDBModel[];
    private enums: Set<string> = new Set();
  
    constructor(models: MongoDBModel[], config: PrismaConfig) {
      this.models = models;
      this.config = config;
    }
  
    private mapTypeToDatabase(type: string, database: string): string {
      const typeMapping: Record<string, Record<string, string>> = {
        postgresql: {
          'String': 'String',
          'Number': 'Int',
          'Float': 'Float',
          'Boolean': 'Boolean',
          'Date': 'DateTime',
          'ObjectId': 'String',
          'Buffer': 'Bytes',
          'Decimal': 'Decimal',
          'BigInt': 'BigInt',
          'Json': 'Json'
        },
        mysql: {
          'String': 'String',
          'Number': 'Int',
          'Float': 'Float',
          'Boolean': 'Boolean',
          'Date': 'DateTime',
          'ObjectId': 'String',
          'Buffer': 'Bytes',
          'Decimal': 'Decimal',
          'BigInt': 'BigInt',
          'Json': 'Json'
        },
        sqlite: {
          'String': 'String',
          'Number': 'Int',
          'Float': 'Float',
          'Boolean': 'Boolean',
          'Date': 'DateTime',
          'ObjectId': 'String',
          'Buffer': 'Bytes',
          'Decimal': 'Float',
          'BigInt': 'BigInt',
          'Json': 'String'
        },
        mongodb: {
          'String': 'String',
          'Number': 'Int',
          'Float': 'Float',
          'Boolean': 'Boolean',
          'Date': 'DateTime',
          'ObjectId': 'String',
          'Buffer': 'Bytes',
          'Decimal': 'Float',
          'BigInt': 'BigInt',
          'Json': 'Json'
        },
        sqlserver: {
          'String': 'String',
          'Number': 'Int',
          'Float': 'Float',
          'Boolean': 'Boolean',
          'Date': 'DateTime',
          'ObjectId': 'String',
          'Buffer': 'Bytes',
          'Decimal': 'Decimal',
          'BigInt': 'BigInt',
          'Json': 'String'
        },
        cockroachdb: {
          'String': 'String',
          'Number': 'Int',
          'Float': 'Float',
          'Boolean': 'Boolean',
          'Date': 'DateTime',
          'ObjectId': 'String',
          'Buffer': 'Bytes',
          'Decimal': 'Decimal',
          'BigInt': 'BigInt',
          'Json': 'Json'
        }
      };
  
      return typeMapping[database]?.[type] || 'String';
    }
  
    private generateIdField(): string {
      if (this.config.database === 'mongodb') {
        return '  id String @id @default(cuid()) @map("_id")';
      } else {
        return '  id String @id @default(cuid())';
      }
    }
  
    private generateFieldAttributes(property: Property): string {
      const attributes: string[] = [];
  
      // Handle required/optional
      if (!property.required && !property.default) {
        // Field is optional - no need to add anything for optionality
      }
  
      // Handle unique constraint
      if (property.unique) {
        attributes.push('@unique');
      }
  
      // Handle default values
      if (property.default !== undefined && property.default !== '') {
        if (typeof property.default === 'string') {
          if (property.default === 'now()' || property.default === 'autoincrement()') {
            attributes.push(`@default(${property.default})`);
          } else {
            attributes.push(`@default("${property.default}")`);
          }
        } else if (typeof property.default === 'boolean') {
          attributes.push(`@default(${property.default})`);
        } else if (typeof property.default === 'number') {
          attributes.push(`@default(${property.default})`);
        }
      }
  
      // Handle auto-generated timestamps
      if (property.name === 'createdAt' && property.type === 'Date') {
        attributes.push('@default(now())');
      }
      if (property.name === 'updatedAt' && property.type === 'Date') {
        attributes.push('@updatedAt');
      }
  
      // Handle index
      if (property.index) {
        // Index will be added at model level
      }
  
      // Handle MongoDB field mapping
      if (this.config.database === 'mongodb' && property.name !== 'id') {
        const mapName = property.name.replace(/([A-Z])/g, '_$1').toLowerCase();
        if (mapName !== property.name) {
          attributes.push(`@map("${mapName}")`);
        }
      }
  
      return attributes.length > 0 ? ' ' + attributes.join(' ') : '';
    }
  
    private generateEnums(properties: Property[]): void {
      properties.forEach(property => {
        if (property.enum && property.enum.length > 0) {
          // Create enum name from field name
          const enumName = property.name.charAt(0).toUpperCase() + property.name.slice(1) + 'Enum';
          this.enums.add(enumName);
        }
      });
    }
  
    private getEnumName(fieldName: string): string {
      return fieldName.charAt(0).toUpperCase() + fieldName.slice(1) + 'Enum';
    }
  
    private generateField(property: Property): string {
      let fieldType: string;
      const fieldName = property.name;
  
      // Handle references (relations)
      if (property.reference && property.reference !== '') {
        // This is a relation field
        const sanitizedReference = sanitizePrismaModelName(property.reference);
        const relationType = property.isArray ? `${sanitizedReference}[]` : sanitizedReference;
        const attributes = this.generateFieldAttributes(property);
        
        // For foreign key references
        if (property.type === 'ObjectId') {
          const foreignKeyField = `${fieldName}Id`;
          const foreignKeyType = this.mapTypeToDatabase('String', this.config.database);
          const foreignKeyOptional = !property.required ? '?' : '';
          
          return `  ${foreignKeyField} ${foreignKeyType}${foreignKeyOptional}${attributes}\n` +
                 `  ${fieldName} ${relationType}${property.required ? '' : '?'} @relation(fields: [${foreignKeyField}], references: [id])`;
        } else {
          return `  ${fieldName} ${relationType}${property.required ? '' : '?'}${attributes}`;
        }
      }
  
      // Handle enums
      if (property.enum && property.enum.length > 0) {
        fieldType = this.getEnumName(property.name);
      } else {
        fieldType = this.mapTypeToDatabase(property.type, this.config.database);
      }
  
      // Handle arrays
      if (property.isArray) {
        fieldType += '[]';
      }
  
      // Handle optional fields
      if (!property.required && property.default === undefined) {
        fieldType += '?';
      }
  
      const attributes = this.generateFieldAttributes(property);
      
      return `  ${fieldName} ${fieldType}${attributes}`;
    }
  
    private generateModelIndexes(model: MongoDBModel): string[] {
      const indexes: string[] = [];
      
      model.properties.forEach(property => {
        if (property.index && !property.unique) {
          indexes.push(`  @@index([${property.name}])`);
        }
      });
  
      return indexes;
    }
  
    private generateModel(model: MongoDBModel): string {
      this.generateEnums(model.properties);
  
      const sanitizedModelName = sanitizePrismaModelName(model.name);
      let modelString = `model ${sanitizedModelName} {\n`;
      
      // Add ID field
      modelString += this.generateIdField() + '\n';
      
      // Add regular fields
      model.properties.forEach(property => {
        if (property.name !== 'id') {
          modelString += this.generateField(property) + '\n';
        }
      });
  
      // Add timestamps if enabled
      if (model.options?.timestamps) {
        if (!model.properties.some(p => p.name === 'createdAt')) {
          modelString += `  createdAt DateTime @default(now())\n`;
        }
        if (!model.properties.some(p => p.name === 'updatedAt')) {
          modelString += `  updatedAt DateTime @updatedAt\n`;
        }
      }
  
      // Add indexes
      const indexes = this.generateModelIndexes(model);
      if (indexes.length > 0) {
        modelString += '\n' + indexes.join('\n') + '\n';
      }
  
      modelString += '}\n';
      
      return modelString;
    }
  
    private generateEnumDefinitions(): string {
      let enumString = '';
      
      this.models.forEach(model => {
        model.properties.forEach(property => {
          if (property.enum && property.enum.length > 0) {
            const enumName = this.getEnumName(property.name);
            enumString += `enum ${enumName} {\n`;
            
            property.enum.forEach(value => {
              if (typeof value === 'string') {
                // Convert to SCREAMING_SNAKE_CASE for enum values
                const enumValue = value.toString().toUpperCase().replace(/[^A-Z0-9]/g, '_');
                enumString += `  ${enumValue}\n`;
              }
            });
            
            enumString += '}\n\n';
          }
        });
      });
  
      return enumString;
    }
  
    private generateHeader(): string {
      const databaseUrl = this.config.databaseUrl || 'env("DATABASE_URL")';
      
      let header = `// This is your Prisma schema file,
  // learn more about it in the docs: https://pris.ly/d/prisma-schema
  
  generator client {
    provider = "prisma-client-js"
  }
  
  datasource db {
    provider = "${this.config.database}"
    url      = ${databaseUrl}`;
  
      if (this.config.shadowDatabaseUrl) {
        header += `\n  shadowDatabaseUrl = ${this.config.shadowDatabaseUrl}`;
      }
  
      if (this.config.directUrl) {
        header += `\n  directUrl = ${this.config.directUrl}`;
      }
  
      header += '\n}\n\n';
      
      return header;
    }
  
    public generateSchema(): string {
      let schema = this.generateHeader();
      
      // Generate enums first
      schema += this.generateEnumDefinitions();
      
      // Generate models
      this.models.forEach((model, index) => {
        schema += this.generateModel(model);
        if (index < this.models.length - 1) {
          schema += '\n';
        }
      });
  
      return schema;
    }
  }
  
  // Example usage function
  export function generatePrismaSchema(
    models: MongoDBModel[], 
    config: PrismaConfig
  ): string {
    const generator = new PrismaSchemaGenerator(models, config);
    const store = generator.generateSchema()
    return store;
  }
  
  // Example usage with your provided data
  export function prismaStringReturn(exampleModels : MongoDBModel[]) {
    // const exampleModels: MongoDBModel[] = [
    //   {
    //     "name": "User",
    //     "properties": [
    //       {
    //         "name": "name",
    //         "type": "String",
    //         "reference": "",
    //         "required": true,
    //         "unique": true,
    //         "minLength": 2,
    //         "maxLength": 8,
    //         "match": "asdfghj",
    //         "default": "4",
    //         "enum": [
    //           "ADMIN",
    //           "USER",
    //           "MODERATOR",
    //           "GUEST"
    //         ],
    //         "isArray": true,
    //         "min": 0
    //       },
    //       {
    //         "name": "number",
    //         "type": "Number",
    //         "reference": "",
    //         "required": true,
    //         "unique": true,
    //         "min": 0,
    //         "max": 45,
    //         "default": 0,
    //         "enum": [
    //           1,
    //           2,
    //           3,
    //           4
    //         ]
    //       },
    //       {
    //         "name": "birthDate",
    //         "type": "Date",
    //         "reference": "",
    //         "required": true,
    //         "isArray": false,
    //         "min": 0
    //       },
    //       {
    //         "name": "isActive",
    //         "type": "Boolean",
    //         "reference": "",
    //         "required": true,
    //         "default": true
    //       },
    //       {
    //         "name": "product",
    //         "type": "ObjectId",
    //         "reference": "Product",
    //         "required": true,
    //         "unique": false
    //       }
    //     ],
    //     "options": {
    //       "timestamps": true
    //     }
    //   },
    //   {
    //     "name": "Product",
    //     "properties": [
    //       {
    //         "name": "productName",
    //         "type": "String",
    //         "reference": "",
    //         "required": true
    //       },
    //       {
    //         "name": "price",
    //         "type": "Number",
    //         "required": false,
    //         "default": 0
    //       }
    //     ],
    //     "options": {
    //       "timestamps": true
    //     }
    //   }
    // ];
  
    const config: PrismaConfig = {
      database: 'postgresql',
      databaseUrl: 'env("DATABASE_URL")'
    };
  
    return generatePrismaSchema(exampleModels, config);
  }
  
  // Test the function
  console.log("Generated Prisma Schema:");
  // console.log("=".repeat(50));
  // console.log(exampleUsage(exampleModels));