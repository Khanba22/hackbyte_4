/**
 * Backend Command JSON Schema
 * Defines the schema for AI-generated backend commands
 * This schema is used to validate AI outputs and guide the LLM
 */

/**
 * JSON Schema for the AI response
 * This is passed to the AI to ensure structured output
 */
export const backendCommandResponseSchema = {
    type: "object",
    properties: {
        mode: {
            type: "string",
            enum: ["modify", "query"],
            description: "Whether the response modifies state ('modify') or just answers a question ('query')"
        },
        explanation: {
            type: "string",
            description: "Human-readable explanation of what will be done or answer to the query"
        },
        commands: {
            type: "array",
            description: "Array of commands to execute. Empty for 'query' mode.",
            items: {
                type: "object",
                properties: {
                    action: {
                        type: "string",
                        enum: [
                            // Service commands
                            "addService",
                            "updateService",
                            "removeService",
                            "addMethod",
                            "updateMethod",
                            "removeMethod",
                            // Middleware commands
                            "addMiddleware",
                            "updateMiddleware",
                            "removeMiddleware",
                            // Endpoint commands
                            "addEndpoint",
                            "updateEndpoint",
                            "removeEndpoint",
                            "attachMiddleware",
                            "attachService",
                            "attachFunction",
                            // Function commands
                            "addFunction",
                            "updateFunction",
                            "removeFunction",
                            // Dependency commands
                            "addDependency",
                            "removeDependency"
                        ],
                        description: "The action to perform"
                    },
                    target: {
                        type: "object",
                        description: "Target entity for the command",
                        properties: {
                            service: {
                                type: "string",
                                description: "Service ID for service operations"
                            },
                            middleware: {
                                type: "string",
                                description: "Middleware ID for middleware operations"
                            },
                            endpoint: {
                                type: "object",
                                description: "Endpoint identification",
                                properties: {
                                    name: { type: "string", description: "Endpoint ID/name" },
                                    method: { type: "string", description: "HTTP method" },
                                    path: { type: "string", description: "Endpoint path" }
                                }
                            },
                            functionId: {
                                type: "string",
                                description: "Function ID for function operations"
                            },
                            method: {
                                type: "string",
                                description: "Method ID for method operations within a service"
                            },
                            model: {
                                type: "string",
                                description: "Model ID for model references"
                            }
                        }
                    },
                    data: {
                        type: "object",
                        description: "Data payload for the command",
                        properties: {
                            service: {
                                type: "object",
                                description: "Service data for add/update operations. DO NOT provide 'id' for new entities - system auto-generates it. REQUIRED FIELDS: serviceName",
                                required: ["serviceName"],
                                properties: {
                                    id: { type: "string", description: "OPTIONAL for new entities (system auto-generates). Required only for update/remove operations" },
                                    serviceName: {
                                        type: "string",
                                        description: "REQUIRED. The name of the service (e.g., 'OrderService', 'PaymentService', 'EmailService'). Use PascalCase naming convention."
                                    },
                                    description: {
                                        type: "string",
                                        description: "Optional. Description of what the service does"
                                    },
                                    dataMembers: {
                                        type: "object",
                                        properties: {
                                            exampleProperty: {
                                                type: "string",
                                                description: "Example property - any property name and type is allowed"
                                            }
                                        },
                                        additionalProperties: true,
                                        description: "Service data members/properties as key-value pairs (e.g., { apiKey: 'string', timeout: 'number' })"
                                    },
                                    functionIds: { type: "array", items: { type: "string" } },
                                    dependencies: {
                                        type: "object",
                                        properties: {
                                            packages: {
                                                type: "array",
                                                items: {
                                                    type: "object",
                                                    properties: {
                                                        name: { type: "string" },
                                                        version: { type: "string" }
                                                    }
                                                }
                                            },
                                            services: {
                                                type: "array",
                                                items: { type: "string" }
                                            },
                                            models: {
                                                type: "array",
                                                items: { type: "string" }
                                            },
                                            externalApis: {
                                                type: "array",
                                                items: {
                                                    type: "object",
                                                    properties: {
                                                        name: { type: "string" },
                                                        baseUrl: { type: "string" },
                                                        description: { type: "string" }
                                                    }
                                                }
                                            }
                                        },
                                        additionalProperties: false
                                    },
                                    isSingleton: { type: "boolean" },
                                    initialization: { type: "string" }
                                }
                            },
                            middleware: {
                                type: "object",
                                description: "Middleware data for add/update operations. DO NOT provide 'id' for new entities - system auto-generates it. REQUIRED FIELDS: middlewareName, middlewareType",
                                required: ["middlewareName", "middlewareType"],
                                properties: {
                                    id: { type: "string", description: "OPTIONAL for new entities (system auto-generates). Required only for update/remove operations" },
                                    middlewareName: {
                                        type: "string",
                                        description: "REQUIRED. The name of the middleware (e.g., 'AuthMiddleware', 'RateLimiter', 'ValidationMiddleware'). Use PascalCase naming convention."
                                    },
                                    middlewareType: {
                                        type: "string",
                                        enum: ["authentication", "authorization", "validation", "rate_limiting", "logging", "error_handling", "cors", "compression", "custom"],
                                        description: "REQUIRED. Type of middleware. Choose based on purpose: authentication → 'authentication', validation → 'validation', rate limiting → 'rate_limiting', etc."
                                    },
                                    description: { type: "string" },
                                    successResponses: {
                                        type: "array",
                                        items: {
                                            type: "object",
                                            properties: {
                                                statusCode: { type: "number" },
                                                message: { type: "string" }
                                            }
                                        }
                                    },
                                    failedResponses: {
                                        type: "array",
                                        items: {
                                            type: "object",
                                            properties: {
                                                statusCode: { type: "number" },
                                                message: { type: "string" }
                                            }
                                        }
                                    },
                                    implementationSteps: { type: "array", items: { type: "string" } },
                                    config: {
                                        type: "object",
                                        properties: {
                                            exampleConfig: {
                                                type: "string",
                                                description: "Example config property - any property name and type is allowed"
                                            }
                                        },
                                        additionalProperties: true,
                                        description: "Middleware configuration options as key-value pairs (e.g., { windowMs: 60000, maxRequests: 100 })"
                                    },
                                    enabled: { type: "boolean" },
                                    order: { type: "number" }
                                }
                            },
                            endpoint: {
                                type: "object",
                                description: "Endpoint data for add/update operations. DO NOT provide 'id' for new endpoints - system auto-generates it. REQUIRED FIELDS: method, path, name",
                                required: ["method", "path", "name"],
                                properties: {
                                    id: { type: "string", description: "OPTIONAL for new endpoints (system auto-generates). Required only for update/remove operations" },
                                    method: {
                                        type: "string",
                                        enum: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
                                        description: "REQUIRED. HTTP method for the endpoint. Must be one of: GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD. Infer from user intent: 'fetch/get/retrieve' → GET, 'create/add/post' → POST, 'update/modify/edit' → PUT/PATCH, 'delete/remove' → DELETE"
                                    },
                                    path: {
                                        type: "string",
                                        description: "REQUIRED. API path starting with '/api/'. Examples: '/api/orders', '/api/users/:id', '/api/products/category/:categoryName'. Use path parameters (:paramName) for dynamic segments."
                                    },
                                    name: {
                                        type: "string",
                                        description: "REQUIRED. Human-readable name for the endpoint. Examples: 'Create Order', 'Get User by ID', 'Get Products by Category'. This name is used for cross-references in batch commands."
                                    },
                                    description: {
                                        type: "string",
                                        description: "Optional. Description of what the endpoint does"
                                    },
                                    accessLevel: {
                                        type: "string",
                                        enum: ["public", "private", "protected"],
                                        description: "Optional. Defaults to 'public'. Use 'protected' for authenticated endpoints, 'private' for admin-only"
                                    },
                                    requiresAuth: {
                                        type: "boolean",
                                        description: "Optional. Defaults to false. Set to true if authentication is required"
                                    },
                                    enabled: {
                                        type: "boolean",
                                        description: "Optional. Defaults to true. Set to false to disable the endpoint"
                                    },
                                    middlewareIds: {
                                        type: "array",
                                        items: { type: "string" },
                                        description: "Optional. Array of middleware IDs to attach. Use IDs from AVAILABLE ENTITY IDs section"
                                    },
                                    modelsRequired: {
                                        type: "array",
                                        items: { type: "string" },
                                        description: "RECOMMENDED. Array of model IDs that this endpoint works with. Infer from endpoint name/path (e.g., 'Get Products' → Product model, '/api/users' → User model). Use exact model IDs from AVAILABLE ENTITY IDs section. This creates model-to-endpoint edges in the UI."
                                    },
                                    tags: {
                                        type: "array",
                                        items: { type: "string" },
                                        description: "Optional. Array of tags for API documentation (e.g., ['products', 'category'])"
                                    }
                                }
                            },
                            middlewareId: {
                                type: "string",
                                description: "Middleware ID for attach operations"
                            },
                            serviceId: {
                                type: "string",
                                description: "Service ID for attach operations"
                            },
                            functionId: {
                                type: "string",
                                description: "Function ID for attach operations"
                            },
                            updates: {
                                type: "object",
                                properties: {
                                    exampleField: {
                                        type: "string",
                                        description: "Example update field - any property name and type is allowed"
                                    }
                                },
                                additionalProperties: true,
                                description: "Partial updates for update operations as key-value pairs (e.g., { description: 'new description', enabled: true })"
                            }
                        }
                    },
                    functionObject: {
                        type: "object",
                        description: "Full function object for addMethod/addFunction. DO NOT provide 'id' for new functions - system auto-generates it",
                        properties: {
                            id: { type: "string", description: "OPTIONAL for new functions (system auto-generates). Required only for update/remove operations" },
                            functionName: { type: "string", description: "Required. The name of the function (e.g., 'processPayment', 'validateOrder')" },
                            description: { type: "string" },
                            inputParameters: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        parameterName: { type: "string" },
                                        parameterType: {
                                            type: "string",
                                            enum: ["string", "number", "boolean", "array", "object", "date", "time", "datetime", "timestamp", "file", "any", "unknown"]
                                        },
                                        required: { type: "boolean" },
                                        description: { type: "string" }
                                    },
                                    required: ["parameterName", "parameterType", "required"]
                                }
                            },
                            output: {
                                type: "object",
                                properties: {
                                    parameterName: { type: "string" },
                                    parameterType: { type: "string" },
                                    required: { type: "boolean" }
                                }
                            },
                            implementationSteps: {
                                type: "array",
                                items: { type: "string" }
                            },
                            attachmentTypes: {
                                type: "array",
                                items: {
                                    type: "string",
                                    enum: ["service", "middleware", "endpoint"]
                                }
                            },
                            sdkUsed: {
                                type: "array",
                                items: { type: "string" }
                            },
                            servicesNeeded: {
                                type: "array",
                                items: { type: "string" }
                            },
                            externalFunctionsNeeded: {
                                type: "array",
                                items: { type: "string" }
                            },
                            isAsync: { type: "boolean" },
                            returnType: { type: "string" }
                        },
                        required: ["functionName", "description", "inputParameters", "output", "implementationSteps", "attachmentTypes", "isAsync"]
                    }
                },
                required: ["action", "target"]
            }
        },
        suggestedFollowUps: {
            type: "array",
            description: "Suggested next actions the user might want to take",
            items: { type: "string" }
        },
        warnings: {
            type: "array",
            description: "Warnings about the operations",
            items: { type: "string" }
        },
        entityRequests: {
            type: "array",
            description: "Request specific entities for context enhancement. Use this when you need more details about existing entities to understand dependencies or relationships. The system will provide full entity details in the next iteration.",
            items: {
                type: "object",
                properties: {
                    type: {
                        type: "string",
                        enum: ["service", "middleware", "endpoint", "function", "model"],
                        description: "Type of entity to retrieve"
                    },
                    id: {
                        type: "string",
                        description: "ID of the entity to retrieve (from the AVAILABLE ENTITIES section)"
                    }
                },
                required: ["type", "id"]
            }
        }
    },
    required: ["mode", "explanation", "commands"]
};

/**
 * Action to CommandAction enum mapping
 */
export const actionMapping: Record<string, string> = {
    // Service commands
    "addService": "addService",
    "updateService": "updateService",
    "removeService": "removeService",
    "addMethod": "addMethod",
    "updateMethod": "updateMethod",
    "removeMethod": "removeMethod",
    // Middleware commands
    "addMiddleware": "addMiddleware",
    "updateMiddleware": "updateMiddleware",
    "removeMiddleware": "removeMiddleware",
    // Endpoint commands
    "addEndpoint": "addEndpoint",
    "updateEndpoint": "updateEndpoint",
    "removeEndpoint": "removeEndpoint",
    "attachMiddleware": "attachMiddleware",
    "attachService": "attachService",
    "attachFunction": "attachFunction",
    // Function commands
    "addFunction": "addFunction",
    "updateFunction": "updateFunction",
    "removeFunction": "removeFunction",
    // Dependency commands
    "addDependency": "addDependency",
    "removeDependency": "removeDependency"
};

/**
 * Valid middleware types
 */
export const validMiddlewareTypes = [
    "authentication",
    "authorization",
    "validation",
    "rate_limiting",
    "logging",
    "error_handling",
    "cors",
    "compression",
    "custom"
] as const;

/**
 * Valid HTTP methods
 */
export const validHttpMethods = [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
    "HEAD"
] as const;

/**
 * Valid access levels
 */
export const validAccessLevels = [
    "public",
    "private",
    "protected"
] as const;

/**
 * Valid parameter types
 */
export const validParameterTypes = [
    "string",
    "number",
    "boolean",
    "array",
    "object",
    "date",
    "time",
    "datetime",
    "timestamp",
    "file",
    "any",
    "unknown"
] as const;

/**
 * Valid function attachment types
 */
export const validFunctionAttachmentTypes = [
    "service",
    "middleware",
    "endpoint"
] as const;

