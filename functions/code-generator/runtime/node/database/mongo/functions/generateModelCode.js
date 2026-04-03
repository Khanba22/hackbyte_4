"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateModelCode = void 0;
var indent = function (level) { return "    ".repeat(level); };
var generateNestedSchema = function (schema, level) {
    if (level === void 0) { level = 2; }
    var result = "{\n";
    schema.forEach(function (prop, idx) {
        result += "".concat(indent(level)).concat(prop.name, ": {\n");
        result += "".concat(indent(level + 1), "type: ").concat(generatePropertyType(prop, level + 1), ",\n");
        result += addValidators(prop, level + 1);
        result += "".concat(indent(level), "}").concat(idx < schema.length - 1 ? "," : "", "\n");
    });
    result += "".concat(indent(level - 1), "}");
    return result;
};
var generatePropertyType = function (property, level) {
    if (level === void 0) { level = 2; }
    if (property.type === "reference") {
        return "mongoose.Schema.Types.ObjectId";
    }
    else if (property.type === "Object" && property.schema) {
        return generateNestedSchema(property.schema, level + 1);
    }
    else if (property.type.endsWith("[]") && !property.isArray) {
        property.isArray = true;
        property.type = property.type.slice(0, -2);
        return generatePropertyType(property, level);
    }
    else {
        return property.type;
    }
};
var addValidators = function (property, level) {
    if (level === void 0) { level = 2; }
    var result = "";
    if (property.required)
        result += "".concat(indent(level), "required: true,\n");
    if (property.unique)
        result += "".concat(indent(level), "unique: true,\n");
    if (property.enum)
        result += "".concat(indent(level), "enum: ").concat(JSON.stringify(property.enum), ",\n");
    if (property.min !== undefined)
        result += "".concat(indent(level), "min: ").concat(property.min, ",\n");
    if (property.max !== undefined)
        result += "".concat(indent(level), "max: ").concat(property.max, ",\n");
    if (property.match)
        result += "".concat(indent(level), "match: ").concat(property.match, ",\n");
    if (property.minLength)
        result += "".concat(indent(level), "minLength: ").concat(property.minLength, ",\n");
    if (property.maxLength)
        result += "".concat(indent(level), "maxLength: ").concat(property.maxLength, ",\n");
    if (property.default !== undefined) {
        var val = typeof property.default === "string"
            ? "'".concat(property.default, "'")
            : property.default;
        result += "".concat(indent(level), "default: ").concat(val, ",\n");
    }
    if (property.index)
        result += "".concat(indent(level), "index: true,\n");
    return result;
};
var generateSchemaFields = function (properties, level) {
    if (level === void 0) { level = 1; }
    return properties
        .map(function (property) {
        var indentLevel = indent(level);
        var field = "".concat(indentLevel).concat(property.name, ": ");
        if (property.isArray) {
            field += "[\n".concat(indent(level + 1), "{\n");
            if (property.type === "reference") {
                field += "".concat(indent(level + 2), "type: mongoose.Schema.Types.ObjectId,\n").concat(indent(level + 2), "ref: ").concat(property.reference, ",\n");
            }
            else if (property.type === "Object" && property.schema) {
                field += "".concat(indent(level + 2), "type: ").concat(generateNestedSchema(property.schema, level + 2), ",\n");
            }
            else {
                field += "".concat(indent(level + 2), "type: ").concat(property.type, ",\n");
            }
            field += addValidators(property, level + 2);
            field += "".concat(indent(level + 1), "}\n").concat(indentLevel, "]");
        }
        else {
            field += "{\n";
            if (property.type === "reference") {
                field += "".concat(indent(level + 1), "type: mongoose.Schema.Types.ObjectId,\n").concat(indent(level + 1), "ref: ").concat(property.reference, ",\n");
            }
            else if (property.type === "Object" && property.schema) {
                field += "".concat(indent(level + 1), "type: ").concat(generateNestedSchema(property.schema, level + 1), ",\n");
            }
            else {
                field += "".concat(indent(level + 1), "type: ").concat(property.type, ",\n");
            }
            field += addValidators(property, level + 1);
            field += "".concat(indentLevel, "}");
        }
        return field;
    })
        .join(",\n");
};
var generateSchemaCode = function (MongoDBModel) {
    var code = "const ".concat(MongoDBModel.name, "Schema: mongoose.Schema<").concat(MongoDBModel.name, "I> = new mongoose.Schema<").concat(MongoDBModel.name, "I>({\n");
    code += generateSchemaFields(MongoDBModel.properties, 1);
    code += "\n}";
    code += ");\n";
    return code;
};
var generateImportsCode = function (MongoDBModel) {
    var references = new Set(MongoDBModel.properties
        .filter(function (p) { return p.type === "reference" && p.reference; })
        .map(function (p) { return p.reference; }));
    return Array.from(references)
        .map(function (ref) { return "import ".concat(ref, " from './").concat(ref, "';"); })
        .join("\n");
};
var generateModelCode = function (MongoDBModel) {
    var code = "import mongoose from 'mongoose';\n\nimport { ".concat(MongoDBModel.name, "I } from '../interfaces/").concat(MongoDBModel.name, "';\n");
    code += generateImportsCode(MongoDBModel);
    code += "\n\n";
    code += "\n";
    code += generateSchemaCode(MongoDBModel);
    code += "\nexport default mongoose.MongoDBModel('".concat(MongoDBModel.name, "', ").concat(MongoDBModel.name, "Schema);");
    return code;
};
exports.generateModelCode = generateModelCode;
// Enhanced dummy models with complex data structures
