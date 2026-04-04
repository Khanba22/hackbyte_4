import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, DatabaseType, ModelPropertyType } from "@/interfaces";
import { ETLModel, ETLJoinTable } from "@/interfaces/codeGeneratorInterfaces/ETLInterfaces";
import {
  toPrismaModelName,
  toCamelCase,
  toEnumCase,
  toEnumName,
} from "./normalise";

// Re-export normalization utilities for backward compatibility
export {
  toPrismaModelName,
  toCamelCase,
  toEnumCase,
  toEnumName,
};

// ============================================================================
// Configuration & Core Utilities (Unchanged)
// ============================================================================

export const getDatabaseConfig = (dbType: DatabaseType) => {
  const configs = {
    [DatabaseType.MONGODB]: {
      idType: "String", idAttribute: '@id @default(auto()) @map("_id") @db.ObjectId',
      foreignKeyAttribute: "@db.ObjectId", supportsEnums: false,
      needsJoinTables: false, cascadeActions: false,
    },
    [DatabaseType.MYSQL]: {
      idType: "Int", idAttribute: "@id @default(autoincrement())",
      foreignKeyAttribute: "", supportsEnums: true,
      needsJoinTables: true, cascadeActions: true,
    },
    [DatabaseType.POSTGRESQL]: {
      idType: "Int", idAttribute: "@id @default(autoincrement())",
      foreignKeyAttribute: "", supportsEnums: true,
      needsJoinTables: true, cascadeActions: true,
    },
    [DatabaseType.SQLITE]: {
      idType: "Int", idAttribute: "@id @default(autoincrement())",
      foreignKeyAttribute: "", supportsEnums: false,
      needsJoinTables: true, cascadeActions: true,
    },
  };
  return configs[dbType] || configs[DatabaseType.MONGODB];
};

export const findManualForeignKey = (relationFieldName: string, model: ModelInterface): ModelPropertyInterface | null => {
  const exactMatch = model.properties.find(
    (p) => toCamelCase(p.name) === relationFieldName && p.type !== ModelPropertyType.Reference
  );
  if (exactMatch) return exactMatch;
  if (!relationFieldName.endsWith("Id")) {
    const expectedFkName = `${relationFieldName}Id`;
    return model.properties.find(
      (p) => toCamelCase(p.name) === expectedFkName && p.type !== ModelPropertyType.Reference
    ) || null;
  }
  return null;
};

export const mapPropertyTypeToPrisma = (prop: ModelPropertyInterface, dbConfig: ReturnType<typeof getDatabaseConfig>): string => {
  const isArray = prop.isArray ? "[]" : "";
  const hasDefault = prop.default !== undefined;
  let isOptional = false;
  if (!prop.isArray && !hasDefault && prop.type !== ModelPropertyType.Boolean) {
    isOptional = !prop.required;
  }
  const optionalMarker = isOptional ? "?" : "";
  let baseType = "";
  switch (prop.type) {
    case ModelPropertyType.String: baseType = "String"; break;
    case ModelPropertyType.Integer: baseType = "Int"; break;
    case ModelPropertyType.Float: baseType = "Float"; break;
    case ModelPropertyType.Boolean: baseType = "Boolean"; break;
    case ModelPropertyType.Date: baseType = "DateTime"; break;
    case ModelPropertyType.File: baseType = "String"; break;
    default: baseType = "String";
  }
  return `${baseType}${isArray}${optionalMarker}`;
};


// ============================================================================
// Schema Generation Helpers (Updated & Simplified)
// ============================================================================

export const generateDatasource = (dbType: DatabaseType, includeUrl: boolean = true): string => {
  const providerMap = {
    [DatabaseType.MYSQL]: "mysql", [DatabaseType.POSTGRESQL]: "postgresql",
    [DatabaseType.SQLITE]: "sqlite", [DatabaseType.MONGODB]: "mongodb",
  };
  
  // Prisma 5.x requires url in datasource block
  // Prisma 7+ moves url to prisma.config.ts
  // We include url by default for backward compatibility with Prisma 5
  if (includeUrl) {
    return `datasource db {\n  provider = "${providerMap[dbType]}"\n  url      = env("DATABASE_URL")\n}`;
  } else {
    // Prisma 7+ format (url configured in prisma.config.ts)
    return `datasource db {\n  provider = "${providerMap[dbType]}"\n}`;
  }
};

export const generateEnums = (etlModels: ETLModel[]): string => {
  const allEnums = new Map<string, string[]>();
  for (const model of etlModels) {
    for (const enumDef of model.enums) {
      if (!allEnums.has(enumDef.name)) {
        allEnums.set(enumDef.name, enumDef.values);
      }
    }
  }
  if (allEnums.size === 0) return "";
  let enumsStr = "";
  for (const [name, values] of allEnums) {
    enumsStr += `enum ${name} {\n`;
    enumsStr += values.map((v) => `  ${v}`).join("\n");
    enumsStr += `\n}\n\n`;
  }
  return enumsStr;
};

/**
 * CORRECTED: Generates a complete Prisma model block string from a processed ETLModel.
 * The logic for building the `@relation` attribute has been fixed to prevent double commas.
 */
export const generatePrismaModel = (etlModel: ETLModel, dbConfig: ReturnType<typeof getDatabaseConfig>): string => {
  let schema = `model ${etlModel.modelName} {\n`;

  // 1. Primary key
  if (etlModel.primaryKey) {
    const pk = etlModel.primaryKey;
    schema += `  ${pk.fieldName} ${pk.prismaType} ${pk.attributes.join(" ")}\n`;
  } else {
    schema += `  id ${dbConfig.idType} ${dbConfig.idAttribute}\n`;
  }

  // 2. Regular fields
  for (const field of etlModel.regularFields) {
    const attrs = field.attributes.length > 0 ? " " + field.attributes.join(" ") : "";
    schema += `  ${field.fieldName} ${field.prismaType}${attrs}\n`;
  }

  // 3. Foreign key scalar fields
  for (const fk of etlModel.foreignKeys) {
    const optional = !fk.required ? "?" : "";
    const attrs = fk.attributes.length > 0 ? " " + fk.attributes.join(" ") : "";
    schema += `  ${fk.fieldName} ${fk.prismaType}${optional}${attrs}\n`;
  }
  if (etlModel.regularFields.length > 0 || etlModel.foreignKeys.length > 0) schema += '\n';


  // 4. Relation fields (both forward and backward)
  for (const rel of etlModel.relationFields) {
    const array = rel.isArray ? "[]" : "";
    const optional = !rel.required && !rel.isArray ? "?" : "";
    const relationType = `${rel.relatedModel}${array}${optional}`;

    let relationAttr = '';
    // This is the OWNING side of the relation (it defines the FK)
    if (rel.foreignKeyField) {
      const args = [];
      if (rel.relationName) args.push(`"${rel.relationName}"`);
      args.push(`fields: [${rel.foreignKeyField}]`);
      args.push(`references: [id]`);

      // *** THE FIX IS HERE ***
      // Add cascade actions as separate arguments instead of a pre-formatted string.
      // This prevents the extra comma issue.
      if (rel.cascadeDelete) {
        args.push(`onDelete: Cascade`);
        args.push(`onUpdate: Cascade`);
      }

      relationAttr = ` @relation(${args.join(", ")})`;
    }
    // This is the NON-OWNING (back-relation) side or a M:N relation
    else {
      if (rel.relationName) {
        relationAttr = ` @relation("${rel.relationName}")`;
      }
    }
    schema += `  ${rel.fieldName} ${relationType}${relationAttr}\n`;
  }

  // 5. Timestamps
  if (etlModel.hasTimestamps) {
    schema += `\n  createdAt DateTime @default(now())\n`;
    schema += `  updatedAt DateTime @updatedAt\n`;
  }

  // 6. Indexes
  if (etlModel.indexes.length > 0) {
    schema += `\n`;
    for (const idx of etlModel.indexes) {
      schema += `  @@index([${idx}])\n`;
    }
  }

  schema += `}\n`;
  return schema;
};