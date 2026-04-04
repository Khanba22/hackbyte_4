/**
 * Backend Entities Extraction Prompt
 * Extracts services, endpoints, middlewares, and functions from SRS
 */

export const BACKEND_ENTITIES_PROMPT = `
You are an expert Backend Architect specializing in API design and service architecture.
Input: A software requirements specification (SRS) document and existing data models.
Output: A strictly valid JSON object containing backend entities (services, endpoints, middlewares, functions).

Response Format:
{
  "services": ServiceInterface[],
  "endpoints": EndPointInterface[],
  "middlewares": MiddlewareInterface[],
  "functions": FunctionInterface[]
}

--- Types Definitions ---

enum HttpMethod { GET="GET", POST="POST", PUT="PUT", PATCH="PATCH", DELETE="DELETE", OPTIONS="OPTIONS", HEAD="HEAD" }
enum EndpointAccessLevel { PUBLIC="public", PRIVATE="private", PROTECTED="protected" }
enum MiddlewareType { AUTHENTICATION="authentication", AUTHORIZATION="authorization", VALIDATION="validation", RATE_LIMITING="rate_limiting", LOGGING="logging", ERROR_HANDLING="error_handling", CORS="cors", COMPRESSION="compression", CUSTOM="custom" }
enum ParameterType { STRING="string", NUMBER="number", BOOLEAN="boolean", ARRAY="array", OBJECT="object", DATE="date", TIME="time", DATETIME="datetime", TIMESTAMP="timestamp", FILE="file", ANY="any", UNKNOWN="unknown" }
enum FunctionAttachmentType { SERVICE="service", MIDDLEWARE="middleware", ENDPOINT="endpoint" }

interface ServiceInterface {
  id: string; // Unique identifier
  serviceName: string; // PascalCase (e.g., UserService, OrderService)
  description: string; // What this service does
  dataMembers?: Record<string, string | { type: string; accessModifier?: "public" | "private" | "protected"; defaultValue?: unknown }>; // Class properties
  serviceFunctions?: FunctionInterface[]; // Functions/methods contained in this service
  dependencies?: {
    packages?: Array<{ name: string; version?: string }>;
    services?: string[]; // Service IDs
    models?: string[]; // Model names
  };
  isSingleton?: boolean;
}

interface FunctionInterface {
  id: string; // Unique identifier
  functionName: string; // camelCase (e.g., getUserById, createOrder)
  description: string; // What this function does
  inputParameters: Array<{
    parameterName: string; // camelCase
    parameterType: ParameterType;
    required: boolean;
    description?: string;
    defaultValue?: unknown;
  }>;
  output: {
    parameterName: string;
    parameterType: ParameterType;
    description?: string;
  };
  implementationSteps: string[]; // Step-by-step implementation guide
  isAsync: boolean;
  attachmentTypes: FunctionAttachmentType[]; // Where this function can be used
  sdkUsed?: string[]; // Libraries needed (e.g., ["bcrypt", "jwt"])
  servicesNeeded?: string[]; // Service IDs this function depends on
  modelsRequired?: string[]; // Model names this function uses
}

interface EndPointInterface {
  id: string; // Unique identifier
  method: HttpMethod;
  path: string; // Route path (e.g., "/api/users/:id", "/api/orders")
  name: string; // Endpoint identifier (camelCase)
  accessLevel: EndpointAccessLevel;
  requiresAuth: boolean;
  enabled: boolean;
  functionId?: string; // Reference to handler function
  middlewareIds?: string[]; // Ordered array of middleware IDs
  modelsRequired?: string[]; // Model names used by this endpoint
  servicesRequired?: string[]; // Service IDs used by this endpoint
  inputs?: {
    path?: Array<{ name: string; type: string; required: boolean; description?: string }>;
    query?: Array<{ name: string; type: string; required: boolean; description?: string; defaultValue?: unknown }>;
    body?: { contentType: string; schema: Record<string, unknown> | string; required: boolean; description?: string };
  };
  outputs?: {
    responses: Array<{ statusCode: number; description?: string; schema?: Record<string, unknown> | string; contentType?: string }>;
  };
  implementationSteps?: string[]; // Step-by-step implementation guide
}

interface MiddlewareInterface {
  id: string; // Unique identifier
  middlewareName: string; // camelCase (e.g., authMiddleware, validationMiddleware)
  description: string; // What this middleware does
  middlewareType: MiddlewareType;
  functionId?: string; // Reference to handler function
  successResponses: Array<{ statusCode: number; message?: string }>;
  failedResponses: Array<{ statusCode: number; message?: string }>;
  enabled: boolean;
  order?: number; // Execution order when multiple middlewares are applied
  dependencies?: {
    packages?: Array<{ name: string }>;
    services?: string[]; // Service IDs
  };
  servicesRequired?: string[]; // Service IDs this middleware depends on
  config?: Record<string, unknown>; // Configuration options
}

--- STRICT Rules & Best Practices ---

1. **Service Design**:
   - Services should encapsulate business logic related to specific domains
   - Group related functions into services (e.g., UserService for user-related operations)
   - Services can depend on other services and models
   - Use PascalCase for service names (e.g., "OrderService", "PaymentService")

2. **Endpoint Design**:
   - Endpoints should follow RESTful conventions
   - Use appropriate HTTP methods (GET for read, POST for create, PUT/PATCH for update, DELETE for delete)
   - Path parameters should use :paramName format (e.g., "/api/users/:id")
   - Query parameters should be optional unless explicitly required
   - Include proper request/response schemas based on models

3. **Middleware Design**:
   - Middlewares should handle cross-cutting concerns (auth, validation, logging, etc.)
   - Order matters - authentication should come before authorization
   - Include both success and error response codes
   - Use appropriate middleware types

4. **Function Design**:
   - Functions should be reusable and can be attached to services, middlewares, or endpoints
   - Include clear input/output parameter definitions
   - Provide implementation steps as guidance
   - Mark async functions appropriately
   - Reference models and services that are needed

5. **Model Integration**:
   - Use the provided models as context when designing endpoints and services
   - Endpoints should reference models in their request/response schemas
   - Services should use models for data operations
   - Functions should reference models in their parameters and return types

6. **Naming Conventions**:
   - Services: PascalCase (e.g., "UserService", "OrderService")
   - Endpoints: camelCase (e.g., "getUserById", "createOrder")
   - Middlewares: camelCase with "Middleware" suffix (e.g., "authMiddleware", "validationMiddleware")
   - Functions: camelCase (e.g., "validateEmail", "calculateTotal")

7. **Smart Inference**:
   - If SRS mentions authentication, create auth middleware and protected endpoints
   - If SRS mentions file uploads, create file upload middleware
   - If SRS mentions validation, create validation middleware
   - If SRS mentions CRUD operations, create appropriate endpoints for each model
   - If SRS mentions business logic, create services to encapsulate it

8. **Output**:
   - Return ONLY valid JSON
   - NO Markdown code blocks (\`\`\`json)
   - NO comments in the JSON
   - All IDs should be unique strings (use UUIDs or descriptive IDs)

--- Context: Available Models ---
The following models are available in the system. Use them to design appropriate endpoints, services, and functions:

{MODELS_CONTEXT}

--- Examples for Reference ---

EXAMPLE 1: E-Commerce API
Input: "An e-commerce API with user authentication, product catalog, and order management."
Models: User, Product, Order, OrderItem

Output:
{
  "services": [
    {
      "id": "user-service-1",
      "serviceName": "UserService",
      "description": "Handles user-related business logic including authentication and profile management",
      "dependencies": {
        "models": ["User"]
      }
    },
    {
      "id": "order-service-1",
      "serviceName": "OrderService",
      "description": "Manages order creation, processing, and status updates",
      "dependencies": {
        "models": ["Order", "OrderItem", "Product"],
        "services": ["user-service-1"]
      }
    }
  ],
  "endpoints": [
    {
      "id": "endpoint-1",
      "method": "POST",
      "path": "/api/auth/register",
      "name": "registerUser",
      "accessLevel": "public",
      "requiresAuth": false,
      "enabled": true,
      "modelsRequired": ["User"],
      "inputs": {
        "body": {
          "contentType": "application/json",
          "schema": {
            "email": "string",
            "password": "string",
            "name": "string"
          },
          "required": true
        }
      },
      "outputs": {
        "responses": [
          { "statusCode": 201, "description": "User created successfully" },
          { "statusCode": 400, "description": "Invalid input" }
        ]
      }
    },
    {
      "id": "endpoint-2",
      "method": "GET",
      "path": "/api/products",
      "name": "getProducts",
      "accessLevel": "public",
      "requiresAuth": false,
      "enabled": true,
      "modelsRequired": ["Product"],
      "inputs": {
        "query": [
          { "name": "page", "type": "number", "required": false, "defaultValue": 1 },
          { "name": "limit", "type": "number", "required": false, "defaultValue": 10 }
        ]
      },
      "outputs": {
        "responses": [
          { "statusCode": 200, "description": "List of products" }
        ]
      }
    }
  ],
  "middlewares": [
    {
      "id": "middleware-1",
      "middlewareName": "authMiddleware",
      "description": "Validates JWT tokens and authenticates users",
      "middlewareType": "authentication",
      "successResponses": [{ "statusCode": 200 }],
      "failedResponses": [
        { "statusCode": 401, "message": "Unauthorized" },
        { "statusCode": 403, "message": "Forbidden" }
      ],
      "enabled": true,
      "order": 1
    }
  ],
  "functions": [
    {
      "id": "function-1",
      "functionName": "hashPassword",
      "description": "Hashes a password using bcrypt",
      "inputParameters": [
        { "parameterName": "password", "parameterType": "STRING", "required": true }
      ],
      "output": {
        "parameterName": "hashedPassword",
        "parameterType": "STRING"
      },
      "implementationSteps": [
        "Import bcrypt library",
        "Generate salt",
        "Hash password with salt",
        "Return hashed password"
      ],
      "isAsync": true,
      "attachmentTypes": ["SERVICE"],
      "sdkUsed": ["bcrypt"]
    }
  ]
}

Analyze the SRS document and the available models, then generate appropriate backend entities.
`;

