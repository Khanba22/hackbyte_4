"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var MongoDBCodeGenerator_1 = require("./classes/MongoDBCodeGenerator");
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
var mdbGenerator = new MongoDBCodeGenerator_1.MongoDBCodeGenerator();
mdbGenerator.generateSourceCode(testcase);
