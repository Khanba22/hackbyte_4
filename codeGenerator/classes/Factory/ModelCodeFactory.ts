import { sanitizePrismaModelName } from "../../utils/sanitizeNames";
import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import { Model } from "../../interfaces/Model";
import { Property } from "../../interfaces/Property";

export interface PrismaConfig {
  database: "postgresql" | "mysql" | "sqlite" | "mongodb";
  databaseUrl?: string;
  shadowDatabaseUrl?: string;
  directUrl?: string;
}

interface RelationInfo {
  fromModel: string;
  fromField: string;
  toModel: string;
  isArray: boolean;
  required: boolean;
  relationName: string;
}

interface ProcessedModel extends Model {
  sanitizedName: string;
  processedProperties: ProcessedProperty[];
}

interface ProcessedProperty extends Property {
  isPrimaryKey?: boolean;
  isRelationField?: boolean;
  isForeignKey?: boolean;
  relationName?: string;
  relatedModel?: string;
}

class PrismaSchemaGenerator {
  private config: PrismaConfig;
  private models: ProcessedModel[];
  private relations: RelationInfo[] = [];
  private enums: Set<string> = new Set();

  constructor(models: Model[], config: PrismaConfig) {
    this.config = config;
    this.models = this.preprocessModels(models);
    this.processRelations();
  }

  /**
   * Intermediate function to sanitize and preprocess all data
   */
  private preprocessModels(models: Model[]): ProcessedModel[] {
    const processedModels: ProcessedModel[] = [];

    for (const model of models) {
      const sanitizedName = sanitizePrismaModelName(model.name);
      const processedModel: ProcessedModel = {
        ...model,
        sanitizedName,
        processedProperties: []
      };

      // Process each property
      for (const property of model.properties) {
        const processedProperty: ProcessedProperty = {
          ...property,
          isPrimaryKey: property.name === 'id',
          isRelationField: !!property.reference,
          isForeignKey: false
        };

        // Skip id field as we'll generate it automatically
        if (property.name !== 'id') {
          processedModel.processedProperties.push(processedProperty);
        }
      }

      processedModels.push(processedModel);
    }

    return processedModels;
  }

  /**
   * Process all relations and create a clean relation map
   */
  private processRelations(): void {
    const relationCounter = new Map<string, number>();

    // First pass: collect all relations
    for (const model of this.models) {
      for (const property of model.processedProperties) {
        if (property.reference) {
          const relationKey = `${model.sanitizedName}_${property.reference}`;
          const currentCount = relationCounter.get(relationKey) || 0;
          relationCounter.set(relationKey, currentCount + 1);
          
          const relationName = currentCount > 0 
            ? `${model.sanitizedName}_${property.name}_${property.reference}_${currentCount}`
            : `${model.sanitizedName}_${property.name}_${property.reference}`;

          const relation: RelationInfo = {
            fromModel: model.sanitizedName,
            fromField: property.name,
            toModel: sanitizePrismaModelName(property.reference),
            isArray: !!property.isArray,
            required: !!property.required,
            relationName
          };

          this.relations.push(relation);
          property.relationName = relationName;
          property.relatedModel = relation.toModel;
        }
      }
    }

    // Second pass: add foreign keys for non-array relations
    for (const relation of this.relations) {
      if (!relation.isArray) {
        const model = this.models.find(m => m.sanitizedName === relation.fromModel);
        if (model) {
          const foreignKeyName = `${relation.fromField}Id`;
          
          // Check if foreign key already exists
          const existingFk = model.processedProperties.find(p => p.name === foreignKeyName);
          if (!existingFk) {
            const foreignKeyProperty: ProcessedProperty = {
              name: foreignKeyName,
              type: 'String',
              required: relation.required,
              isForeignKey: true,
              relationName: relation.relationName,
              relatedModel: relation.toModel
            };
            model.processedProperties.push(foreignKeyProperty);
          }
        }
      }
    }

    // Third pass: add back relations
    this.addBackRelations();
  }

  /**
   * Add back relations to complete the relationship
   */
  private addBackRelations(): void {
    for (const relation of this.relations) {
      const targetModel = this.models.find(m => m.sanitizedName === relation.toModel);
      if (!targetModel) continue;

      // Generate back relation field name
      const backFieldName = this.generateBackRelationName(relation.fromModel, relation.fromField);
      
      // Check if back relation already exists
      const existingBackRelation = targetModel.processedProperties.find(
        p => p.relationName === relation.relationName && p.isRelationField
      );

      if (!existingBackRelation) {
        const backRelationProperty: ProcessedProperty = {
          name: backFieldName,
          type: relation.fromModel,
          isArray: relation.isArray ? false : true, // Flip the array relationship
          required: false, // Back relations are usually optional
          reference: relation.fromModel,
          isRelationField: true,
          relationName: relation.relationName,
          relatedModel: relation.fromModel
        };
        targetModel.processedProperties.push(backRelationProperty);
      }
    }
  }

  /**
   * Generate a unique back relation name
   */
  private generateBackRelationName(fromModel: string, fromField: string): string {
    const baseName = `${fromModel.toLowerCase()}${fromField.charAt(0).toUpperCase()}${fromField.slice(1)}`;
    return baseName;
  }

  /**
   * Generate the ID field based on database type
   */
  private generateIdField(): string {
    if (this.config.database === "mongodb") {
      return '  id String @id @default(cuid()) @map("_id")';
    } else {
      return "  id String @id @default(cuid())";
    }
  }

  /**
   * Map types to database-specific types
   */
  private mapTypeToDatabase(type: string): string {
    const typeMapping: Record<string, Record<string, string>> = {
      postgresql: {
        String: "String",
        Number: "Int",
        Float: "Float",
        Boolean: "Boolean",
        Date: "DateTime",
        ObjectId: "String",
        File: "String"
      },
      mysql: {
        String: "String",
        Number: "Int",
        Float: "Float",
        Boolean: "Boolean",
        Date: "DateTime",
        ObjectId: "String",
        File: "String"
      },
      sqlite: {
        String: "String",
        Number: "Int",
        Float: "Float",
        Boolean: "Boolean",
        Date: "DateTime",
        ObjectId: "String",
        File: "String"
      },
      mongodb: {
        String: "String",
        Number: "Int",
        Float: "Float",
        Boolean: "Boolean",
        Date: "DateTime",
        ObjectId: "String",
        File: "String"
      }
    };

    return typeMapping[this.config.database]?.[type] || "String";
  }

  /**
   * Generate field attributes
   */
  private generateFieldAttributes(property: ProcessedProperty): string {
    const attributes: string[] = [];

    // Handle unique constraint
    if (property.unique) {
      attributes.push("@unique");
    }

    // Handle default values and timestamps
    if (property.name === "createdAt" && property.type === "Date") {
      // For createdAt, always use @default(now()) regardless of input default
      attributes.push("@default(now())");
    } else if (property.name === "updatedAt" && property.type === "Date") {
      // For updatedAt, always use @updatedAt regardless of input default
      attributes.push("@updatedAt");
    } else if (property.default !== undefined && property.default !== "") {
      // Handle other default values
      if (typeof property.default === "string") {
        if (property.default === "now()" || property.default === "Date.now()") {
          attributes.push("@default(now())");
        } else {
          attributes.push(`@default("${property.default}")`);
        }
      } else if (typeof property.default === "boolean") {
        attributes.push(`@default(${property.default})`);
      } else if (typeof property.default === "number") {
        attributes.push(`@default(${property.default})`);
      }
    }

    return attributes.length > 0 ? " " + attributes.join(" ") : "";
  }

  /**
   * Generate a single field
   */
  private generateField(property: ProcessedProperty): string {
    let fieldType: string;
    const fieldName = property.name;

    // Handle relation fields
    if (property.isRelationField && property.reference) {
      fieldType = property.relatedModel || sanitizePrismaModelName(property.reference);
      
      if (property.isArray) {
        fieldType += "[]";
      }
      
      const optional = property.required ? "" : "?";
      
      // For non-array relations, we need to specify the foreign key
      if (!property.isArray) {
        const foreignKeyName = `${fieldName}Id`;
        return `  ${fieldName} ${fieldType}${optional} @relation(fields: [${foreignKeyName}], references: [id], name: "${property.relationName}")`;
      } else {
        return `  ${fieldName} ${fieldType} @relation(name: "${property.relationName}")`;
      }
    }

    // Handle foreign key fields
    if (property.isForeignKey) {
      fieldType = "String";
      const optional = property.required ? "" : "?";
      const attributes = this.generateFieldAttributes(property);
      return `  ${fieldName} ${fieldType}${optional}${attributes}`;
    }

    // Handle regular fields
    fieldType = this.mapTypeToDatabase(property.type);

    // Handle arrays
    if (property.isArray) {
      fieldType += "[]";
    }

    // Handle optional fields
    const optional = property.required ? "" : "?";
    const attributes = this.generateFieldAttributes(property);

    return `  ${fieldName} ${fieldType}${optional}${attributes}`;
  }

  /**
   * Generate a complete model
   */
  private generateModel(model: ProcessedModel): string {
    let modelString = `model ${model.sanitizedName} {\n`;

    // Add ID field
    modelString += this.generateIdField() + "\n";

    // Add regular fields
    for (const property of model.processedProperties) {
      modelString += this.generateField(property) + "\n";
    }

    // Add timestamps if enabled (only if not already present)
    if (model.options?.timestamps) {
      const hasCreatedAt = model.processedProperties.some(p => p.name === "createdAt");
      const hasUpdatedAt = model.processedProperties.some(p => p.name === "updatedAt");
      
      if (!hasCreatedAt) {
        modelString += "  createdAt DateTime @default(now())\n";
      }
      if (!hasUpdatedAt) {
        modelString += "  updatedAt DateTime @updatedAt\n";
      }
    }

    modelString += "}\n";
    return modelString;
  }

  /**
   * Generate the schema header
   */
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

    header += "\n}\n\n";
    return header;
  }

  /**
   * Generate the complete schema
   */
  public generateSchema(): string {
    let schema = this.generateHeader();

    // Generate models
    for (let i = 0; i < this.models.length; i++) {
      schema += this.generateModel(this.models[i]);
      if (i < this.models.length - 1) {
        schema += "\n";
      }
    }

    return schema;
  }
}

// Export functions
export function generatePrismaSchema(models: Model[], config: PrismaConfig): string {
  const generator = new PrismaSchemaGenerator(models, config);
  return generator.generateSchema();
}

export function prismaStringReturn(
  exampleModels: Model[],
  database: "postgresql" | "mysql" | "sqlite" | "mongodb"
): string {
  const config: PrismaConfig = {
    database: database || "postgresql",
    databaseUrl: 'env("DATABASE_URL")',
  };

  return generatePrismaSchema(exampleModels, config);
}

class ModelCodeFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const validTypes = ["postgresql", "mysql", "sqlite", "mongodb"];
    const dbType = this.metaData && validTypes.includes(this.metaData.databaseType)
      ? this.metaData.databaseType
      : "postgresql";
    
    if (this.metaData && validTypes.includes(dbType)) {
      const prismaSchema = prismaStringReturn(this.models, dbType);
      return [
        {
          code: prismaSchema,
          fileName: "schema.prisma",
        },
      ];
    }
    return [];
  }
}

export default ModelCodeFactory;