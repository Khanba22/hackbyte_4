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
    private relationMap: Map<string, Map<string, { isArray: boolean; required: boolean }>> = new Map();
  
    constructor(models: MongoDBModel[], config: PrismaConfig) {
      this.models = models;
      this.config = config;
      this.buildRelationMap();
    }
  
    private buildRelationMap(): void {
      // Build a map of all relations for generating opposite relations
      this.models.forEach(model => {
        const modelName = sanitizePrismaModelName(model.name);
        if (!this.relationMap.has(modelName)) {
          this.relationMap.set(modelName, new Map());
        }
  
        model.properties.forEach(property => {
          if (property.reference && property.reference !== '') {
            const targetModel = sanitizePrismaModelName(property.reference);
            const isArray = property.isArray || false;
            const required = property.required || false;
  
            // Store the relation
            this.relationMap.get(modelName)!.set(targetModel, { isArray, required });
  
            // Initialize target model if not exists
            if (!this.relationMap.has(targetModel)) {
              this.relationMap.set(targetModel, new Map());
            }
          }
        });
      });
    }
  
    private getOppositeRelationName(modelName: string, targetModelName: string): string {
      // Generate a sensible name for the opposite relation
      // Convert model name to camelCase for the relation field
      return targetModelName.charAt(0).toLowerCase() + targetModelName.slice(1);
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
        const isArray = property.isArray || false;
        const relationType = isArray ? `${sanitizedReference}[]` : sanitizedReference;
        
        // For one-to-one relations (isArray = false), we need a foreign key with @unique
        if (!isArray && property.type === 'ObjectId') {
          const foreignKeyField = `${fieldName}Id`;
          const foreignKeyType = this.mapTypeToDatabase('String', this.config.database);
          const foreignKeyOptional = !property.required ? '?' : '';
          const uniqueAttribute = property.required ? ' @unique' : '';
          
          return `  ${foreignKeyField} ${foreignKeyType}${foreignKeyOptional}${uniqueAttribute}\n` +
                 `  ${fieldName} ${relationType}${property.required ? '' : '?'} @relation(fields: [${foreignKeyField}], references: [id])`;
        }
        
        // For one-to-many relations (isArray = true), no foreign key needed in this model
        // The foreign key will be added to the target model as an opposite relation
        if (isArray) {
          return `  ${fieldName} ${relationType} @relation("${this.getOppositeRelationName(sanitizedReference, sanitizePrismaModelName(property.reference))}")`;
        }
        
        // For other relation types
        return `  ${fieldName} ${relationType}${property.required ? '' : '?'}`;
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
  
      // Add opposite relations
      const oppositeRelations = this.generateOppositeRelations(sanitizedModelName);
      if (oppositeRelations.length > 0) {
        modelString += '\n' + oppositeRelations.join('\n') + '\n';
      }
  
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
  
    private generateOppositeRelations(modelName: string): string[] {
      const oppositeRelations: string[] = [];
      
      // Find all models that reference this model
      this.relationMap.forEach((relations, sourceModelName) => {
        if (sourceModelName === modelName) return; // Skip self-references
        
        relations.forEach((relation, targetModelName) => {
          if (targetModelName === modelName) {
            // This model is referenced by sourceModelName
            const relationName = this.getOppositeRelationName(modelName, sourceModelName);
            const isArray = relation.isArray;
            const relationType = isArray ? `${sourceModelName}[]` : sourceModelName;
            
            // For one-to-one relations, we need to add the foreign key and relation
            if (!isArray) {
              // Add the foreign key field
              oppositeRelations.push(`  ${relationName}Id String? @unique`);
              // Add the relation field
              oppositeRelations.push(`  ${relationName} ${relationType}? @relation(fields: [${relationName}Id], references: [id])`);
            } else {
              // For one-to-many relations, just add the relation field (no foreign key needed here)
              oppositeRelations.push(`  ${relationName} ${relationType} @relation("${this.getOppositeRelationName(sourceModelName, modelName)}")`);
            }
          }
        });
      });
      
      return oppositeRelations;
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
    //         "unique": false,
    //         "isArray": false
    //       },
    //       {
    //         "name": "orders",
    //         "type": "ObjectId",
    //         "reference": "Order",
    //         "required": false,
    //         "isArray": true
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
    //   },
    //   {
    //     "name": "Order",
    //     "properties": [
    //       {
    //         "name": "orderNumber",
    //         "type": "String",
    //         "reference": "",
    //         "required": true
    //       },
    //       {
    //         "name": "user",
    //         "type": "ObjectId",
    //         "reference": "User",
    //         "required": true,
    //         "isArray": false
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

  // Test function to demonstrate the new relation handling
  export function testRelationHandling(): string {
    const testModels: MongoDBModel[] = [
      {
        name: "User",
        properties: [
          {
            name: "name",
            type: "String",
            required: true
          },
          {
            name: "profile",
            type: "ObjectId",
            reference: "Profile",
            required: true,
            isArray: false
          },
          {
            name: "orders",
            type: "ObjectId",
            reference: "Order",
            required: false,
            isArray: true
          }
        ],
        options: {
          timestamps: true
        }
      },
      {
        name: "Profile",
        properties: [
          {
            name: "bio",
            type: "String",
            required: false
          }
        ],
        options: {
          timestamps: true
        }
      },
      {
        name: "Order",
        properties: [
          {
            name: "orderNumber",
            type: "String",
            required: true
          },
          {
            name: "user",
            type: "ObjectId",
            reference: "User",
            required: true,
            isArray: false
          }
        ],
        options: {
          timestamps: true
        }
      }
    ];

    const config: PrismaConfig = {
      database: 'postgresql',
      databaseUrl: 'env("DATABASE_URL")'
    };

    return generatePrismaSchema(testModels, config);
  }