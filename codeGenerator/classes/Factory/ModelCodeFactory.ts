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
  isSelfReferential: boolean;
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
  needsReferentialActions?: boolean;
}

class PrismaSchemaGenerator {
  private config: PrismaConfig;
  private models: ProcessedModel[];
  private relations: RelationInfo[] = [];
  private enums: Set<string> = new Set();
  private cyclicRelations: Set<string> = new Set();

  constructor(models: Model[], config: PrismaConfig) {
    this.config = config;
    this.models = this.preprocessModels(models);
    this.processRelations();
    this.detectCyclicRelations();
    // Handle MongoDB many-to-many limitations
    if (this.config.database === "mongodb") {
      this.handleMongoManyToMany();
    }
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
          const toModel = sanitizePrismaModelName(property.reference);
          const relationKey = `${model.sanitizedName}_${toModel}_${property.name}`;
          const currentCount = relationCounter.get(relationKey) || 0;
          relationCounter.set(relationKey, currentCount + 1);
          
          const relationName = `${model.sanitizedName}_${property.name}_${toModel}${currentCount > 0 ? '_' + currentCount : ''}`;

          const relation: RelationInfo = {
            fromModel: model.sanitizedName,
            fromField: property.name,
            toModel: toModel,
            isArray: !!property.isArray,
            required: !!property.required,
            relationName,
            isSelfReferential: model.sanitizedName === toModel
          };

          this.relations.push(relation);
          property.relationName = relationName;
          property.relatedModel = relation.toModel;

          // Add foreign key for one-to-many and many-to-one relations
          if (!property.isArray) {
            const foreignKeyName = `${property.name}Id`;
            const existingFk = model.processedProperties.find(p => p.name === foreignKeyName);
            if (!existingFk) {
              const foreignKeyProperty: ProcessedProperty = {
                name: foreignKeyName,
                type: 'String',
                required: property.required,
                isForeignKey: true,
                relationName: relationName,
                relatedModel: relation.toModel
              };
              model.processedProperties.push(foreignKeyProperty);
            }
          }
        }
      }
    }

    // Second pass: add back relations
    this.addBackRelations();
  }

  /**
   * Add back relations to complete the relationship
   */
  private addBackRelations(): void {
    for (const relation of this.relations) {
      const targetModel = this.models.find(m => m.sanitizedName === relation.toModel);
      if (!targetModel) continue;

      // Handle self-referential relations
      if (relation.isSelfReferential) {
        this.handleSelfReferentialRelation(relation);
        continue;
      }

      // Generate back relation field name
      const backFieldName = this.generateBackRelationName(relation.fromModel, relation.fromField);
      
      // Check if back relation already exists
      const existingBackRelation = targetModel.processedProperties.find(
        p => p.relationName === relation.relationName && p.isRelationField
      );

      if (!existingBackRelation) {
        // Determine if back relation should be array based on the original relation
        const isBackRelationArray = !relation.isArray; // If original is not array, back relation is array (one-to-many)
        
        const backRelationProperty: ProcessedProperty = {
          name: backFieldName,
          type: relation.fromModel,
          isArray: isBackRelationArray,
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
   * Handle self-referential relations (like parent-child relationships)
   */
  private handleSelfReferentialRelation(relation: RelationInfo): void {
    const model = this.models.find(m => m.sanitizedName === relation.fromModel);
    if (!model) return;

    // Create the back relation field for self-referential relations
    const backFieldName = this.generateSelfReferentialBackName(relation.fromField);

    // Check if back relation already exists
    const existingBackRelation = model.processedProperties.find(
      p => p.relationName === relation.relationName && p.isRelationField && p.name === backFieldName
    );

    if (!existingBackRelation) {
      const backRelationProperty: ProcessedProperty = {
        name: backFieldName,
        type: relation.fromModel,
        isArray: true, // Self-referential back relations are usually arrays
        required: false,
        reference: relation.fromModel,
        isRelationField: true,
        relationName: relation.relationName,
        relatedModel: relation.fromModel
      };
      model.processedProperties.push(backRelationProperty);
    }
  }

  /**
   * Generate back relation name for self-referential relations
   */
  private generateSelfReferentialBackName(fromField: string): string {
    const backNameMap: Record<string, string> = {
      'parentCommentId': 'childComments',
      'replyToMessageId': 'replies',
      'parentId': 'children',
      'creatorId': 'createdItems',
      'managerId': 'directReports',
      'supervisorId': 'subordinates'
    };

    return backNameMap[fromField] || `related${fromField.charAt(0).toUpperCase()}${fromField.slice(1)}s`;
  }

  /**
   * Generate a unique back relation name with collision prevention
   */
  private generateBackRelationName(fromModel: string, fromField: string): string {
    // Use a more intuitive naming convention
    const baseName = `${fromModel.toLowerCase()}s`;
    
    // Check for name collisions and append counter if needed
    const targetModel = this.models.find(m => 
      this.relations.some(r => r.toModel === m.sanitizedName)
    );
    
    if (targetModel) {
      const existingNames = targetModel.processedProperties.map(p => p.name);
      let finalName = baseName;
      let counter = 1;
      
      while (existingNames.includes(finalName)) {
        finalName = `${baseName}_${counter}`;
        counter++;
      }
      
      return finalName;
    }
    
    return baseName;
  }

  /**
   * Handle MongoDB many-to-many relations by creating junction models
   */
  private handleMongoManyToMany(): void {
    const manyToManyRelations = this.relations.filter(r => r.isArray);
    
    for (const relation of manyToManyRelations) {
      // Check if a corresponding back relation exists and is also array
      const backRelation = this.relations.find(r => 
        r.fromModel === relation.toModel && 
        r.toModel === relation.fromModel && 
        r.isArray
      );
      
      if (backRelation) {
        // This is a true many-to-many, create junction model
        const junctionModelName = `${relation.fromModel}_${relation.toModel}`;
        
        // Check if junction model already exists
        const existingJunction = this.models.find(m => m.sanitizedName === junctionModelName);
        
        if (!existingJunction) {
          const junctionModel: ProcessedModel = {
            name: junctionModelName,
            sanitizedName: junctionModelName,
            properties: [],
            processedProperties: [
              {
                name: `${relation.fromModel.toLowerCase()}Id`,
                type: 'String',
                required: true,
                isForeignKey: true
              },
              {
                name: `${relation.toModel.toLowerCase()}Id`,
                type: 'String',
                required: true,
                isForeignKey: true
              }
            ],
            options: {
              timestamps: false
            }
          };
          
          this.models.push(junctionModel);
        }
      }
    }
  }

  /**
   * Detect cyclic relations that need NoAction referential actions
   */
  private detectCyclicRelations(): void {
    // Build adjacency graph
    const graph = new Map<string, Set<string>>();
    
    for (const model of this.models) {
      if (!graph.has(model.sanitizedName)) {
        graph.set(model.sanitizedName, new Set());
      }
    }
    
    // Add edges for non-array relations (foreign key relations)
    for (const relation of this.relations) {
      if (!relation.isArray) {
        const fromSet = graph.get(relation.fromModel);
        if (fromSet) {
          fromSet.add(relation.toModel);
        }
      }
    }
    
    // Detect cycles using DFS
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    const cyclicNodes = new Set<string>();
    
    const hasCycle = (node: string): boolean => {
      if (recursionStack.has(node)) {
        cyclicNodes.add(node);
        return true;
      }
      
      if (visited.has(node)) {
        return false;
      }
      
      visited.add(node);
      recursionStack.add(node);
      
      const neighbors = graph.get(node) || new Set();
      for (const neighbor of neighbors) {
        if (hasCycle(neighbor)) {
          cyclicNodes.add(node);
          return true;
        }
      }
      
      recursionStack.delete(node);
      return false;
    };
    
    // Check all nodes for cycles
    for (const modelName of graph.keys()) {
      if (!visited.has(modelName)) {
        hasCycle(modelName);
      }
    }
    
    // Mark relations involving cyclic nodes as needing referential actions
    for (const model of this.models) {
      if (cyclicNodes.has(model.sanitizedName)) {
        for (const property of model.processedProperties) {
          if (property.isRelationField) {
            property.needsReferentialActions = true;
            this.cyclicRelations.add(property.relationName || '');
          }
        }
      }
    }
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
        Reference: "String",
        File: "String"
      },
      mysql: {
        String: "String", 
        Number: "Int",
        Float: "Float",
        Boolean: "Boolean",
        Date: "DateTime",
        Reference: "String",
        File: "String"
      },
      sqlite: {
        String: "String",
        Number: "Int", 
        Float: "Float",
        Boolean: "Boolean",
        Date: "DateTime",
        Reference: "String",
        File: "String"
      },
      mongodb: {
        String: "String",
        Number: "Int",
        Float: "Float", 
        Boolean: "Boolean",
        Date: "DateTime",
        Reference: "String",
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
      attributes.push("@default(now())");
    } else if (property.name === "updatedAt" && property.type === "Date") {
      attributes.push("@updatedAt");
    } else if (property.default !== undefined && property.default !== "") {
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
      
      const optional = (property.required || property.isArray) ? "" : "?";
      
      // For MongoDB, simpler relation syntax
      if (this.config.database === "mongodb") {
        // For explicit junctions, always include fields and references if foreign key exists and not an array
        if (!property.isArray) {
          const foreignKeyName = `${fieldName}Id`;
          const currentModel = this.models.find(m => 
            m.processedProperties.some(p => p === property)
          );
          const hasForeignKey = currentModel?.processedProperties.some(p => p.name === foreignKeyName);
          if (hasForeignKey) {
            return `  ${fieldName} ${fieldType}${optional} @relation(name: "${property.relationName}", fields: [${foreignKeyName}], references: [id])`;
          }
        }
        // For arrays or if no foreign key, just use name
        return `  ${fieldName} ${fieldType}${optional} @relation(name: "${property.relationName}")`;
      }
      
      // For SQL databases
      if (property.isArray) {
        // One-to-many or many-to-many: only use name
        return `  ${fieldName} ${fieldType}${optional} @relation(name: "${property.relationName}")`;
      } else {
        // One-to-one or many-to-one: use fields and references
        const foreignKeyName = `${fieldName}Id`;
        const referentialActions = property.isRelationField && property.reference && property.relatedModel === property.reference && property.relationName && property.needsReferentialActions
          ? ", onDelete: NoAction, onUpdate: NoAction"
          : "";
        return `  ${fieldName} ${fieldType}${optional} @relation(name: "${property.relationName}", fields: [${foreignKeyName}], references: [id]${referentialActions})`;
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
   * Generate a complete model - with proper field ordering
   */
  private generateModel(model: ProcessedModel): string {
    let modelString = `model ${model.sanitizedName} {\n`;

    // Add ID field
    modelString += this.generateIdField() + "\n";

    // Separate fields into categories for better ordering
    const regularFields: ProcessedProperty[] = [];
    const foreignKeyFields: ProcessedProperty[] = [];
    const relationFields: ProcessedProperty[] = [];

    for (const property of model.processedProperties) {
      if (property.isForeignKey) {
        foreignKeyFields.push(property);
      } else if (property.isRelationField) {
        relationFields.push(property);
      } else {
        regularFields.push(property);
      }
    }

    // Add regular fields first
    for (const property of regularFields) {
      modelString += this.generateField(property) + "\n";
    }

    // Add foreign key fields
    for (const property of foreignKeyFields) {
      modelString += this.generateField(property) + "\n";
    }

    // Add relation fields
    for (const property of relationFields) {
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