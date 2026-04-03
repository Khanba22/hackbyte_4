"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCrudRoutes = void 0;
var generateCrudRoutes = function (MongoDBModel) {
    var res = "import express from 'express';\nconst router = express.Router();\nimport {create".concat(MongoDBModel.name, ", get").concat(MongoDBModel.name, ", update").concat(MongoDBModel.name, ", delete").concat(MongoDBModel.name, ", getAll").concat(MongoDBModel.name, "} from '../controllers/").concat(MongoDBModel.name, "';\n\n// Create\nrouter.post('/', create").concat(MongoDBModel.name, ");\n// Read\nrouter.get('/:id', get").concat(MongoDBModel.name, ");\nrouter.get('/', getAll").concat(MongoDBModel.name, ");\n// Update\nrouter.put('/:id', update").concat(MongoDBModel.name, ");\n// Delete\nrouter.delete('/:id', delete").concat(MongoDBModel.name, ");\nexport default router;\n    ");
    return res;
};
exports.generateCrudRoutes = generateCrudRoutes;
