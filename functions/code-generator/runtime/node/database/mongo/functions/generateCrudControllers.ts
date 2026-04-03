import { MongoDBModel } from "../interfaces/MongoDBModel";

const typeToTypeMap = {
  String: "string",
  Number: "number",
  Boolean: "boolean",
  Date: "object",
  Buffer: "object",
  Object: "object",
  ObjectId: "mongoose.Schema.Types.ObjectId",
  Array: "object",
};

const generateRequestValidation = (MongoDBModel: MongoDBModel): string => {
  let res = "";

  res += `const validateRequestBody = (body: Request['body']) => {\n`;
  res += `  const errors: Record<string, string> = {};\n`;
  res += `  let isValid = true;\n`;
  res += `  const requiredFields = [\n`;
  MongoDBModel.properties.forEach((property) => {
    if (property.required) {
      res += `    "${property.name}",\n`;
    }
  });
  res += `  ];\n`;
  res += `  requiredFields.forEach((field) => {\n`;
  res += `    if (!body[field]) {\n`;
  res += `      errors[field] = \`\${field} is required\`;\n`;
  res += `      isValid = false;\n`;
  res += `    }\n`;
  res += `  });\n\n`;

  res += `  const valueToTypeMap = [\n`;
  MongoDBModel.properties.forEach((property) => {
    const jsType =
      property.type === "reference"
        ? "mongoose.Schema.Types.ObjectId"
        : typeToTypeMap[property.type] || property.type;
    res += `    { field: "${property.name}", type: "${jsType}", isArray: ${property.isArray || false} },\n`;
  });
  res += `  ];\n\n`;

  res += `  valueToTypeMap.forEach(({ field, type, isArray }) => {\n`;
  res += `    if (type === "mongoose.Schema.Types.ObjectId") {\n`;
  res += `      if (body[field] && !mongoose.Types.ObjectId.isValid(body[field])) {\n`;
  res += `        errors[field] = \`\${field} must be a valid ObjectId\`;\n`;
  res += `        isValid = false;\n`;
  res += `      }\n`;
  res += `    } else if (body[field]) {\n`;
  res += `      if (isArray) {\n`;
  res += `        if (!Array.isArray(body[field])) {\n`;
  res += `          errors[field] = \`\${field} must be an array\`;\n`;
  res += `          isValid = false;\n`;
  res += `        }\n`;
  res += `      } else if (typeof body[field] !== type) {\n`;
  res += `        errors[field] = \`\${field} must be a \${type}\`;\n`;
  res += `        isValid = false;\n`;
  res += `      }\n`;
  res += `    }\n`;
  res += `  });\n\n`;

  res += `  return { isValid, errors };\n`;
  res += `};\n\n`;

  return res;
};

export const generateCrudControllers = (MongoDBModel: MongoDBModel): string => {
  const validationCode = generateRequestValidation(MongoDBModel);

  return `
import { Request, Response } from 'express';
import ${MongoDBModel.name} from '../models/${MongoDBModel.name}';
import mongoose from 'mongoose';

${validationCode}

// CREATE
export const create${MongoDBModel.name} = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const new${MongoDBModel.name} = new ${MongoDBModel.name}(req.body);
    const saved${MongoDBModel.name} = await new${MongoDBModel.name}.save();
    res.status(201).json(saved${MongoDBModel.name});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ (GET BY ID)
export const get${MongoDBModel.name} = async (req: Request, res: Response) => {
  try {
    const item = await ${MongoDBModel.name}.findById(req.params.id);
    if (!item) return res.status(404).json({ message: '${MongoDBModel.name} not found' });
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE
export const update${MongoDBModel.name} = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const updated = await ${MongoDBModel.name}.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: '${MongoDBModel.name} not found' });
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE
export const delete${MongoDBModel.name} = async (req: Request, res: Response) => {
  try {
    const deleted = await ${MongoDBModel.name}.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: '${MongoDBModel.name} not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LIST (GET ALL)
export const getAll${MongoDBModel.name} = async (_req: Request, res: Response) => {
  try {
    const items = await ${MongoDBModel.name}.find();
    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
`;
};
