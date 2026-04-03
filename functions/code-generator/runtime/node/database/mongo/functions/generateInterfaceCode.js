"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateInterfaceCode = void 0;
var indent = function (level) { return "    ".repeat(level); };
var generateInterfacePropertyType = function (property, level) {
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
        return generateInterfacePropertyType(property, level);
    }
    else {
        return property.type.toLowerCase();
    }
};
var generateNestedSchema = function (schema, level) {
    if (level === void 0) { level = 2; }
    var result = "{\n";
    schema.forEach(function (prop, idx) {
        result += "".concat(indent(level)).concat(prop.name, ": {\n");
        result += "".concat(indent(level + 1), "type: ").concat(generateInterfacePropertyType(prop, level + 1), ",\n");
        result += "".concat(indent(level), "}").concat(idx < schema.length - 1 ? "," : "", "\n");
    });
    result += "".concat(indent(level - 1), "}");
    return result;
};
var generateInterfaceComment = function (prop) {
    var result = "// ".concat(prop.name, ": ").concat(prop.type);
    if (prop.required)
        result += " // required";
    if (prop.unique)
        result += " // unique";
    if (prop.enum)
        result += " // enum: ".concat(JSON.stringify(prop.enum));
    if (prop.min !== undefined)
        result += " // min: ".concat(prop.min);
    if (prop.max !== undefined)
        result += " // max: ".concat(prop.max);
    if (prop.match)
        result += " // match: ".concat(prop.match);
    if (prop.minLength)
        result += " // minLength: ".concat(prop.minLength);
    if (prop.maxLength)
        result += " // maxLength: ".concat(prop.maxLength);
    if (prop.default !== undefined)
        result += " // default: ".concat(prop.default);
    if (prop.index)
        result += " // index";
    return result;
};
var generateInterfaceCode = function (MongoDBModel) {
    return "import mongoose from \"mongoose\";\nexport interface ".concat(MongoDBModel.name, "I {\n").concat(MongoDBModel.properties
        .map(function (prop) {
        var result = "";
        result += "".concat(indent(1)).concat(prop.name, ": ");
        if (prop.isArray) {
            result += "[";
        }
        if (prop.type === "reference") {
            result += "mongoose.Schema.Types.ObjectId";
        }
        else if (prop.type === "Object" && prop.schema) {
            result += "".concat(generateNestedSchema(prop.schema, 2));
        }
        else {
            result += "".concat(prop.type.toLowerCase());
        }
        result += "".concat(prop.isArray ? "]" : "", ";");
        result += "".concat(generateInterfaceComment(prop));
        return result;
    })
        .join("\n"), "\n}\n");
};
exports.generateInterfaceCode = generateInterfaceCode;
