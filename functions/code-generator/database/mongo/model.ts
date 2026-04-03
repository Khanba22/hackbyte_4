import { writeAndZipFile } from "../../../utility/writeFiles";

interface Model {
  name: string;
  properties: Property[];
  options?: {
    timestamps?: boolean;
    collection?: string;
    versionKey?: boolean;
  };
}

interface Property {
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

const indent = (level: number) => "    ".repeat(level);

const generateNestedSchema = (schema: Property[], level = 2,isInterface=false): string => {
  let result = `{
`;
  schema.forEach((prop, idx) => {
    result += `${indent(level)}${prop.name}: {
`;
    result += `${indent(level + 1)}type: ${isInterface ? generateInterfacePropertyType(prop, level + 1) : generatePropertyType(prop, level + 1)},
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

const generateInterfacePropertyType = (property: Property, level = 2): string => {
  if (property.type === "reference") {
    return `mongoose.Schema.Types.ObjectId`;
  } else if (property.type === "Object" && property.schema) {
    return generateNestedSchema(property.schema, level + 1,true);
  } else if (property.type.endsWith("[]") && !property.isArray) {
    property.isArray = true;
    property.type = property.type.slice(0, -2);
    return generateInterfacePropertyType(property, level);
  } else {
    return property.type.toLowerCase();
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

const generateSchemaCode = (model: Model): string => {
  let code = `const ${model.name}Schema: mongoose.Schema<${model.name}I> = new mongoose.Schema<${model.name}I>({
`;
  code += generateSchemaFields(model.properties, 1);
  code += `
}`;
  code += `);
`;
  return code;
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

const generateInterfaceCode = (model: Model): string => {
  return `interface ${model.name}I {
${model.properties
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
          2,
          true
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

const generateImportsCode = (model: Model): string => {
  const references = new Set(
    model.properties
      .filter((p) => p.type === "reference" && p.reference)
      .map((p) => p.reference!)
  );
  return Array.from(references)
    .map((ref) => `import ${ref} from './${ref}';`)
    .join("\n");
};

export const generateModelCode = (model: Model): string => {
  let code = `import mongoose from 'mongoose';
`;
  code += generateImportsCode(model);
  code += `

`;
  code += generateInterfaceCode(model);
  code += `
`;
  code += generateSchemaCode(model);
  code += `
export default mongoose.model('${model.name}', ${model.name}Schema);`;
  return code;
};

// Enhanced dummy models with complex data structures

const testcase = [
  {
    name: "User",
    properties: [
      {
        name: "name",
        type: "String",
        required: true,
        unique: true,
        minLength: 2,
        maxLength: 50,
      },
      {
        name: "email",
        type: "String",
        required: true,
        unique: true,
        match: "/^\\S+@\\S+\\.\\S+$/",
      },
      {
        name: "age",
        type: "Number",
        required: true,
        min: 18,
        max: 120,
      },
      {
        name: "tags",
        type: "String",
        isArray: true,
      },
      {
        name: "scores",
        type: "Number",
        isArray: true,
      },
      {
        name: "status",
        type: "String",
        enum: ["active", "inactive", "suspended"],
        default: "active",
      },
      {
        name: "address",
        type: "Object",
        schema: [
          { name: "street", type: "String" },
          { name: "city", type: "String", required: true },
          { name: "zipCode", type: "String" },
          { name: "country", type: "String", required: true, default: "USA" },
        ],
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Product",
    properties: [
      {
        name: "name",
        type: "String",
        required: true,
        unique: true,
        index: true,
      },
      { name: "price", type: "Number", required: true, min: 0 },
      { name: "description", type: "String", maxLength: 1000 },
      { name: "categoryId", type: "reference", reference: "Category" },
      { name: "tags", type: "String", isArray: true },
      {
        name: "specifications",
        type: "Object",
        schema: [
          { name: "color", type: "String" },
          { name: "weight", type: "Number" },
          {
            name: "dimensions",
            type: "Object",
            schema: [
              { name: "height", type: "Number" },
              { name: "width", type: "Number" },
              { name: "depth", type: "Number" },
            ],
          },
        ],
      },
      { name: "inStock", type: "Boolean", default: true },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Order",
    properties: [
      { name: "orderNumber", type: "String", required: true, unique: true },
      { name: "user", type: "reference", reference: "User", required: true },
      {
        name: "products",
        type: "reference",
        reference: "Product",
        isArray: true,
        required: true,
      },
      {
        name: "orderItems",
        type: "Object",
        isArray: true,
        schema: [
          { name: "product", type: "reference", reference: "Product" },
          { name: "quantity", type: "Number", required: true, min: 1 },
          { name: "price", type: "Number", required: true },
        ],
      },
      { name: "total", type: "Number", required: true },
      {
        name: "status",
        type: "String",
        enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
        default: "pending",
      },
      {
        name: "shippingAddress",
        type: "Object",
        required: true,
        schema: [
          { name: "street", type: "String", required: true },
          { name: "city", type: "String", required: true },
          { name: "state", type: "String", required: true },
          { name: "zipCode", type: "String", required: true },
          { name: "country", type: "String", required: true },
        ],
      },
      {
        name: "paymentMethod",
        type: "String",
        required: true,
        enum: ["credit_card", "paypal", "bank_transfer"],
      },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Category",
    properties: [
      { name: "name", type: "String", required: true, unique: true },
      { name: "description", type: "String" },
      { name: "parentCategory", type: "reference", reference: "Category" },
      {
        name: "subcategories",
        type: "reference",
        reference: "Category",
        isArray: true,
      },
      {
        name: "attributes",
        type: "Object",
        isArray: true,
        schema: [
          { name: "name", type: "String", required: true },
          { name: "values", type: "String", isArray: true },
        ],
      },
      { name: "isActive", type: "Boolean", default: true },
    ],
    options: {
      timestamps: true,
    },
  },
  {
    name: "Review",
    properties: [
      { name: "user", type: "reference", reference: "User", required: true },
      {
        name: "product",
        type: "reference",
        reference: "Product",
        required: true,
      },
      { name: "rating", type: "Number", required: true, min: 1, max: 5 },
      { name: "title", type: "String", required: true },
      { name: "comment", type: "String", required: true },
      { name: "images", type: "String", isArray: true },
      { name: "helpfulVotes", type: "Number", default: 0 },
      { name: "verified", type: "Boolean", default: false },
    ],
    options: {
      timestamps: true,
    },
  },
];

// Generate and save the models
testcase.forEach(async(model) => {
  writeAndZipFile(model.name, "./src/models", "ts", generateModelCode(model));

  console.log(`Generated model: ${model.name}`);
  // Uncomment to see the generated code:
  // console.log(generateModelCode(model));
});
