"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateModelCode = void 0;
var writeFiles_1 = require("../../../utility/writeFiles");
var indent = function (level) { return "    ".repeat(level); };
var generateNestedSchema = function (schema, level, isInterface) {
    if (level === void 0) { level = 2; }
    if (isInterface === void 0) { isInterface = false; }
    var result = "{\n";
    schema.forEach(function (prop, idx) {
        result += "".concat(indent(level)).concat(prop.name, ": {\n");
        result += "".concat(indent(level + 1), "type: ").concat(isInterface ? generateInterfacePropertyType(prop, level + 1) : generatePropertyType(prop, level + 1), ",\n");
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
var generateInterfacePropertyType = function (property, level) {
    if (level === void 0) { level = 2; }
    if (property.type === "reference") {
        return "mongoose.Schema.Types.ObjectId";
    }
    else if (property.type === "Object" && property.schema) {
        return generateNestedSchema(property.schema, level + 1, true);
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
var generateSchemaCode = function (model) {
    var code = "const ".concat(model.name, "Schema: mongoose.Schema<").concat(model.name, "I> = new mongoose.Schema<").concat(model.name, "I>({\n");
    code += generateSchemaFields(model.properties, 1);
    code += "\n}";
    code += ");\n";
    return code;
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
var generateInterfaceCode = function (model) {
    return "interface ".concat(model.name, "I {\n").concat(model.properties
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
            result += "".concat(generateNestedSchema(prop.schema, 2, true));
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
var generateImportsCode = function (model) {
    var references = new Set(model.properties
        .filter(function (p) { return p.type === "reference" && p.reference; })
        .map(function (p) { return p.reference; }));
    return Array.from(references)
        .map(function (ref) { return "import ".concat(ref, " from './").concat(ref, "';"); })
        .join("\n");
};
var generateModelCode = function (model) {
    var code = "import mongoose from 'mongoose';\n";
    code += generateImportsCode(model);
    code += "\n\n";
    code += generateInterfaceCode(model);
    code += "\n";
    code += generateSchemaCode(model);
    code += "\nexport default mongoose.model('".concat(model.name, "', ").concat(model.name, "Schema);");
    return code;
};
exports.generateModelCode = generateModelCode;
// Enhanced dummy models with complex data structures
var testcase = [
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
testcase.forEach(function (model) {
    (0, writeFiles_1.writeAndZipFile)(model.name, "./src/models", "ts", (0, exports.generateModelCode)(model));
    console.log("Generated model: ".concat(model.name));
    // Uncomment to see the generated code:
    // console.log(generateModelCode(model));
});
