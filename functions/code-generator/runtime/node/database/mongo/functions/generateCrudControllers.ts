import { MongoDBModel } from "../interfaces/MongoDBModel";

const typeToTypeMap:Record<string,string> = {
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
  res += `  let isValid = true;\n\n`;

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
  res += `    const value = body[field];\n`;
  res += `    if (value !== undefined) {\n`;
  res += `      if (type === "mongoose.Schema.Types.ObjectId") {\n`;
  res += `        if (isArray) {\n`;
  res += `          if (!Array.isArray(value)) {\n`;
  res += `            errors[field] = \`\${field} must be an array of ObjectIds\`;\n`;
  res += `            isValid = false;\n`;
  res += `          } else {\n`;
  res += `            value.forEach((id: string) => {\n`;
  res += `              if (!mongoose.Types.ObjectId.isValid(id)) {\n`;
  res += `                errors[field] = \`\${field} contains invalid ObjectId\`;\n`;
  res += `                isValid = false;\n`;
  res += `              }\n`;
  res += `            });\n`;
  res += `          }\n`;
  res += `        } else {\n`;
  res += `          if (!mongoose.Types.ObjectId.isValid(value)) {\n`;
  res += `            errors[field] = \`\${field} must be a valid ObjectId\`;\n`;
  res += `            isValid = false;\n`;
  res += `          }\n`;
  res += `        }\n`;
  res += `      } else {\n`;
  res += `        if (isArray && !Array.isArray(value)) {\n`;
  res += `          errors[field] = \`\${field} must be an array\`;\n`;
  res += `          isValid = false;\n`;
  res += `        } else if (!isArray && typeof value !== type) {\n`;
  res += `          errors[field] = \`\${field} must be a \${type}\`;\n`;
  res += `          isValid = false;\n`;
  res += `        }\n`;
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
  } catch (error:unknown) {
    if(error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'An unknown error occurred' });
    }
  }
};

// READ (GET BY ID)
export const get${MongoDBModel.name} = async (req: Request, res: Response) => {
  try {
    const item = await ${MongoDBModel.name}.findById(req.params.id);
    if (!item) return res.status(404).json({ message: '${MongoDBModel.name} not found' });
    res.status(200).json(item);
  } catch (error:unknown) {
    if(error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'An unknown error occurred' });
    }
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
  } catch (error:unknown) {
    if(error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'An unknown error occurred' });
    }
  }
};

// DELETE
export const delete${MongoDBModel.name} = async (req: Request, res: Response) => {
  try {
    const deleted = await ${MongoDBModel.name}.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: '${MongoDBModel.name} not found' });
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (error:unknown) {
    if(error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'An unknown error occurred' });
    }
  }
};

// LIST (GET ALL)
export const getAll${MongoDBModel.name} = async (_req: Request, res: Response) => {
  try {
    const items = await ${MongoDBModel.name}.find();
    res.status(200).json(items);
  } catch (error:unknown) {
    if(error instanceof Error) {
      res.status(500).json({ message: error.message });
    } else {
      res.status(500).json({ message: 'An unknown error occurred' });
    }
  }
};
`;
};
