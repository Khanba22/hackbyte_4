import { MongoDBModel } from "../interfaces/MongoDBModel";
import { Property } from "../../../interfaces/Model";

const indent = (level: number) => "    ".repeat(level);

const generateInterfacePropertyType = (property: Property, level = 2): string => {
  if (property.type === "reference") {
    return `mongoose.Schema.Types.ObjectId`;
  } else if (property.type === "Object" && property.schema) {
    return generateNestedSchema(property.schema, level + 1);
  } else if (property.type.endsWith("[]") && !property.isArray) {
    property.isArray = true;
    property.type = property.type.slice(0, -2);
    return generateInterfacePropertyType(property, level);
  } else {
    return property.type.toLowerCase();
  }
};

const generateNestedSchema = (schema: Property[], level = 2): string => {
  let result = `{
`;
  schema.forEach((prop, idx) => {
    result += `${indent(level)}${prop.name}: {
`;
    result += `${indent(level + 1)}type: ${generateInterfacePropertyType(prop, level + 1)},
`;
    result += `${indent(level)}}${idx < schema.length - 1 ? "," : ""}
`;
  });
  result += `${indent(level - 1)}}`;
  return result;
};

const generateInterfaceComment = (prop:Property)=>{
  let result = `// ${prop.name}: ${prop.type}`;
  if (prop.required) result += ` // required`;
      if (prop.unique) result += ` // unique`;
      if (prop.enum) result += ` // enum: ${JSON.stringify(prop.enum)}`;
      if (prop.min !== undefined) result += ` // min: ${prop.min}`;
      if (prop.max !== undefined) result += ` // max: ${prop.max}`;
      if (prop.match) result += ` // match: ${prop.match}`;
      if (prop.minLength)
        result += ` // minLength: ${prop.minLength}`;
      if (prop.maxLength)
        result += ` // maxLength: ${prop.maxLength}`;
      if (prop.default !== undefined)
        result += ` // default: ${prop.default}`;
      if (prop.index) result += ` // index`;
      return result;
}

export const generateInterfaceCode = (MongoDBModel: MongoDBModel): string => {
  return `import mongoose from "mongoose";
export interface ${MongoDBModel.name}I {
${MongoDBModel.properties
  .map(
    (prop) =>
    {
      let result = "";
      result += `${indent(1)}${prop.name}: `;
      if (prop.isArray) {
        result += `[`;
      }
      if(prop.type === "reference") {
        result += `mongoose.Schema.Types.ObjectId`;
      }
      else if (prop.type === "Object" && prop.schema) {
        result += `${generateNestedSchema(
          prop.schema,
          2
        )}`;
      } else {
        result += `${prop.type.toLowerCase()}`;
      }
      result += `${prop.isArray ? "]" : ""};`;
      result += `${generateInterfaceComment(prop)}`
      return result;
    }
  )
  .join("\n")}
}
`;
};