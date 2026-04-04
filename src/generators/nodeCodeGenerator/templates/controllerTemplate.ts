import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

/**
 * Converts model name to Prisma client format (camelCase)
 * Prisma client uses camelCase: ConversationParticipant -> conversationParticipant
 */
function toPrismaClientName(modelName: string): string {
  if (!modelName) return '';
  // Convert PascalCase to camelCase: first letter lowercase, rest preserved
  return modelName.charAt(0).toLowerCase() + modelName.slice(1);
}

export function controllerTemplate({ model, className, metaData }: { model: ModelInterface; className: string; metaData?: any }): string {
  // Use the original model name, converted to camelCase for Prisma client access
  const modelNameLower = toPrismaClientName(model.name);
  const interfaceImport = `import type { ${model.name}Interface } from '@/src/interfaces/${model.name}.interface';`;

  // Field mapping for foreign keys
  const referenceFields = model.properties.filter(p => p.type === ModelPropertyType.Reference);
  const fieldMapping = referenceFields.map(f => {
    return `{camelCase: '${f.name}', prismaField: '${f.name}_fk'}`
  }).join(',\n    ');

  // Allowed specific filters - whitelist from model properties
  const allowedFilterFields = model.properties.map(p => `'${p.name}'`).join(', ');

  // Field Type Map for coercion
  const typeMapping = model.properties.map(p => {
    return `'${p.name}': '${p.type}'`
  }).join(',\n  ');

  // Check if RBAC is enabled
  const rbacEnabled = metaData?.rbac?.enabled || false;
  const rbacImport = rbacEnabled ? `import { filterKeysByRole, RBACRequest } from "@/src/middlewares/rbacKeyFilterMiddleware";` : '';

  return `import { Request, Response } from 'express';
import db from "@/src/lib/db";
import { Prisma } from "@/src/prisma/generated/prisma/client";
import { handlePrismaError } from "@/src/utils/prismaErrorHandler";
${interfaceImport}
${rbacImport}

import logger from "@/src/utils/logger";

/**
 * Mappings for Reference fields
 */
const FIELD_MAPPINGS: Array<{camelCase: string; prismaField: string}> = [
  ${fieldMapping}
];

/**
 * Type mappings for coercion
 */
const TYPE_MAPPINGS: Record<string, string> = {
  ${typeMapping}
};

/**
 * Allowed fields whitelist - only model properties are allowed
 */
const ALLOWED_FIELDS = new Set([${allowedFilterFields}]);

/**
 * Maps request payload to Prisma schema fields.
 * Handles foreign key renaming (camelCase -> snake_case_fk)
 * and type coercion for query parameters.
 * Only processes fields that exist in the model schema (whitelist).
 */
function mapPayload(payload: any): any {
  if (!payload) return {};
  const processed: any = {};
  
  for (const [key, value] of Object.entries(payload)) {
    // Sanitization: Only process fields that are in the model schema
    if (!ALLOWED_FIELDS.has(key)) continue;
    if (value === undefined || value === null) continue;
    
    const mapping = FIELD_MAPPINGS.find(m => m.camelCase === key);
    const targetKey = mapping ? mapping.prismaField : key;
    const type = TYPE_MAPPINGS[key];
    
    let finalValue = value;

    // Type Coercion Logic
    if (mapping) {
        // FK logic (always Int)
        if (typeof value === 'string' && !isNaN(Number(value))) {
             finalValue = parseInt(value, 10);
        }
    } else if (type === 'Number') {
         if (typeof value === 'string') {
             const num = Number(value);
             if (!isNaN(num)) finalValue = num;
         }
    } else if (type === 'Boolean') {
         if (value === 'true' || value === '1') finalValue = true;
         if (value === 'false' || value === '0') finalValue = false;
    }
    
    processed[targetKey] = finalValue;
  }
  
  return processed;
}

// CREATE
export const create${className} = async (req: Request, res: Response) => {
// ... rest of file (unchanged logic, just context for mapPayload) ...
  try {
    const payload = req.body as ${model.name}Interface;
    const data = mapPayload(payload);
    
    const created = await db.${modelNameLower}.create({ data });
    
    ${rbacEnabled ? `// Filter response keys based on RBAC
    const rbacReq = req as RBACRequest;
    const filteredData = rbacReq.restrictedKeys 
      ? filterKeysByRole(created, '${model.name}', rbacReq.restrictedKeys)
      : created;
    res.status(201).json({ success: true, message: '${className} created successfully', data: filteredData });` : `res.status(201).json({ success: true, message: '${className} created successfully', data: created });`}
  } catch (error: unknown) {
    handlePrismaError(error, res, 'create', '${className}');
  }
};

// READ (GET BY ID)
export const get${className} = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ success: false, message: 'Invalid ID format' }); return; }
    
    const item = await db.${modelNameLower}.findUnique({ where: { id } });
    
    if (!item) { res.status(404).json({ success: false, message: '${className} not found' }); return; }
    ${rbacEnabled ? `// Filter response keys based on RBAC
    const rbacReq = req as RBACRequest;
    const filteredData = rbacReq.restrictedKeys 
      ? filterKeysByRole(item, '${model.name}', rbacReq.restrictedKeys)
      : item;
    res.status(200).json({ success: true, message: '${className} retrieved successfully', data: filteredData });` : `res.status(200).json({ success: true, message: '${className} retrieved successfully', data: item });`}
  } catch (error: unknown) {
    handlePrismaError(error, res, 'retrieve', '${className}');
  }
};

// UPDATE (PUT - Full Replacement)
export const update${className} = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ success: false, message: 'Invalid ID format' }); return; }
    
    const payload = req.body as ${model.name}Interface;
    const data = mapPayload(payload);

    const updated = await db.${modelNameLower}.update({ where: { id }, data });
    ${rbacEnabled ? `// Filter response keys based on RBAC
    const rbacReq = req as RBACRequest;
    const filteredData = rbacReq.restrictedKeys 
      ? filterKeysByRole(updated, '${model.name}', rbacReq.restrictedKeys)
      : updated;
    res.status(200).json({ success: true, message: '${className} updated successfully', data: filteredData });` : `res.status(200).json({ success: true, message: '${className} updated successfully', data: updated });`}
  } catch (error: unknown) {
    handlePrismaError(error, res, 'update', '${className}');
  }
};

// PATCH (Partial Update)
export const patch${className} = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ success: false, message: 'Invalid ID format' }); return; }
    
    const payload = req.body as Partial<${model.name}Interface>;
    const data = mapPayload(payload);

    const updated = await db.${modelNameLower}.update({ where: { id }, data });
    ${rbacEnabled ? `// Filter response keys based on RBAC
    const rbacReq = req as RBACRequest;
    const filteredData = rbacReq.restrictedKeys 
      ? filterKeysByRole(updated, '${model.name}', rbacReq.restrictedKeys)
      : updated;
    res.status(200).json({ success: true, message: '${className} updated successfully', data: filteredData });` : `res.status(200).json({ success: true, message: '${className} updated successfully', data: updated });`}
  } catch (error: unknown) {
    handlePrismaError(error, res, 'update', '${className}');
  }
};

// GET ALL
export const getAll${className}s = async (req: Request, res: Response) => {
  try {
    const {
      page = "1",
      limit = "10",
      include: includeParam,
      ...rawFilters
    } = req.query as Record<string, string>;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Secure Filtering
    const allowedFields = [${allowedFilterFields}];
    const where: any = {};
    const processedFilters = mapPayload(rawFilters);
    
    for (const key of allowedFields) {
        if (rawFilters[key] !== undefined) {
             const mapping = FIELD_MAPPINGS.find(m => m.camelCase === key);
             const targetKey = mapping ? mapping.prismaField : key;
             
             if (processedFilters[targetKey] !== undefined) {
                 where[targetKey] = processedFilters[targetKey];
             }
        }
    }

    // Handle Includes
    const include: Record<string, boolean> = {};
    if (includeParam && typeof includeParam === 'string') {
      includeParam.split(",").forEach((rel) => {
        const safeRel = rel.trim().replace(/[^a-zA-Z0-9_]/g, '');
        if (safeRel) include[safeRel] = true;
      });
    }

    // Build query options conditionally to avoid TypeScript errors with Prisma's strict typing
    const queryOptions: any = {
      where,
      skip,
      take: limitNum
    };

    if (Object.keys(include).length > 0) {
      queryOptions.include = include;
    }

    const items = await db.${modelNameLower}.findMany(queryOptions);

    ${rbacEnabled ? `// Filter response keys based on RBAC
    const rbacReq = req as RBACRequest;
    const filteredData = rbacReq.restrictedKeys 
      ? items.map((item: any) => filterKeysByRole(item, '${model.name}', rbacReq.restrictedKeys))
      : items;
    res.status(200).json({
      success: true,
      message: "${className}s retrieved successfully",
      data: filteredData
    });` : `res.status(200).json({
      success: true,
      message: "${className}s retrieved successfully",
      data: items
    });`}
  } catch (error: unknown) {
    handlePrismaError(error, res, 'retrieve', '${className}s');
  }
};

// DELETE
export const delete${className} = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ success: false, message: 'Invalid ID format' }); return; }
    
    const deleted = await db.${modelNameLower}.delete({ where: { id } });
    ${rbacEnabled ? `// Filter response keys based on RBAC
    const rbacReq = req as RBACRequest;
    const filteredData = rbacReq.restrictedKeys 
      ? filterKeysByRole(deleted, '${model.name}', rbacReq.restrictedKeys)
      : deleted;
    res.status(200).json({ success: true, message: '${className} deleted successfully', data: filteredData });` : `res.status(200).json({ success: true, message: '${className} deleted successfully', data: deleted });`}
  } catch (error: unknown) {
    handlePrismaError(error, res, 'delete', '${className}');
  }
};

// BULK CREATE
export const bulkCreate${className}s = async (req: Request, res: Response) => {
  try {
    const data = req.body as ${model.name}Interface[];
    if (!Array.isArray(data) || data.length === 0) { 
        res.status(400).json({ success: false, message: 'Request body must be an array' }); 
        return; 
    }
    
    const preparedData = data.map((item: any) => mapPayload(item));
    const inserted = await db.${modelNameLower}.createMany({ data: preparedData });
    res.status(201).json({ success: true, message: 'Bulk create successful', data: inserted });
  } catch (error: unknown) {
    handlePrismaError(error, res, 'bulk create', '${className}s');
  }
};

// BULK DELETE
export const bulkDelete${className}s = async (req: Request, res: Response) => {
  try {
    const { ids } = req.body as { ids: number[] };
    if (!Array.isArray(ids) || ids.length === 0) { 
        res.status(400).json({ success: false, message: 'ids must be non-empty array' }); 
        return; 
    }
    
    const deleted = await db.${modelNameLower}.deleteMany({ where: { id: { in: ids } } });
    res.status(200).json({ success: true, message: 'Bulk delete successful', data: deleted });
  } catch (error: unknown) {
    handlePrismaError(error, res, 'bulk delete', '${className}s');
  }
};
`;
}

