import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import { sanitizeName, sanitizeCrudName } from "../../utils/sanitizeNames";
import CodeFactory from "./CodeFactory";
import { Model } from "../../interfaces/Model";


class ControllerFactory extends CodeFactory {
  private generateCreateController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    
    // Check if model has file fields
    const hasFileFields = model.properties.some(prop => prop.type === 'File');
    const fileHandlingCode = hasFileFields ? `
    // Handle file uploads - files are already processed by middleware and added to req.body
    const fileFields = ${JSON.stringify(model.properties.filter(prop => prop.type === 'File').map(prop => prop.name))};
    const processedData = { ...req.body };
    
    // Ensure file fields are properly handled
    for (const field of fileFields) {
      if (req.body[field] && typeof req.body[field] === 'string') {
        processedData[field] = req.body[field];
      }
    }` : 'const processedData = req.body;';
    
    return `// CREATE\nexport const create${sanitizedModelName} = async (req: Request, res: Response) => {\n  try {\n    ${fileHandlingCode}\n    \n    const new${sanitizedModelName} = await db.${modelNameLower}.create({\n      data: processedData,\n    });\n    res.status(201).json({\n      success: true,\n      message: '${sanitizedModelName} created successfully',\n      data: new${sanitizedModelName}\n    });\n  } catch (error: unknown) {\n    console.error('Create ${sanitizedModelName} error:', error);\n    if (error instanceof Error) {\n      if (error.message.includes('Unique constraint failed')) {\n        res.status(409).json({ success: false, message: 'A record with this data already exists', error: error.message });\n        return;\n      }\n      res.status(500).json({ success: false, message: 'Failed to create ${sanitizedModelName}', error: error.message });\n    } else {\n      res.status(500).json({ success: false, message: 'An unknown error occurred' });\n    }\n  }\n};\n`;
  };

  private generateGetByIdController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// READ (GET BY ID)\nexport const get${sanitizedModelName} = async (req: Request, res: Response) => {\n  try {\n    const { id } = req.params;\n    if (!id) {\n      res.status(400).json({ success: false, message: 'ID parameter is required' });\n      return;\n    }\n    const item = await db.${modelNameLower}.findUnique({ where: { id }, });\n    if (!item) {\n      res.status(404).json({ success: false, message: '${sanitizedModelName} not found' });\n      return;\n    }\n    res.status(200).json({ success: true, message: '${sanitizedModelName} retrieved successfully', data: item });\n  } catch (error: unknown) {\n    console.error('Get ${sanitizedModelName} error:', error);\n    if (error instanceof Error) {\n      res.status(500).json({ success: false, message: 'Failed to retrieve ${sanitizedModelName}', error: error.message });\n    } else {\n      res.status(500).json({ success: false, message: 'An unknown error occurred' });\n    }\n  }\n};\n`;
  };

  private generateUpdateController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// UPDATE\nexport const update${sanitizedModelName} = async (req: Request, res: Response) => {\n  try {\n    const { id } = req.params;\n    if (!id) {\n      res.status(400).json({ success: false, message: 'ID parameter is required' });\n      return;\n    }\n    const existingRecord = await db.${modelNameLower}.findUnique({ where: { id } });\n    if (!existingRecord) {\n      res.status(404).json({ success: false, message: '${sanitizedModelName} not found' });\n      return;\n    }\n    const updated = await db.${modelNameLower}.update({ where: { id }, data: req.body, });\n    res.status(200).json({ success: true, message: '${sanitizedModelName} updated successfully', data: updated });\n  } catch (error: unknown) {\n    console.error('Update ${sanitizedModelName} error:', error);\n    if (error instanceof Error) {\n      if (error.message.includes('Unique constraint failed')) {\n        res.status(409).json({ success: false, message: 'A record with this data already exists', error: error.message });\n        return;\n      }\n      res.status(500).json({ success: false, message: 'Failed to update ${sanitizedModelName}', error: error.message });\n    } else {\n      res.status(500).json({ success: false, message: 'An unknown error occurred' });\n    }\n  }\n};\n`;
  };

  private generatePatchController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// PARTIAL UPDATE (PATCH)\nexport const patch${sanitizedModelName} = async (req: Request, res: Response) => {\n  try {\n    const { id } = req.params;\n    if (!id) {\n      res.status(400).json({ success: false, message: 'ID parameter is required' });\n      return;\n    }\n    const existingRecord = await db.${modelNameLower}.findUnique({ where: { id } });\n    if (!existingRecord) {\n      res.status(404).json({ success: false, message: '${sanitizedModelName} not found' });\n      return;\n    }\n    const updated = await db.${modelNameLower}.update({ where: { id }, data: req.body, });\n    res.status(200).json({ success: true, message: '${sanitizedModelName} updated successfully', data: updated });\n  } catch (error: unknown) {\n    console.error('Patch ${sanitizedModelName} error:', error);\n    if (error instanceof Error) {\n      if (error.message.includes('Unique constraint failed')) {\n        res.status(409).json({ success: false, message: 'A record with this data already exists', error: error.message });\n        return;\n      }\n      res.status(500).json({ success: false, message: 'Failed to update ${sanitizedModelName}', error: error.message });\n    } else {\n      res.status(500).json({ success: false, message: 'An unknown error occurred' });\n    }\n  }\n};\n`;
  };

  private generateGetAllController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// GET ALL\nexport const getAll${sanitizedModelName}s = async (req: Request, res: Response) => {\n  try {\n    const items = await db.${modelNameLower}.findMany();\n    res.status(200).json({ success: true, message: 'All ${sanitizedModelName}s retrieved successfully', data: items });\n  } catch (error: unknown) {\n    console.error('Get all ${sanitizedModelName}s error:', error);\n    res.status(500).json({ success: false, message: 'Failed to retrieve ${sanitizedModelName}s', error: error instanceof Error ? error.message : undefined });\n  }\n};\n`;
  };

  private generateGetByFilterController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// GET BY FILTER\nexport const get${sanitizedModelName}ByFilter = async (req: Request, res: Response) => {\n  try {\n    const filters = req.query;\n    const items = await db.${modelNameLower}.findMany({ where: filters });\n    res.status(200).json({ success: true, message: '${sanitizedModelName}s retrieved by filter', data: items });\n  } catch (error: unknown) {\n    console.error('Get ${sanitizedModelName} by filter error:', error);\n    res.status(500).json({ success: false, message: 'Failed to retrieve ${sanitizedModelName}s by filter', error: error instanceof Error ? error.message : undefined });\n  }\n};\n`;
  };

  private generateDeleteController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// DELETE\nexport const delete${sanitizedModelName} = async (req: Request, res: Response) => {\n  try {\n    const { id } = req.params;\n    if (!id) {\n      res.status(400).json({ success: false, message: 'ID parameter is required' });\n      return;\n    }\n    const deleted = await db.${modelNameLower}.delete({ where: { id } });\n    res.status(200).json({ success: true, message: '${sanitizedModelName} deleted successfully', data: deleted });\n  } catch (error: unknown) {\n    console.error('Delete ${sanitizedModelName} error:', error);\n    res.status(500).json({ success: false, message: 'Failed to delete ${sanitizedModelName}', error: error instanceof Error ? error.message : undefined });\n  }\n};\n`;
  };

  private generateBulkCreateController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// BULK CREATE\nexport const bulkCreate${sanitizedModelName}s = async (req: Request, res: Response) => {\n  try {\n    const data = req.body;\n    if (!Array.isArray(data)) {\n      res.status(400).json({ success: false, message: 'Request body must be an array of objects' });\n      return;\n    }\n    const inserted = await db.${modelNameLower}.createMany({ data });\n    res.status(201).json({ success: true, message: 'Bulk create successful', data: inserted });\n  } catch (error: unknown) {\n    console.error('Bulk create ${sanitizedModelName}s error:', error);\n    res.status(500).json({ success: false, message: 'Failed to bulk create ${sanitizedModelName}s', error: error instanceof Error ? error.message : undefined });\n  }\n};\n`;
  };

  private generateBulkDeleteController = (model: Model): string => {
    const sanitizedModelName = sanitizeName(model.name).replace(/^[a-z]/, (match) => match.toUpperCase());
    const crudModelName = sanitizeCrudName(model.name);
    const modelNameLower = crudModelName;
    return `// BULK DELETE\nexport const bulkDelete${sanitizedModelName}s = async (req: Request, res: Response) => {\n  try {\n    const { ids } = req.body;\n    if (!Array.isArray(ids) || ids.length === 0) {\n      res.status(400).json({ success: false, message: 'Request body must contain an array of ids' });\n      return;\n    }\n    const deleted = await db.${modelNameLower}.deleteMany({ where: { id: { in: ids } } });\n    res.status(200).json({ success: true, message: 'Bulk delete successful', data: deleted });\n  } catch (error: unknown) {\n    console.error('Bulk delete ${sanitizedModelName}s error:', error);\n    res.status(500).json({ success: false, message: 'Failed to bulk delete ${sanitizedModelName}s', error: error instanceof Error ? error.message : undefined });\n  }\n};\n`;
  };

  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];
    for (const model of this.models) {
      const imports = `import { Request, Response } from 'express';\nimport db from "../lib/db";\n`;
      const code = [
        imports,
        this.generateCreateController(model),
        this.generateGetByIdController(model),
        this.generateUpdateController(model),
        this.generatePatchController(model),
        this.generateGetAllController(model),
        this.generateGetByFilterController(model),
        this.generateDeleteController(model),
        this.generateBulkCreateController(model),
        this.generateBulkDeleteController(model),
      ].join("\n\n");
      const fileName = `${model.name}.controller.ts`;
      codeDataArr.push({ code, fileName });
    }
    return codeDataArr;
  }
}

export default ControllerFactory;
