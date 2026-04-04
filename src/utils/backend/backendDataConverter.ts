import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import {
  BackendModel,
  BackendFunction,
  BackendViewData,
  MiddlewareInfo,
  ExternalFunction,
  Parameters,
  ParameterField
} from "@/data/backendViewData";
import { MetaDataInterface, DatabaseType } from "@/interfaces";



/**
 * Convert ModelPropertyInterface type to readable schema string
 */
function propertyToSchemaString(property: ModelInterface["properties"][0]): string {
  const parts: string[] = [];

  let typeStr: string = property.type;
  if (property.isArray) {
    typeStr = `${property.type}[]`;
  }

  if (property.reference) {
    if (property.isArray) {
      typeStr = `Reference[] (${property.reference})`;
    } else {
      typeStr = `Reference (${property.reference})`;
    }
  }

  parts.push(typeStr);

  if (property.required) {
    parts.push("required");
  }

  if (property.unique) {
    parts.push("unique");
  }

  if (property.enum && Array.isArray(property.enum)) {
    parts.push(`Enum: ${property.enum.join(", ")}`);
  }

  if (property.maxLength !== undefined) {
    parts.push(`max ${property.maxLength}`);
  }

  if (property.minLength !== undefined && property.maxLength === undefined) {
    parts.push(`min ${property.minLength}`);
  }

  if (property.min !== undefined || property.max !== undefined) {
    if (property.min !== undefined && property.max !== undefined) {
      parts.push(`min ${property.min}, max ${property.max}`);
    } else if (property.max !== undefined) {
      parts.push(`max ${property.max}`);
    } else if (property.min !== undefined) {
      parts.push(`min ${property.min}`);
    }
  }

  return parts.join(", ");
}

/**
 * Get database SDK based on database type
 */
function getDatabaseSDK(databaseType?: DatabaseType): string {
  switch (databaseType) {
    case DatabaseType.POSTGRESQL:
    case DatabaseType.MYSQL:
      return "prisma";
    case DatabaseType.MONGODB:
      return "mongoose";
    case DatabaseType.SQLITE:
      return "prisma";
    default:
      return "prisma"; // Default to Prisma
  }
}

/**
 * Get services/drivers used for a function
 */
function getServicesForFunction(
  method: string,
  model: ModelInterface,
  databaseType?: DatabaseType
): string[] {
  const services: string[] = [];
  const databaseSDK = getDatabaseSDK(databaseType);

  // Database service
  services.push(databaseSDK);

  // Express for all HTTP operations
  services.push("express");

  // Additional services based on model properties
  const hasPassword = model.properties.some(p => p.name.toLowerCase() === "password");
  if (hasPassword && (method === "POST" || method === "PATCH" || method === "PUT")) {
    services.push("bcrypt");
  }

  const hasFile = model.properties.some(p => p.type === ModelPropertyType.File);
  if (hasFile && (method === "POST" || method === "PATCH" || method === "PUT")) {
    services.push("multer"); // File upload
    services.push("cloud-storage"); // Cloud storage service
  }

  // JWT for authentication-related operations
  if (model.name.toLowerCase() === "user" && method === "POST") {
    services.push("jsonwebtoken");
  }

  return services;
}

/**
 * Generate parameters for a function based on model properties and relationships
 * This matches the actual controller template implementation
 */
function generateParameters(
  method: string,
  model: ModelInterface,
  allModels: ModelInterface[],
  functionType: "create" | "getAll" | "getById" | "update" | "patch" | "delete"
): Parameters {
  const input: Record<string, ParameterField[]> = {};
  const output: Record<string, ParameterField[]> = {};

  const modelId = model.name.toLowerCase();
  const modelName = model.name;

  switch (functionType) {
    case "create":
      // Input: All model fields in body (required for creation)
      // Exclude auto-generated fields like id, timestamps
      const createFields = model.properties.filter(prop => {
        // Exclude id (auto-generated) and timestamps if they're auto-managed
        return prop.name.toLowerCase() !== "id" &&
          prop.name.toLowerCase() !== "createdat" &&
          prop.name.toLowerCase() !== "updatedat";
      });

      input[modelName] = createFields.map(prop => ({
        name: prop.name,
        modelId,
        modelName
      }));

      // Output: Created model (all fields)
      output[modelName] = model.properties.map(prop => ({
        name: prop.name,
        modelId,
        modelName
      }));
      break;

    case "getAll":
      // Input: Query parameters only (pagination and optional filters)
      // Based on controller: include, page, limit, ...filters
      // We only show the standard query params, not model fields
      // ModelInterface fields can be used as optional query filters, but we don't list them all
      input["Query"] = [
        { name: "page", modelId: "query", modelName: "Query" },
        { name: "limit", modelId: "query", modelName: "Query" },
        { name: "include", modelId: "query", modelName: "Query" }
      ];

      // Output: Array of models
      output[modelName] = model.properties.map(prop => ({
        name: prop.name,
        modelId,
        modelName
      }));
      break;

    case "getById":
      // Input: Only ID parameter (from req.params.id)
      input[modelName] = [{
        name: "id",
        modelId,
        modelName
      }];

      // Output: Single model (all fields)
      output[modelName] = model.properties.map(prop => ({
        name: prop.name,
        modelId,
        modelName
      }));
      break;

    case "update":
    case "patch":
      // Input: ID (from params) + model fields in body (partial/optional)
      // Exclude auto-generated fields
      const updateFields = model.properties.filter(prop => {
        return prop.name.toLowerCase() !== "id" &&
          prop.name.toLowerCase() !== "createdat";
      });

      input[modelName] = [
        {
          name: "id",
          modelId,
          modelName
        },
        ...updateFields.map(prop => ({
          name: prop.name,
          modelId,
          modelName
        }))
      ];

      // Output: Updated model
      output[modelName] = model.properties.map(prop => ({
        name: prop.name,
        modelId,
        modelName
      }));
      break;

    case "delete":
      // Input: Only ID parameter (from req.params.id)
      input[modelName] = [{
        name: "id",
        modelId,
        modelName
      }];

      // Output: Deleted model (all fields)
      output[modelName] = model.properties.map(prop => ({
        name: prop.name,
        modelId,
        modelName
      }));
      break;
  }

  return { input, output };
}

/**
 * Get middleware information based on function type and model properties
 */
function getMiddlewareForFunction(
  method: string,
  model: ModelInterface,
  metaData?: MetaDataInterface
): MiddlewareInfo[] {
  const middleware: MiddlewareInfo[] = [];

  // Authentication middleware for protected routes
  if (metaData?.authentication) {
    if (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE") {
      middleware.push({
        name: "authMiddleware",
        path: "@/src/middlewares/authMiddleware",
        description: "Validates JWT token and attaches user to request",
        conditions: ["authenticated"]
      });
    }

    // GET all might need auth for sensitive data
    if (method === "GET" && model.name.toLowerCase().includes("user")) {
      middleware.push({
        name: "authMiddleware",
        path: "@/src/middlewares/authMiddleware",
        description: "Validates JWT token for user data access",
        conditions: ["authenticated"]
      });
    }
  }

  // Validation middleware for POST, PUT, PATCH
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    middleware.push({
      name: "validateRequest",
      path: "@/src/middlewares/validationMiddleware",
      description: "Validates request body against schema",
      conditions: []
    });
  }

  // File upload middleware if model has File properties
  const hasFileProperty = model.properties.some(p => p.type === ModelPropertyType.File);
  if (hasFileProperty && (method === "POST" || method === "PUT" || method === "PATCH")) {
    middleware.push({
      name: "fileUploadMiddleware",
      path: "@/src/middlewares/fileUploadMiddleware",
      description: "Handles file uploads",
      conditions: []
    });
  }

  return middleware;
}

/**
 * Get external functions used in controller template
 */
function getExternalFunctions(method: string, model: ModelInterface): ExternalFunction[] {
  const functions: ExternalFunction[] = [];

  // preparePayload is used for all write operations
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);
    if (hasReferences) {
      functions.push({
        name: "preparePayload",
        path: `@/src/controllers/${model.name}.controller`,
        description: "Maps camelCase fields to Prisma schema fields and converts foreign keys"
      });
    }
  }

  return functions;
}

/**
 * Generate input/output structure for a function
 */
function getInputOutput(
  method: string,
  model: ModelInterface,
  functionType: "create" | "getAll" | "getById" | "update" | "patch" | "delete"
): { input: Record<string, string>; output: Record<string, string> } {
  const modelName = model.name;
  const input: Record<string, string> = {};
  const output: Record<string, string> = {
    success: "boolean",
    message: "string"
  };

  switch (functionType) {
    case "create":
      input.body = `${modelName}Interface`;
      output.data = `${modelName}Interface`;
      break;

    case "getAll":
      input.query = "{ page?: string, limit?: string, include?: string, ...filters }";
      output.data = `${modelName}Interface[]`;
      break;

    case "getById":
      input.params = "{ id: number }";
      output.data = `${modelName}Interface`;
      break;

    case "update":
    case "patch":
      input.params = "{ id: number }";
      input.body = `Partial<${modelName}Interface>`;
      output.data = `${modelName}Interface`;
      break;

    case "delete":
      input.params = "{ id: number }";
      output.data = `${modelName}Interface`;
      break;
  }

  return { input, output };
}

/**
 * Generate steps for CREATE operation
 */
function generateCreateSteps(model: ModelInterface, metaData?: MetaDataInterface): string[] {
  const steps: string[] = [];
  const hasEmail = model.properties.some(p => p.name.toLowerCase() === "email");
  const hasPassword = model.properties.some(p => p.name.toLowerCase() === "password");
  const hasFile = model.properties.some(p => p.type === ModelPropertyType.File);
  const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);

  if (hasEmail) {
    steps.push("Validate email format and uniqueness");
  }

  if (hasPassword) {
    steps.push("Hash password using bcrypt");
  }

  if (hasFile) {
    steps.push("Process uploaded files");
  }

  if (hasReferences) {
    steps.push("Map foreign key references");
  }

  steps.push("Validate request body against schema");
  steps.push(`Create ${model.name.toLowerCase()} record in database`);

  if (metaData?.authentication && model.name.toLowerCase() === "user") {
    steps.push("Generate JWT token");
  }

  steps.push(`Return created ${model.name.toLowerCase()} data (excluding sensitive fields)`);

  return steps;
}

/**
 * Generate steps for GET ALL operation
 */
function generateGetAllSteps(model: ModelInterface, metaData?: MetaDataInterface): string[] {
  const steps: string[] = [];

  if (metaData?.authentication) {
    steps.push("Apply authentication middleware");
  }

  steps.push("Parse query parameters (page, limit, filters, include)");
  steps.push("Build database query with filters");

  const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);
  if (hasReferences) {
    steps.push("Populate related fields if requested");
  }

  steps.push("Apply pagination");
  steps.push("Return paginated results");

  return steps;
}

/**
 * Generate steps for GET BY ID operation
 */
function generateGetByIdSteps(model: ModelInterface): string[] {
  const steps: string[] = [];

  steps.push("Validate ID parameter");
  steps.push(`Query database for ${model.name.toLowerCase()} by ID`);

  const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);
  if (hasReferences) {
    steps.push("Populate related fields if requested");
  }

  steps.push("Return data or 404 if not found");

  return steps;
}

/**
 * Generate steps for UPDATE operation
 */
function generateUpdateSteps(model: ModelInterface): string[] {
  const steps: string[] = [];

  steps.push(`Validate ${model.name.toLowerCase()} ID exists`);
  steps.push("Validate request body against schema");

  const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);
  if (hasReferences) {
    steps.push("Map foreign key references");
  }

  steps.push("Update all fields in database");
  steps.push(`Return updated ${model.name.toLowerCase()} data`);

  return steps;
}

/**
 * Generate steps for PATCH operation
 */
function generatePatchSteps(model: ModelInterface): string[] {
  const steps: string[] = [];

  steps.push(`Validate ${model.name.toLowerCase()} ID exists`);
  steps.push("Validate only provided fields");

  const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);
  if (hasReferences) {
    steps.push("Map foreign key references for provided fields");
  }

  steps.push("Update specified fields in database");
  steps.push(`Return updated ${model.name.toLowerCase()} data`);

  return steps;
}

/**
 * Generate steps for DELETE operation
 */
function generateDeleteSteps(model: ModelInterface): string[] {
  const steps: string[] = [];

  steps.push(`Validate ${model.name.toLowerCase()} ID exists`);

  const hasReferences = model.properties.some(p => p.type === ModelPropertyType.Reference);
  if (hasReferences) {
    steps.push("Check for related records");
  }

  const hasFile = model.properties.some(p => p.type === ModelPropertyType.File);
  if (hasFile) {
    steps.push("Delete associated files from storage");
  }

  steps.push("Remove record from database");
  steps.push("Return success status");

  return steps;
}

/**
 * Generate CRUD functions for a model
 */
function generateModelFunctions(
  model: ModelInterface,
  allModels: ModelInterface[],
  metaData?: MetaDataInterface
): BackendFunction[] {
  const modelName = model.name;
  const modelId = model.name.toLowerCase();
  const routeBase = `/api/${modelName.toLowerCase()}`;
  const databaseSDK = getDatabaseSDK(metaData?.databaseType);

  const functions: BackendFunction[] = [
    {
      id: `${modelId}-post`,
      method: "POST",
      name: `Create ${modelName}`,
      description: `Creates a new ${modelName.toLowerCase()} with validation`,
      route: routeBase,
      steps: generateCreateSteps(model, metaData),
      expanded: false,
      sdkUsed: [databaseSDK, "express"],
      services: getServicesForFunction("POST", model, metaData?.databaseType),
      externalFunctions: getExternalFunctions("POST", model),
      middlewareUsed: getMiddlewareForFunction("POST", model, metaData),
      ...getInputOutput("POST", model, "create"),
      parameters: generateParameters("POST", model, allModels, "create"),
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
      sdkUsed: [databaseSDK, "express"],
      services: getServicesForFunction("GET", model, metaData?.databaseType),
      externalFunctions: [],
      middlewareUsed: getMiddlewareForFunction("GET", model, metaData),
      ...getInputOutput("GET", model, "getAll"),
      parameters: generateParameters("GET", model, allModels, "getAll"),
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
      sdkUsed: [databaseSDK, "express"],
      services: getServicesForFunction("GET", model, metaData?.databaseType),
      externalFunctions: [],
      middlewareUsed: [],
      ...getInputOutput("GET", model, "getById"),
      parameters: generateParameters("GET", model, allModels, "getById"),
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
      sdkUsed: [databaseSDK, "express"],
      services: getServicesForFunction("PUT", model, metaData?.databaseType),
      externalFunctions: getExternalFunctions("PUT", model),
      middlewareUsed: getMiddlewareForFunction("PUT", model, metaData),
      ...getInputOutput("PUT", model, "update"),
      parameters: generateParameters("PUT", model, allModels, "update"),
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
      sdkUsed: [databaseSDK, "express"],
      services: getServicesForFunction("PATCH", model, metaData?.databaseType),
      externalFunctions: getExternalFunctions("PATCH", model),
      middlewareUsed: getMiddlewareForFunction("PATCH", model, metaData),
      ...getInputOutput("PATCH", model, "patch"),
      parameters: generateParameters("PATCH", model, allModels, "patch"),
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
      sdkUsed: [databaseSDK, "express"],
      services: getServicesForFunction("DELETE", model, metaData?.databaseType),
      externalFunctions: [],
      middlewareUsed: getMiddlewareForFunction("DELETE", model, metaData),
      ...getInputOutput("DELETE", model, "delete"),
      parameters: generateParameters("DELETE", model, allModels, "delete"),
      modelsRequired: [modelId],
    }
  ];

  return functions;
}

/**
 * Detect relationships between models
 */
function detectRelationships(models: ModelInterface[]): Array<{
  model1: string;
  model2: string;
  type: "one-to-many" | "many-to-many" | "one-to-one";
}> {
  const relationships: Array<{
    model1: string;
    model2: string;
    type: "one-to-many" | "many-to-many" | "one-to-one";
  }> = [];

  for (const model1 of models) {
    for (const prop of model1.properties) {
      if (prop.type === ModelPropertyType.Reference && prop.reference) {
        const model2 = models.find(m => m.name === prop.reference);
        if (model2) {
          // Check if it's bidirectional (many-to-many)
          const reverseProp = model2.properties.find(
            p => p.type === ModelPropertyType.Reference &&
              p.reference === model1.name &&
              p.isArray
          );

          if (reverseProp && prop.isArray) {
            relationships.push({
              model1: model1.name,
              model2: model2.name,
              type: "many-to-many"
            });
          } else if (prop.isArray) {
            relationships.push({
              model1: model1.name,
              model2: model2.name,
              type: "one-to-many"
            });
          } else {
            relationships.push({
              model1: model1.name,
              model2: model2.name,
              type: "one-to-one"
            });
          }
        }
      }
    }
  }

  return relationships;
}


/**
 * Convert models to BackendViewData format
 */
export function convertModelsToBackendData(
  models: ModelInterface[],
  metaData?: MetaDataInterface
): BackendViewData {
  // Validate and filter models
  const validModels = models.filter(model => {
    if (!model.name || !model.properties || model.properties.length === 0) {
      console.warn(`Skipping invalid model: ${model.name || "unnamed"}`);
      return false;
    }
    return true;
  });

  // Convert models to BackendModel format (without functions)
  const backendModels: BackendModel[] = validModels.map(model => {
    const schema: Record<string, string> = {};

    for (const prop of model.properties) {
      schema[prop.name] = propertyToSchemaString(prop);
    }

    return {
      id: model.name.toLowerCase(),
      name: model.name,
      schema,
    };
  });

  // Generate all functions separately with modelsRequired field
  const allFunctions: BackendFunction[] = [];
  validModels.forEach(model => {
    const functions = generateModelFunctions(model, validModels, metaData);
    allFunctions.push(...functions);
  });

  return {
    models: backendModels,
    functions: allFunctions,
  };
}

