"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCrudControllers = void 0;
var typeToTypeMap = {
    String: "string",
    Number: "number",
    Boolean: "boolean",
    Date: "object",
    Buffer: "object",
    Object: "object",
    ObjectId: "mongoose.Schema.Types.ObjectId",
    Array: "object",
};
var generateRequestValidation = function (MongoDBModel) {
    var res = "";
    res += "const validateRequestBody = (body: Request['body']) => {\n";
    res += "  const errors: Record<string, string> = {};\n";
    res += "  let isValid = true;\n";
    res += "  const requiredFields = [\n";
    MongoDBModel.properties.forEach(function (property) {
        if (property.required) {
            res += "    \"".concat(property.name, "\",\n");
        }
    });
    res += "  ];\n";
    res += "  requiredFields.forEach((field) => {\n";
    res += "    if (!body[field]) {\n";
    res += "      errors[field] = `${field} is required`;\n";
    res += "      isValid = false;\n";
    res += "    }\n";
    res += "  });\n\n";
    res += "  const valueToTypeMap = [\n";
    MongoDBModel.properties.forEach(function (property) {
        var jsType = property.type === "reference"
            ? "mongoose.Schema.Types.ObjectId"
            : typeToTypeMap[property.type] || property.type;
        res += "    { field: \"".concat(property.name, "\", type: \"").concat(jsType, "\", isArray: ").concat(property.isArray || false, " },\n");
    });
    res += "  ];\n\n";
    res += "  valueToTypeMap.forEach(({ field, type, isArray }) => {\n";
    res += "    if (type === \"mongoose.Schema.Types.ObjectId\") {\n";
    res += "      if (body[field] && !mongoose.Types.ObjectId.isValid(body[field])) {\n";
    res += "        errors[field] = `${field} must be a valid ObjectId`;\n";
    res += "        isValid = false;\n";
    res += "      }\n";
    res += "    } else if (body[field]) {\n";
    res += "      if (isArray) {\n";
    res += "        if (!Array.isArray(body[field])) {\n";
    res += "          errors[field] = `${field} must be an array`;\n";
    res += "          isValid = false;\n";
    res += "        }\n";
    res += "      } else if (typeof body[field] !== type) {\n";
    res += "        errors[field] = `${field} must be a ${type}`;\n";
    res += "        isValid = false;\n";
    res += "      }\n";
    res += "    }\n";
    res += "  });\n\n";
    res += "  return { isValid, errors };\n";
    res += "};\n\n";
    return res;
};
var generateCrudControllers = function (MongoDBModel) {
    var validationCode = generateRequestValidation(MongoDBModel);
    return "\nimport { Request, Response } from 'express';\nimport ".concat(MongoDBModel.name, " from '../models/").concat(MongoDBModel.name, "';\nimport mongoose from 'mongoose';\n\n").concat(validationCode, "\n\n// CREATE\nexport const create").concat(MongoDBModel.name, " = async (req: Request, res: Response) => {\n  try {\n    const { isValid, errors } = validateRequestBody(req.body);\n    if (!isValid) return res.status(400).json({ errors });\n\n    const new").concat(MongoDBModel.name, " = new ").concat(MongoDBModel.name, "(req.body);\n    const saved").concat(MongoDBModel.name, " = await new").concat(MongoDBModel.name, ".save();\n    res.status(201).json(saved").concat(MongoDBModel.name, ");\n  } catch (error) {\n    res.status(500).json({ message: error.message });\n  }\n};\n\n// READ (GET BY ID)\nexport const get").concat(MongoDBModel.name, " = async (req: Request, res: Response) => {\n  try {\n    const item = await ").concat(MongoDBModel.name, ".findById(req.params.id);\n    if (!item) return res.status(404).json({ message: '").concat(MongoDBModel.name, " not found' });\n    res.status(200).json(item);\n  } catch (error) {\n    res.status(500).json({ message: error.message });\n  }\n};\n\n// UPDATE\nexport const update").concat(MongoDBModel.name, " = async (req: Request, res: Response) => {\n  try {\n    const { isValid, errors } = validateRequestBody(req.body);\n    if (!isValid) return res.status(400).json({ errors });\n\n    const updated = await ").concat(MongoDBModel.name, ".findByIdAndUpdate(req.params.id, req.body, { new: true });\n    if (!updated) return res.status(404).json({ message: '").concat(MongoDBModel.name, " not found' });\n    res.status(200).json(updated);\n  } catch (error) {\n    res.status(500).json({ message: error.message });\n  }\n};\n\n// DELETE\nexport const delete").concat(MongoDBModel.name, " = async (req: Request, res: Response) => {\n  try {\n    const deleted = await ").concat(MongoDBModel.name, ".findByIdAndDelete(req.params.id);\n    if (!deleted) return res.status(404).json({ message: '").concat(MongoDBModel.name, " not found' });\n    res.status(200).json({ message: 'Deleted successfully' });\n  } catch (error) {\n    res.status(500).json({ message: error.message });\n  }\n};\n\n// LIST (GET ALL)\nexport const getAll").concat(MongoDBModel.name, " = async (_req: Request, res: Response) => {\n  try {\n    const items = await ").concat(MongoDBModel.name, ".find();\n    res.status(200).json(items);\n  } catch (error) {\n    res.status(500).json({ message: error.message });\n  }\n};\n");
};
exports.generateCrudControllers = generateCrudControllers;
