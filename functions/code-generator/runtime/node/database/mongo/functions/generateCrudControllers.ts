import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import { MongoDBModel } from "../interfaces/MongoDBModel";
import { sanitizeName, sanitizeCrudName } from "../../../utils/sanitizeName";

const typeToTypeMap: Record<string, string> = {
  String: "string",
  Number: "number",
  Boolean: "boolean",
  Date: "Date",
  ObjectId: "string", // In Prisma, ObjectId is typically mapped to String
};

// Generate validation function for Prisma
const generateRequestValidation = (MongoDBModel: MongoDBModel, metaData?: MetaDataInterface): string => {
  console.log(metaData);
  let res = "";

  res += `const validateRequestBody = (body: any) => {\n`;
  res += `  const errors: Record<string, string> = {};\n`;
  res += `  let isValid = true;\n\n`;

  // Required fields validation
  res += `  const requiredFields = [\n`;
  MongoDBModel.properties.forEach((property) => {
    if (property.required) {
      res += `    "${property.name}",\n`;
    }
  });
  res += `  ];\n\n`;

  res += `  requiredFields.forEach((field) => {\n`;
  res += `    if (!body[field] && body[field] !== 0 && body[field] !== false) {\n`;
  res += `      errors[field] = \`\${field} is required\`;\n`;
  res += `      isValid = false;\n`;
  res += `    }\n`;
  res += `  });\n\n`;

  // Type validation
  res += `  const fieldTypeMap = [\n`;
  MongoDBModel.properties.forEach((property) => {
    const jsType = typeToTypeMap[property.type] || property.type.toLowerCase();
    res += `    { field: "${property.name}", type: "${jsType}", isArray: ${property.isArray || false} },\n`;
  });
  res += `  ];\n\n`;

  res += `  fieldTypeMap.forEach(({ field, type, isArray }) => {\n`;
  res += `    const value = body[field];\n`;
  res += `    if (value !== undefined && value !== null) {\n`;
  res += `      if (isArray) {\n`;
  res += `        if (!Array.isArray(value)) {\n`;
  res += `          errors[field] = \`\${field} must be an array\`;\n`;
  res += `          isValid = false;\n`;
  res += `        } else if (type !== 'any') {\n`;
  res += `          const invalidItems = value.filter(item => typeof item !== type);\n`;
  res += `          if (invalidItems.length > 0) {\n`;
  res += `            errors[field] = \`\${field} must be an array of \${type}\`;\n`;
  res += `            isValid = false;\n`;
  res += `          }\n`;
  res += `        }\n`;
  res += `      } else if (type === 'Date') {\n`;
  res += `        const date = new Date(value);\n`;
  res += `        if (isNaN(date.getTime())) {\n`;
  res += `          errors[field] = \`\${field} must be a valid date\`;\n`;
  res += `          isValid = false;\n`;
  res += `        }\n`;
  res += `      } else if (type !== 'any' && typeof value !== type) {\n`;
  res += `        errors[field] = \`\${field} must be a \${type}\`;\n`;
  res += `        isValid = false;\n`;
  res += `      }\n`;
  res += `    }\n`;
  res += `  });\n\n`;

  // Additional validations for specific properties
  MongoDBModel.properties.forEach((property) => {
    if (property.unique) {
      // Note: Unique validation would typically be handled by Prisma/database
      // but we can add client-side checks if needed
    }
    
    if (property.minLength || property.maxLength) {
      res += `  // Length validation for ${property.name}\n`;
      res += `  if (body["${property.name}"] && typeof body["${property.name}"] === 'string') {\n`;
      if (property.minLength) {
        res += `    if (body["${property.name}"].length < ${property.minLength}) {\n`;
        res += `      errors["${property.name}"] = "${property.name} must be at least ${property.minLength} characters long";\n`;
        res += `      isValid = false;\n`;
        res += `    }\n`;
      }
      if (property.maxLength) {
        res += `    if (body["${property.name}"].length > ${property.maxLength}) {\n`;
        res += `      errors["${property.name}"] = "${property.name} must be at most ${property.maxLength} characters long";\n`;
        res += `      isValid = false;\n`;
        res += `    }\n`;
      }
      res += `  }\n\n`;
    }

    if (property.min !== undefined || property.max !== undefined) {
      res += `  // Range validation for ${property.name}\n`;
      res += `  if (body["${property.name}"] !== undefined && typeof body["${property.name}"] === 'number') {\n`;
      if (property.min !== undefined) {
        res += `    if (body["${property.name}"] < ${property.min}) {\n`;
        res += `      errors["${property.name}"] = "${property.name} must be at least ${property.min}";\n`;
        res += `      isValid = false;\n`;
        res += `    }\n`;
      }
      if (property.max !== undefined) {
        res += `    if (body["${property.name}"] > ${property.max}) {\n`;
        res += `      errors["${property.name}"] = "${property.name} must be at most ${property.max}";\n`;
        res += `      isValid = false;\n`;
        res += `    }\n`;
      }
      res += `  }\n\n`;
    }

    if (property.enum && property.enum.length > 0) {
      const enumValues = property.enum.map(val => `"${val}"`).join(', ');
      res += `  // Enum validation for ${property.name}\n`;
      res += `  if (body["${property.name}"] !== undefined) {\n`;
      res += `    const validValues = [${enumValues}];\n`;
      res += `    if (!validValues.includes(body["${property.name}"])) {\n`;
      res += `      errors["${property.name}"] = "${property.name} must be one of: ${enumValues}";\n`;
      res += `      isValid = false;\n`;
      res += `    }\n`;
      res += `  }\n\n`;
    }
  });

  res += `  return { isValid, errors };\n`;
  res += `};\n\n`;

  return res;
};

// Generate data transformation function
const generateDataTransformation = (MongoDBModel: MongoDBModel): string => {
  let res = "";
  
  res += `const transformRequestData = (body: any) => {\n`;
  res += `  const transformedData: any = { ...body };\n\n`;
  
  MongoDBModel.properties.forEach((property) => {
    if (property.type === 'Date') {
      res += `  // Transform ${property.name} to Date object\n`;
      res += `  if (transformedData["${property.name}"]) {\n`;
      res += `    transformedData["${property.name}"] = new Date(transformedData["${property.name}"]);\n`;
      res += `  }\n\n`;
    }
    
    if (property.type === 'Number') {
      res += `  // Transform ${property.name} to number\n`;
      res += `  if (transformedData["${property.name}"] !== undefined) {\n`;
      res += `    const num = Number(transformedData["${property.name}"]);\n`;
      res += `    if (!isNaN(num)) {\n`;
      res += `      transformedData["${property.name}"] = num;\n`;
      res += `    }\n`;
      res += `  }\n\n`;
    }
    
    if (property.type === 'Boolean') {
      res += `  // Transform ${property.name} to boolean\n`;
      res += `  if (transformedData["${property.name}"] !== undefined) {\n`;
      res += `    transformedData["${property.name}"] = Boolean(transformedData["${property.name}"]);\n`;
      res += `  }\n\n`;
    }
  });
  
  // Remove undefined values and handle relations
  res += `  // Remove undefined values\n`;
  res += `  Object.keys(transformedData).forEach(key => {\n`;
  res += `    if (transformedData[key] === undefined) {\n`;
  res += `      delete transformedData[key];\n`;
  res += `    }\n`;
  res += `  });\n\n`;
  
  res += `  return transformedData;\n`;
  res += `};\n\n`;
  
  return res;
};

export const generateCrudControllers = (MongoDBModel: MongoDBModel, metaData?: MetaDataInterface): string => {
  const validationCode = generateRequestValidation(MongoDBModel, metaData);
  const transformationCode = generateDataTransformation(MongoDBModel);
  const sanitizedModelName = sanitizeName(MongoDBModel.name);
  const crudModelName = sanitizeCrudName(MongoDBModel.name);
  const modelNameLower = crudModelName;

  return `import { Request, Response } from 'express';
import { db } from "@/lib/db";

${validationCode}${transformationCode}

// CREATE
export const create${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed', 
        errors 
      });
    }

    const transformedData = transformRequestData(req.body);
    const new${sanitizedModelName} = await db.${modelNameLower}.create({
      data: transformedData,
    });

    res.status(201).json({
      success: true,
      message: '${sanitizedModelName} created successfully',
      data: new${sanitizedModelName}
    });
  } catch (error: unknown) {
    console.error('Create ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      // Handle Prisma-specific errors
      if (error.message.includes('Unique constraint failed')) {
        return res.status(409).json({ 
          success: false, 
          message: 'A record with this data already exists',
          error: error.message 
        });
      }
      
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create ${sanitizedModelName}', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// READ (GET BY ID)
export const get${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID parameter is required' 
      });
    }

    const item = await db.${modelNameLower}.findUnique({
      where: { id },
    });

    if (!item) {
      return res.status(404).json({ 
        success: false, 
        message: '${sanitizedModelName} not found' 
      });
    }

    res.status(200).json({
      success: true,
      message: '${sanitizedModelName} retrieved successfully',
      data: item
    });
  } catch (error: unknown) {
    console.error('Get ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to retrieve ${sanitizedModelName}', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// UPDATE
export const update${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID parameter is required' 
      });
    }

    const { isValid, errors } = validateRequestBody(req.body);
    if (!isValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed', 
        errors 
      });
    }

    // Check if record exists
    const existingRecord = await db.${modelNameLower}.findUnique({
      where: { id }
    });

    if (!existingRecord) {
      return res.status(404).json({ 
        success: false, 
        message: '${sanitizedModelName} not found' 
      });
    }

    const transformedData = transformRequestData(req.body);
    const updated = await db.${modelNameLower}.update({
      where: { id },
      data: transformedData,
    });

    res.status(200).json({
      success: true,
      message: '${sanitizedModelName} updated successfully',
      data: updated
    });
  } catch (error: unknown) {
    console.error('Update ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      // Handle Prisma-specific errors
      if (error.message.includes('Unique constraint failed')) {
        return res.status(409).json({ 
          success: false, 
          message: 'A record with this data already exists',
          error: error.message 
        });
      }
      
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update ${sanitizedModelName}', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// PARTIAL UPDATE (PATCH)
export const patch${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID parameter is required' 
      });
    }

    // For PATCH, we only validate provided fields
    const providedFields = Object.keys(req.body);
    if (providedFields.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No fields provided for update' 
      });
    }

    // Check if record exists
    const existingRecord = await db.${modelNameLower}.findUnique({
      where: { id }
    });

    if (!existingRecord) {
      return res.status(404).json({ 
        success: false, 
        message: '${sanitizedModelName} not found' 
      });
    }

    const transformedData = transformRequestData(req.body);
    const updated = await db.${modelNameLower}.update({
      where: { id },
      data: transformedData,
    });

    res.status(200).json({
      success: true,
      message: '${sanitizedModelName} updated successfully',
      data: updated
    });
  } catch (error: unknown) {
    console.error('Patch ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update ${sanitizedModelName}', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// DELETE
export const delete${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID parameter is required' 
      });
    }

    // Check if record exists
    const existingRecord = await db.${modelNameLower}.findUnique({
      where: { id }
    });

    if (!existingRecord) {
      return res.status(404).json({ 
        success: false, 
        message: '${sanitizedModelName} not found' 
      });
    }

    await db.${modelNameLower}.delete({
      where: { id }
    });

    res.status(200).json({ 
      success: true, 
      message: '${sanitizedModelName} deleted successfully',
      data: { id }
    });
  } catch (error: unknown) {
    console.error('Delete ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      // Handle foreign key constraints
      if (error.message.includes('Foreign key constraint')) {
        return res.status(409).json({ 
          success: false, 
          message: 'Cannot delete ${sanitizedModelName} because it is referenced by other records',
          error: error.message 
        });
      }
      
      res.status(500).json({ 
        success: false, 
        message: 'Failed to delete ${sanitizedModelName}', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// LIST (GET ALL) with pagination and filtering
export const getAll${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      sortBy = 'createdAt', 
      sortOrder = 'desc',
      search,
      ...filters 
    } = req.query;

    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const skip = (pageNum - 1) * limitNum;

    // Build where clause for filtering
    const where: any = {};
    
    // Add search functionality (you can customize this based on your searchable fields)
    if (search) {
      // Add search logic for text fields
      const searchFields = ${JSON.stringify(
        MongoDBModel.properties
          .filter(prop => prop.type === 'String')
          .map(prop => prop.name)
      )};
      
      if (searchFields.length > 0) {
        where.OR = searchFields.map(field => ({
          [field]: {
            contains: search as string,
            mode: 'insensitive'
          }
        }));
      }
    }

    // Add other filters
    Object.keys(filters).forEach(key => {
      if (filters[key] !== undefined && filters[key] !== '') {
        where[key] = filters[key];
      }
    });

    // Execute queries
    const [items, totalCount] = await Promise.all([
      db.${modelNameLower}.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: {
          [sortBy as string]: sortOrder as 'asc' | 'desc'
        }
      }),
      db.${modelNameLower}.count({ where })
    ]);

    const totalPages = Math.ceil(totalCount / limitNum);

    res.status(200).json({
      success: true,
      message: '${sanitizedModelName} list retrieved successfully',
      data: items,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        limit: limitNum,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1
      }
    });
  } catch (error: unknown) {
    console.error('Get All ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to retrieve ${sanitizedModelName} list', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// BULK OPERATIONS

// Bulk Create
export const bulkCreate${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { items } = req.body;
    
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Items array is required and must not be empty' 
      });
    }

    // Validate all items
    const validationResults = items.map((item, index) => ({
      index,
      ...validateRequestBody(item)
    }));

    const invalidItems = validationResults.filter(result => !result.isValid);
    if (invalidItems.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed for some items', 
        errors: invalidItems 
      });
    }

    const transformedItems = items.map(item => transformRequestData(item));
    const result = await db.${modelNameLower}.createMany({
      data: transformedItems,
      skipDuplicates: true
    });

    res.status(201).json({
      success: true,
      message: \`\${result.count} ${sanitizedModelName} records created successfully\`,
      data: { count: result.count }
    });
  } catch (error: unknown) {
    console.error('Bulk Create ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create ${sanitizedModelName} records', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};

// Bulk Delete
export const bulkDelete${sanitizedModelName} = async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'IDs array is required and must not be empty' 
      });
    }

    const result = await db.${modelNameLower}.deleteMany({
      where: {
        id: {
          in: ids
        }
      }
    });

    res.status(200).json({
      success: true,
      message: \`\${result.count} ${sanitizedModelName} records deleted successfully\`,
      data: { count: result.count }
    });
  } catch (error: unknown) {
    console.error('Bulk Delete ${sanitizedModelName} error:', error);
    
    if (error instanceof Error) {
      res.status(500).json({ 
        success: false, 
        message: 'Failed to delete ${sanitizedModelName} records', 
        error: error.message 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'An unknown error occurred' 
      });
    }
  }
};
`;
};

// Example usage function
export function generateExampleCrud() {
  const exampleModel: MongoDBModel = {
    name: "User",
    properties: [
      {
        name: "name",
        type: "String",
        required: true,
        minLength: 2,
        maxLength: 50
      },
      {
        name: "email",
        type: "String",
        required: true,
        unique: true
      },
      {
        name: "age",
        type: "Number",
        required: false,
        min: 0,
        max: 120
      },
      {
        name: "isActive",
        type: "Boolean",
        required: false,
        default: true
      },
      {
        name: "role",
        type: "String",
        enum: ["ADMIN", "USER", "MODERATOR"],
        default: "USER"
      }
    ],
    options: {
      timestamps: true
    }
  };

  return generateCrudControllers(exampleModel);
}

// Test the example
console.log("Generated Prisma CRUD Controllers:");
console.log("=".repeat(50));
console.log(generateExampleCrud());