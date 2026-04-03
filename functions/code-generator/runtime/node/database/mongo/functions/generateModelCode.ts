import { MongoDBModel,Property } from "../interfaces/MongoDBModel"

const indent = (level: number) => "    ".repeat(level);

const generateNestedSchema = (schema: Property[], level = 2): string => {
  let result = `{
`;
  schema.forEach((prop, idx) => {
    result += `${indent(level)}${prop.name}: {
`;
    result += `${indent(level + 1)}type: ${generatePropertyType(prop, level + 1)},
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
  } else if (property.type === "Object" && property.schema) {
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
      typeof property.default === "string"
        ? `'${property.default}'`
        : property.default;
    result += `${indent(level)}default: ${val},\n`;
  }
  if (property.index) result += `${indent(level)}index: true,\n`;
  return result;
};

const generateSchemaFields = (properties: Property[], level = 1): string => {
  return properties
    .map((property) => {
      const indentLevel = indent(level);
      let field = `${indentLevel}${property.name}: `;

      if (property.isArray) {
        field += `[
${indent(level + 1)}{
`;
        if (property.type === "reference") {
          field += `${indent(level + 2)}type: mongoose.Schema.Types.ObjectId,
${indent(level + 2)}ref: ${property.reference},
`;
        } else if (property.type === "Object" && property.schema) {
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
${indentLevel}]`;
      } else {
        field += `{
`;
        if (property.type === "reference") {
          field += `${indent(level + 1)}type: mongoose.Schema.Types.ObjectId,
${indent(level + 1)}ref: ${property.reference},
`;
        } else if (property.type === "Object" && property.schema) {
          field += `${indent(level + 1)}type: ${generateNestedSchema(
            property.schema,
            level + 1
          )},
`;
        } else {
          field += `${indent(level + 1)}type: ${property.type},
`;
        }
        field += addValidators(property, level + 1);
        field += `${indentLevel}}`;
      }
      return field;
    })
    .join(",\n");
};

const generateSchemaCode = (MongoDBModel: MongoDBModel): string => {
  let code = `const ${MongoDBModel.name}Schema: mongoose.Schema<${MongoDBModel.name}I> = new mongoose.Schema<${MongoDBModel.name}I>({
`;
  code += generateSchemaFields(MongoDBModel.properties, 1);
  code += `
}`;
  code += `);
`;
  return code;
};






const generateImportsCode = (MongoDBModel: MongoDBModel): string => {
  const references = new Set(
    MongoDBModel.properties
      .filter((p) => p.type === "reference" && p.reference)
      .map((p) => p.reference!)
  );
  return Array.from(references)
    .map((ref) => `import ${ref} from './${ref}';`)
    .join("\n");
};

export const generateModelCode = (MongoDBModel: MongoDBModel): string => {
  let code = `import mongoose from 'mongoose';

import { ${MongoDBModel.name}I } from '../interfaces/${MongoDBModel.name}';
`;
  code += generateImportsCode(MongoDBModel);
  code += `

`;
  code += `
`;
  code += generateSchemaCode(MongoDBModel);
  code += `
export default mongoose.MongoDBModel('${MongoDBModel.name}', ${MongoDBModel.name}Schema);`;
  return code;
};

// Enhanced dummy models with complex data structures


