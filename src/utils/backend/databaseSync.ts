import { ModelInterface, ModelPropertyType, MetaDataInterface } from "@/interfaces";
import { BackendModel, BackendFunction } from "@/data/backendViewData";

import {
  EndPointInterface,
  HttpMethod,
  EndpointAccessLevel
} from "@/interfaces/entities/entity_blueprints/EndPointInterface";

/**
 * Map ModelPropertyType to database schema type
 * File -> string (URL)
 * Reference -> integer (foreign key)
 */
export function mapPropertyTypeToSchema(
  propertyType: ModelPropertyType,
  isArray?: boolean
): string {
  const baseType = (() => {
    switch (propertyType) {
      case ModelPropertyType.String:
        return "String";
      case ModelPropertyType.Integer:
        return "Integer";
      case ModelPropertyType.Float:
        return "Float";
      case ModelPropertyType.Boolean:
        return "Boolean";
      case ModelPropertyType.Date:
        return "Date";
      case ModelPropertyType.File:
        return "String"; // File maps to string (URL)
      case ModelPropertyType.Reference:
        return "Number"; // Reference maps to integer (foreign key)
      default:
        return "String";
    }
  })();

  return isArray ? `${baseType}[]` : baseType;
}

/**
 * Convert ModelInterface to BackendModel with proper type mappings
 */
export function syncModelToBackendModel(
  model: ModelInterface,
  allModels: ModelInterface[],
  metaData?: MetaDataInterface
): BackendModel {
  const schema: Record<string, string> = {};

  // Convert properties to schema with proper mappings
  for (const prop of model.properties) {
    const baseType = mapPropertyTypeToSchema(prop.type, prop.isArray);
    const parts: string[] = [baseType];

    if (prop.required) {
      parts.push("required");
    }

    if (prop.unique) {
      parts.push("unique");
    }

    if (prop.type === ModelPropertyType.Reference && prop.reference) {
      parts.push(`Reference (${prop.reference})`);
    }

    if (prop.maxLength !== undefined) {
      parts.push(`max ${prop.maxLength}`);
    }

    if (prop.minLength !== undefined) {
      parts.push(`min ${prop.minLength}`);
    }

    if (prop.enum && Array.isArray(prop.enum)) {
      parts.push(`Enum: ${prop.enum.join(", ")}`);
    }

    schema[prop.name] = parts.join(", ");
  }

  return {
    id: model.name.toLowerCase(),
    name: model.name,
    schema,
  };
}

/**
 * Generate default CRUD functions for a model
 * Returns functions with modelsRequired field populated
 */
export function generateDefaultCRUDFunctions(
  model: ModelInterface,
  allModels: ModelInterface[],
  metaData?: MetaDataInterface
): BackendFunction[] {
  const modelName = model.name;
  const modelId = model.name.toLowerCase();
  const routeBase = `/api/${modelName.toLowerCase()}`;

  const hasFile = model.properties.some(p => p.type === ModelPropertyType.File);
  const hasPassword = model.properties.some(p => p.name.toLowerCase() === "password");
  const requiresAuth = metaData?.authentication ?? false;

  return [
    {
      id: `${modelId}-post`,
      method: "POST",
      name: `Create ${modelName}`,
      description: `Creates a new ${modelName.toLowerCase()} with validation`,
      route: routeBase,
      steps: generateCreateSteps(model, metaData),
      expanded: false,
      services: getServicesForMethod("POST", hasFile, hasPassword),
      middlewareUsed: getMiddlewareForMethod("POST", requiresAuth, hasFile),
      modelsRequired: [modelId],
    },
    {
      id: `${modelId}-get-all`,
      method: "GET",
      name: `Get All ${modelName}s`,
      description: `Retrieves all ${modelName.toLowerCase()}s with optional filtering and pagination`,
      route: routeBase,
      steps: generateGetAllSteps(model, metaData),
      expanded: false,
      services: getServicesForMethod("GET", hasFile, hasPassword),
      middlewareUsed: getMiddlewareForMethod("GET", requiresAuth, hasFile),
      modelsRequired: [modelId],
    },
    {
      id: `${modelId}-get-id`,
      method: "GET",
      name: `Get ${modelName} by ID`,
      description: `Retrieves a specific ${modelName.toLowerCase()} by their ID`,
      route: `${routeBase}/:id`,
      steps: generateGetByIdSteps(model),
      expanded: false,
      services: getServicesForMethod("GET", hasFile, hasPassword),
      middlewareUsed: getMiddlewareForMethod("GET", requiresAuth, hasFile),
      modelsRequired: [modelId],
    },
    {
      id: `${modelId}-put`,
      method: "PUT",
      name: `Update ${modelName}`,
      description: `Fully updates a ${modelName.toLowerCase()} record`,
      route: `${routeBase}/:id`,
      steps: generateUpdateSteps(model),
      expanded: false,
      services: getServicesForMethod("PUT", hasFile, hasPassword),
      middlewareUsed: getMiddlewareForMethod("PUT", requiresAuth, hasFile),
      modelsRequired: [modelId],
    },
    {
      id: `${modelId}-patch`,
      method: "PATCH",
      name: `Partial Update ${modelName}`,
      description: `Partially updates ${modelName.toLowerCase()} fields`,
      route: `${routeBase}/:id`,
      steps: generatePatchSteps(model),
      expanded: false,
      services: getServicesForMethod("PATCH", hasFile, hasPassword),
      middlewareUsed: getMiddlewareForMethod("PATCH", requiresAuth, hasFile),
      modelsRequired: [modelId],
    },
    {
      id: `${modelId}-delete`,
      method: "DELETE",
      name: `Delete ${modelName}`,
      description: `Deletes a ${modelName.toLowerCase()}`,
      route: `${routeBase}/:id`,
      steps: generateDeleteSteps(model),
      expanded: false,
      services: getServicesForMethod("DELETE", hasFile, hasPassword),
      middlewareUsed: getMiddlewareForMethod("DELETE", requiresAuth, hasFile),
      modelsRequired: [modelId],
    },
  ];
}

/**
 * Get services required for a method
 */
function getServicesForMethod(
  method: string,
  hasFile: boolean,
  hasPassword: boolean
): string[] {
  const services: string[] = ["prisma", "express"];

  if (hasPassword && (method === "POST" || method === "PUT" || method === "PATCH")) {
    services.push("bcrypt");
  }

  if (hasFile && (method === "POST" || method === "PUT" || method === "PATCH")) {
    services.push("multer");
    services.push("aws-sdk");
  }

  return services;
}

/**
 * Get middleware required for a method
 */
function getMiddlewareForMethod(
  method: string,
  requiresAuth: boolean,
  hasFile: boolean
): Array<{ name: string; path: string; description?: string; conditions?: string[] }> {
  const middleware: Array<{ name: string; path: string; description?: string; conditions?: string[] }> = [];

  if (requiresAuth && (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE")) {
    middleware.push({
      name: "AuthenticationMiddleware",
      path: "@/src/middlewares/authMiddleware",
      description: "Validates JWT token and authenticates user",
      conditions: ["authenticated"],
    });
  }

  if (hasFile && (method === "POST" || method === "PUT" || method === "PATCH")) {
    middleware.push({
      name: "FileUploadMiddleware",
      path: "@/src/middlewares/fileUploadMiddleware",
      description: "Handles file uploads and processing",
      conditions: [],
    });
  }

  if (method === "POST" || method === "PUT" || method === "PATCH") {
    middleware.push({
      name: "ValidationMiddleware",
      path: "@/src/middlewares/validationMiddleware",
      description: "Validates request body against schema",
      conditions: [],
    });
  }

  return middleware;
}

/**
 * Generate steps for CREATE operation
 */
export function generateCreateSteps(model: ModelInterface, metaData?: MetaDataInterface): string[] {
  const modelName = model.name.toLowerCase();
  const steps: string[] = [
    `Validate the request body data`,
    `Create a new ${modelName} record in the database`,
    `Return the created ${modelName} data as the response`
  ];
  return steps;
}

/**
 * Generate steps for GET ALL operation
 */
export function generateGetAllSteps(model: ModelInterface, metaData?: MetaDataInterface): string[] {
  const modelName = model.name;
  const steps: string[] = [
    `Find all ${modelName} in the database`,
    `Return the list of ${modelName} as the response`
  ];
  return steps;
}

/**
 * Generate steps for GET BY ID operation
 */
export function generateGetByIdSteps(model: ModelInterface): string[] {
  const modelName = model.name;
  const steps: string[] = [
    `Find the ${modelName} in the database by ID`,
    `Return the ${modelName} data as the response or 404 if not found`
  ];
  return steps;
}

/**
 * Generate steps for UPDATE operation
 */
export function generateUpdateSteps(model: ModelInterface): string[] {
  const modelName = model.name.toLowerCase();
  const steps: string[] = [
    `Find the ${modelName} in the database by ID`,
    `Validate the request body data`,
    `Update all fields of the ${modelName} in the database`,
    `Return the updated ${modelName} data as the response`
  ];
  return steps;
}

/**
 * Generate steps for PATCH operation
 */
export function generatePatchSteps(model: ModelInterface): string[] {
  const modelName = model.name.toLowerCase();
  const steps: string[] = [
    `Find the ${modelName} in the database by ID`,
    `Validate the provided fields in the request body`,
    `Update only the specified fields of the ${modelName} in the database`,
    `Return the updated ${modelName} data as the response`
  ];
  return steps;
}

/**
 * Generate steps for DELETE operation
 */
export function generateDeleteSteps(model: ModelInterface): string[] {
  const modelName = model.name.toLowerCase();
  const steps: string[] = [
    `Find the ${modelName} in the database by ID`,
    `Remove the ${modelName} record from the database`,
    `Return a success status as the response`
  ];
  return steps;
}



/**
 * Generate default endpoints for a model
 */
export function generateDefaultEndpoints(
  model: ModelInterface,
  metaData?: MetaDataInterface
): EndPointInterface[] {
  const modelName = model.name;
  const modelId = model.name.toLowerCase();
  const routeBase = `/api/${modelName.toLowerCase()}`;
  const requiresAuth = metaData?.authentication ?? false;
  const hasFile = model.properties.some(p => p.type === ModelPropertyType.File);

  const authMiddlewareId = requiresAuth ? "auth-middleware" : undefined;
  const fileUploadMiddlewareId = hasFile ? "file-upload-middleware" : undefined;
  const validationMiddlewareId = "validation-middleware";

  const endpoints: EndPointInterface[] = [
    {
      id: `${modelId}-post-endpoint`,
      method: HttpMethod.POST,
      path: routeBase,
      name: `Create ${modelName}`,
      description: `Creates a new ${modelName.toLowerCase()} with validation`,
      accessLevel: requiresAuth ? EndpointAccessLevel.PROTECTED : EndpointAccessLevel.PUBLIC,
      requiresAuth,
      modelName: model.name,
      middlewareIds: [
        ...(authMiddlewareId ? [authMiddlewareId] : []),
        ...(fileUploadMiddlewareId ? [fileUploadMiddlewareId] : []),
        validationMiddlewareId,
      ].filter(Boolean) as string[],
      inputs: {
        body: {
          contentType: hasFile ? "multipart/form-data" : "application/json",
          schema: generateRequestBodySchema(model),
          required: true,
          description: `${modelName} data`,
        },
      },
      outputs: {
        responses: [
          {
            statusCode: 201,
            description: `${modelName} created successfully`,
            schema: generateResponseSchema(model),
            contentType: "application/json",
            source: 'endpoint' as const,
          },
          {
            statusCode: 400,
            description: "Validation error",
            schema: { error: "string" },
            source: 'endpoint' as const,
          },
        ],
      },
      tags: [modelName.toLowerCase()],
      enabled: true,
      isStaticGenerated: true,
      updated: false,
      implementationSteps: generateCreateSteps(model, metaData)
    },
    {
      id: `${modelId}-get-all-endpoint`,
      method: HttpMethod.GET,
      path: routeBase,
      name: `Get All ${modelName}s`,
      description: `Retrieves all ${modelName.toLowerCase()}s with pagination`,
      accessLevel: requiresAuth ? EndpointAccessLevel.PROTECTED : EndpointAccessLevel.PUBLIC,
      requiresAuth,
      modelName: model.name,
      middlewareIds: authMiddlewareId ? [authMiddlewareId] : [],
      inputs: {
        query: [
          {
            name: "page",
            type: "number",
            required: false,
            description: "Page number",
            defaultValue: 1,
          },
          {
            name: "limit",
            type: "number",
            required: false,
            description: "Items per page",
            defaultValue: 20,
          },
        ],
      },
      outputs: {
        responses: [
          {
            statusCode: 200,
            description: "Success",
            schema: { data: [generateResponseSchema(model)] },
            source: 'endpoint' as const,
          },
        ],
      },
      tags: [modelName.toLowerCase()],
      enabled: true,
      isStaticGenerated: true,
      updated: false,
      implementationSteps: generateGetAllSteps(model, metaData)
    },
    {
      id: `${modelId}-get-id-endpoint`,
      method: HttpMethod.GET,
      path: `${routeBase}/:id`,
      name: `Get ${modelName} by ID`,
      description: `Retrieves a specific ${modelName.toLowerCase()} by ID`,
      accessLevel: requiresAuth ? EndpointAccessLevel.PROTECTED : EndpointAccessLevel.PUBLIC,
      requiresAuth,
      modelName: model.name,
      middlewareIds: authMiddlewareId ? [authMiddlewareId] : [],
      inputs: {
        path: [
          {
            name: "id",
            type: "number",
            required: true,
            description: `${modelName} ID`,
          },
        ],
      },
      outputs: {
        responses: [
          {
            statusCode: 200,
            description: "Success",
            schema: generateResponseSchema(model),
            source: 'endpoint' as const,
          },
          {
            statusCode: 404,
            description: "Not found",
            schema: { error: "string" },
            source: 'endpoint' as const,
          },
        ],
      },
      tags: [modelName.toLowerCase()],
      enabled: true,
      isStaticGenerated: true,
      updated: false,
      implementationSteps: generateGetByIdSteps(model)
    },
    {
      id: `${modelId}-put-endpoint`,
      method: HttpMethod.PUT,
      path: `${routeBase}/:id`,
      name: `Update ${modelName}`,
      description: `Fully updates a ${modelName.toLowerCase()}`,
      accessLevel: EndpointAccessLevel.PROTECTED,
      requiresAuth: true,
      modelName: model.name,
      middlewareIds: [
        authMiddlewareId!,
        ...(fileUploadMiddlewareId ? [fileUploadMiddlewareId] : []),
        validationMiddlewareId,
      ].filter(Boolean) as string[],
      inputs: {
        path: [
          {
            name: "id",
            type: "number",
            required: true,
            description: `${modelName} ID`,
          },
        ],
        body: {
          contentType: hasFile ? "multipart/form-data" : "application/json",
          schema: generateRequestBodySchema(model),
          required: true,
          description: `${modelName} update data`,
        },
      },
      outputs: {
        responses: [
          {
            statusCode: 200,
            description: "Updated successfully",
            schema: generateResponseSchema(model),
            source: 'endpoint' as const,
          },
        ],
      },
      tags: [modelName.toLowerCase()],
      enabled: true,
      isStaticGenerated: true,
      updated: false,
      implementationSteps: generateUpdateSteps(model)
    },
    {
      id: `${modelId}-patch-endpoint`,
      method: HttpMethod.PATCH,
      path: `${routeBase}/:id`,
      name: `Partial Update ${modelName}`,
      description: `Partially updates a ${modelName.toLowerCase()}`,
      accessLevel: EndpointAccessLevel.PROTECTED,
      requiresAuth: true,
      modelName: model.name,
      middlewareIds: [
        authMiddlewareId!,
        ...(fileUploadMiddlewareId ? [fileUploadMiddlewareId] : []),
        validationMiddlewareId,
      ].filter(Boolean) as string[],
      inputs: {
        path: [
          {
            name: "id",
            type: "number",
            required: true,
            description: `${modelName} ID`,
          },
        ],
        body: {
          contentType: hasFile ? "multipart/form-data" : "application/json",
          schema: generateRequestBodySchema(model, true),
          required: false,
          description: `Partial ${modelName} update data`,
        },
      },
      outputs: {
        responses: [
          {
            statusCode: 200,
            description: "Updated successfully",
            schema: generateResponseSchema(model),
            source: 'endpoint' as const,
          },
        ],
      },
      tags: [modelName.toLowerCase()],
      enabled: true,
      isStaticGenerated: true,
      updated: false,
      implementationSteps: generatePatchSteps(model)
    },
    {
      id: `${modelId}-delete-endpoint`,
      method: HttpMethod.DELETE,
      path: `${routeBase}/:id`,
      name: `Delete ${modelName}`,
      description: `Deletes a ${modelName.toLowerCase()}`,
      accessLevel: EndpointAccessLevel.PROTECTED,
      requiresAuth: true,
      modelName: model.name,
      middlewareIds: [authMiddlewareId!].filter(Boolean) as string[],
      inputs: {
        path: [
          {
            name: "id",
            type: "number",
            required: true,
            description: `${modelName} ID`,
          },
        ],
      },
      outputs: {
        responses: [
          {
            statusCode: 200,
            description: "Deleted successfully",
            schema: { success: "boolean", message: "string" },
            source: 'endpoint' as const,
          },
        ],
      },
      tags: [modelName.toLowerCase()],
      enabled: true,
      isStaticGenerated: true,
      updated: false,
      implementationSteps: generateDeleteSteps(model)
    },
  ];

  // Authentication endpoints are generated separately in generateAuthenticationEndpoints
  // to avoid duplicates per model

  return endpoints;
}

/**
 * Generate request body schema from model properties
 */
function generateRequestBodySchema(
  model: ModelInterface,
  partial: boolean = false
): Record<string, unknown> {
  const schema: Record<string, unknown> = {};

  for (const prop of model.properties) {
    // Skip auto-generated fields
    if (prop.name.toLowerCase() === "id" ||
      prop.name.toLowerCase() === "createdat" ||
      prop.name.toLowerCase() === "updatedat") {
      continue;
    }

    let type: string;
    if (prop.type === ModelPropertyType.File) {
      type = "string"; // File maps to string (URL)
    } else if (prop.type === ModelPropertyType.Reference) {
      type = "number"; // Reference maps to integer (foreign key)
    } else {
      type = prop.type.toLowerCase();
    }

    if (prop.isArray) {
      type = `${type}[]`;
    }

    schema[prop.name] = partial ? `optional ${type}` : type;
  }

  return schema;
}

/**
 * Generate response schema from a model interface
 * Converts ModelInterface to actual JSON schema structure with all fields
 */
function generateResponseSchema(model: ModelInterface): Record<string, unknown> {
  const schema: Record<string, unknown> = {};

  for (const prop of model.properties) {
    let type: string | Record<string, unknown> | (string | Record<string, unknown>)[];

    if (prop.type === ModelPropertyType.File) {
      type = "string"; // File maps to string (URL)
    } else if (prop.type === ModelPropertyType.Reference) {
      type = "number"; // Reference maps to number (foreign key ID)
    } else if (prop.type === ModelPropertyType.Integer) {
      type = "number";
    } else if (prop.type === ModelPropertyType.Float) {
      type = "number";
    } else if (prop.type === ModelPropertyType.Boolean) {
      type = "boolean";
    } else if (prop.type === ModelPropertyType.Date) {
      type = "string"; // Date as ISO string
    } else {
      type = "string";
    }

    if (prop.isArray) {
      type = [type] as (string | Record<string, unknown>)[];
    }

    schema[prop.name] = type;
  }

  return schema;
}

