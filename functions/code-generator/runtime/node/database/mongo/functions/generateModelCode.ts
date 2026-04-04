import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import { MongoDBModel } from "../interfaces/MongoDBModel";
import { Property } from "@/interfaces/Property";
import { sanitizeName } from "../../../utils/sanitizeName";
// Extend Property interface to include parentModelName for self-reference checks

const indent = (level: number) => "    ".repeat(level);

// Helper to check if a property is a nested schema that should be extracted
const shouldExtractNestedSchema = (property: Property): boolean => {
  return (
    (property.type === "Object" && Array.isArray(property.schema) && property.schema.length > 0) ||
    (property.isArray === true && 
     property.type === "Object" && 
     Array.isArray(property.schema) && 
     property.schema.length > 0)
  );
};

// Generate separate schema definitions for nested objects
const generateExtractedSchemas = (model: MongoDBModel): string => {
  let result = "";
  const processedSchemas = new Set<string>();
  const sanitizedModelName = sanitizeName(model.name);

  const extractSchemas = (properties: Property[], parentName: string = "") => {
    properties.forEach((prop) => {
      if (shouldExtractNestedSchema(prop)) {
        const schemaName = `${parentName}${capitalize(prop.name)}Schema`;

        if (!processedSchemas.has(schemaName)) {
          processedSchemas.add(schemaName);

          // Recursively extract nested properties before defining this schema
          if (Array.isArray(prop.schema)) {
            extractSchemas(prop.schema, `${parentName}${capitalize(prop.name)}`);
          }

          result += `const ${schemaName} = new Schema(
${generateNestedSchemaContent(prop.schema!, 1, sanitizedModelName, `${parentName}${capitalize(prop.name)}`)}
  ,{ _id: false } // prevents mongoose from adding automatic _id to each ${prop.name}
);\n\n`;
        }
      }
    });
  };

  extractSchemas(model.properties, "");
  return result;
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);


const generateNestedSchemaContent = (
  schema: Property[],
  level = 2,
  modelName: string = "",
  parentPath: string = ""
): string => {
  let result = `${indent(level)}{\n`;
  const sanitizedModelName = sanitizeName(modelName);

  schema.forEach((prop, idx) => {
    result += `${indent(level + 1)}${prop.name}: {\n`;

    if (prop.type === "ObjectId") {
      const isSelfReference = prop.reference === sanitizedModelName;
      result += `${indent(level + 2)}type: mongoose.Schema.Types.ObjectId,\n`;
      result += `${indent(level + 2)}ref: ${isSelfReference ? `"${prop.reference}"` : `"${prop.reference || ""}"`},\n`;
    } else if (shouldExtractNestedSchema(prop)) {
      const nestedSchemaName = `${parentPath}${capitalize(prop.name)}Schema`;
      result += `${indent(level + 2)}type: ${nestedSchemaName},\n`;
    } else {
      result += `${indent(level + 2)}type: ${prop.type},\n`;
    }

    result += addValidators(prop, level + 2);
    result += `${indent(level + 1)}}${idx < schema.length - 1 ? "," : ""}\n`;
  });

  result += `${indent(level)}}\n`;
  return result;
};


const generateNestedSchema = (schema: Property[], level = 2): string => {
  let result = `{
`;
  schema.forEach((prop, idx) => {
    result += `${indent(level)}${prop.name}: {
`;
    result += `${indent(level + 1)}type: ${generatePropertyType(
      prop,
      level + 1
    )},
`;
    result += addValidators(prop, level + 1);
    result += `${indent(level)}}${idx < schema.length - 1 ? "," : ""}
`;
  });
  result += `${indent(level - 1)}}`;
  return result;
};

const generatePropertyType = (property: Property, level = 2): string => {
  if (property.type === "reference") {
    return `mongoose.Schema.Types.ObjectId`;
  } else if (property.type === "Object" && Array.isArray(property.schema)) {
    return generateNestedSchema(property.schema, level + 1);
  } else if (property.type.endsWith("[]") && !property.isArray) {
    property.isArray = true;
    property.type = property.type.slice(0, -2);
    return generatePropertyType(property, level);
  } else {
    return property.type;
  }
};

const addValidators = (property: Property, level = 2): string => {
  let result = "";
  if (property.required) result += `${indent(level)}required: true,\n`;
  if (property.unique) result += `${indent(level)}unique: true,\n`;
  if (property.enum)
    result += `${indent(level)}enum: ${JSON.stringify(property.enum)},\n`;
  if (property.min !== undefined)
    result += `${indent(level)}min: ${property.min},\n`;
  if (property.max !== undefined)
    result += `${indent(level)}max: ${property.max},\n`;
  if (property.match) result += `${indent(level)}match: ${property.match},\n`;
  if (property.minLength)
    result += `${indent(level)}minLength: ${property.minLength},\n`;
  if (property.maxLength)
    result += `${indent(level)}maxLength: ${property.maxLength},\n`;
  if (property.default !== undefined) {
    const val =
      property.type === "String"
        ? `'${property.default}'`
        : property.default;
    result += `${indent(level)}default: ${val},\n`;
  }
  if (property.index) result += `${indent(level)}index: true,\n`;
  return result;
};

const generateSchemaFields = (model: MongoDBModel, level = 1): string => {
  const properties: Property[] = model.properties;
  const sanitizedModelName = sanitizeName(model.name);
  
  return properties
    .map((property) => {
      const indentLevel = indent(level);
      let field = `${indentLevel}${property.name}: `;

      if (property.isArray) {
        // Check if this is a nested schema that has been extracted
        if (shouldExtractNestedSchema(property)) {
          const schemaName = `${property.name.charAt(0).toUpperCase() + property.name.slice(1)}Schema`;
          field += `[${schemaName}]`;
          return field;
        }
        
        field += `
${indent(level + 1)}{
`;
        if (property.type === "ObjectId") {
          const isSelfReference = property.reference === sanitizedModelName;
          field += `${indent(level + 2)}type: mongoose.Schema.Types.ObjectId,
${indent(level + 2)}ref: ${
            isSelfReference
              ? `"${property.reference}"`
              : property.reference
          },
`;
        } else if (property.type === "Object" && Array.isArray(property.schema)) {
          field += `${indent(level + 2)}type: ${generateNestedSchema(
            property.schema,
            level + 2
          )},
`;
        } else {
          field += `${indent(level + 2)}type: ${property.type},
`;
        }
        field += addValidators(property, level + 2);
        field += `${indent(level + 1)}}
${indentLevel}[]`;
      } else {
        if (property.type === "ObjectId") {
          const isSelfReference = property.reference === sanitizedModelName;
          field += `{
${indent(level + 1)}type: mongoose.Schema.Types.ObjectId,
${indent(level + 1)}ref: ${
            isSelfReference
              ? `"${property.reference}"`
              : property.reference
          },
`;
          field += addValidators(property, level + 1);
          field += `${indentLevel}}`;
        } else if (shouldExtractNestedSchema(property)) {
          // Use the extracted schema
          const schemaName = `${property.name.charAt(0).toUpperCase() + property.name.slice(1)}Schema`;
          field += schemaName;
        } else {
          field += `{
${indent(level + 1)}type: ${property.type},
`;
          field += addValidators(property, level + 1);
          field += `${indentLevel}}`;
        }
      }
      return field;
    })
    .join(",\n");
};

const generateSchemaCode = (MongoDBModel: MongoDBModel): string => {
  // First generate any extracted nested schemas
  const extractedSchemas = generateExtractedSchemas(MongoDBModel);
  
  const sanitizedModelName = sanitizeName(MongoDBModel.name);
  
  let code = extractedSchemas;
  code += `const ${sanitizedModelName}Schema = new Schema<${sanitizedModelName}I>(
  {
`;
  code += generateSchemaFields(MongoDBModel, 2);
  code += `
  },
  { timestamps: true } // Optional: adds createdAt and updatedAt fields
);
`;
  return code;
};

const generateImportsCode = (MongoDBModel: MongoDBModel): string => {
  const sanitizedModelName = sanitizeName(MongoDBModel.name);
  const references = new Set(
    MongoDBModel.properties
      .filter((p) => p.type === "ObjectId" && p.reference && p.reference !== sanitizedModelName)
      .map((p) => sanitizeName(p.reference!))
  );
  
  if (references.size === 0) {
    return "";
  }
  
  return Array.from(references)
    .map((ref) => `import ${ref} from './${ref}';`)
    .join("\n");
};

export const generateModelCode = (MongoDBModel: MongoDBModel,metaData?:MetaDataInterface): string => {
  console.log(metaData)
  
  const sanitizedModelName = sanitizeName(MongoDBModel.name);

  let code = `import mongoose, { Schema, model } from "mongoose";

import { ${sanitizedModelName}I } from '../interfaces/${sanitizedModelName}';
`;
  code += generateImportsCode(MongoDBModel);
  code += `

`;
  code += generateSchemaCode(MongoDBModel);
  code += `
export default model<${sanitizedModelName}I>("${sanitizedModelName}", ${sanitizedModelName}Schema);`;
  return code;
};