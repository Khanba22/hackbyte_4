import { ModelInterface, MetaDataInterface } from "@/interfaces";
import { syncModelToBackendModel, generateDefaultEndpoints, generateDefaultCRUDFunctions } from "./databaseSync";
import { BackendFunction } from "@/data/backendViewData";
import { generateDefaultMiddlewares, generateDefaultServices } from "./defaultEntities";
import { BackendModel } from "@/data/backendViewData";
import { EndPointInterface, HttpMethod, EndpointAccessLevel } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

/**
 * Sync database models to backend entities (models only, no endpoints)
 * This function:
 * 1. Converts ModelNodes to BackendModels with proper type mappings
 * 2. Does NOT generate endpoints, middlewares, or services
 * Use this when you only want to sync the database models without generating API routes
 */
export function syncDatabaseModelsOnly(
  models: ModelInterface[],
  metaData?: MetaDataInterface,
): {
  backendModels: BackendModel[];
} {
  // 1. Convert models to BackendModels with proper type mappings
  const backendModels: BackendModel[] = models.map((model) =>
    syncModelToBackendModel(model, models, metaData)
  );

  return {
    backendModels,
  };
}

/**
 * Sync database models to backend entities
 * This function:
 * 1. Converts ModelNodes to BackendModels with proper type mappings
 * 2. Generates default CRUD endpoints for each model
 * 3. Creates default middlewares and services based on metadata
 * 4. Links everything together with proper relationships
 */
export function syncDatabaseToBackend(
  models: ModelInterface[],
  metaData?: MetaDataInterface,
): {
  backendModels: BackendModel[];
  functions: BackendFunction[];
  endpoints: EndPointInterface[];
  middlewares: MiddlewareInterface[];
  services: ServiceInterface[];
  routeRelationships: RouteRelationship[];
} {
  // 1. Convert models to BackendModels with proper type mappings
  const backendModels: BackendModel[] = models.map((model) =>
    syncModelToBackendModel(model, models, metaData)
  );

  // 1b. Generate functions for all models
  const allFunctions: BackendFunction[] = [];
  models.forEach((model) => {
    const functions = generateDefaultCRUDFunctions(model, models, metaData);
    allFunctions.push(...functions);
  });

  // 2. Generate default endpoints for each model
  const endpoints: EndPointInterface[] = [];
  const endpointIds = new Set<string>(); // Track endpoint IDs to prevent duplicates

  models.forEach((model) => {
    const modelEndpoints = generateDefaultEndpoints(model, metaData);
    modelEndpoints.forEach((endpoint) => {
      // Only add if not already present (prevent duplicates)
      if (!endpointIds.has(endpoint.id)) {
        endpoints.push(endpoint);
        endpointIds.add(endpoint.id);
      }
    });
  });

  // 2b. Add authentication routes when authentication is enabled (ONCE, globally)
  // Auth routes are global and use a single User table, so they should only be generated once
  if (metaData?.authentication) {
    const authEndpoints = generateAuthenticationEndpoints(metaData);
    authEndpoints.forEach((endpoint) => {
      // Only add if not already present (prevent duplicates)
      if (!endpointIds.has(endpoint.id)) {
        endpoints.push(endpoint);
        endpointIds.add(endpoint.id);
      } else {
        console.warn(`Auth endpoint ${endpoint.id} already exists, skipping duplicate`);
      }
    });
  }

  // 3. Generate default middlewares (ONCE, globally - not per model)
  const middlewares = generateDefaultMiddlewares(metaData);

  // 4. Generate default services (ONCE, globally - not per model)
  const services = generateDefaultServices(metaData);

  // 4b. Populate requirement arrays for all endpoints
  populateEndpointRequirements(endpoints, models);

  // 4c. Connect FileUploadMiddleware to POST, PATCH, PUT endpoints of models with File properties
  connectFileUploadMiddlewareToEndpoints(endpoints, models, middlewares);

  // 4d. Connect file-service only to FileUploadMiddleware (not to endpoints)
  connectFileServiceToMiddleware(services, middlewares);

  // 4e. Inject middleware response schemas into endpoint outputs
  injectMiddlewareResponseSchemas(endpoints, middlewares);

  // 5. Build route relationships
  const routeRelationships = buildRouteRelationships(
    models,
    endpoints,
    middlewares
  );

  return {
    backendModels,
    functions: allFunctions,
    endpoints,
    middlewares,
    services,
    routeRelationships,
  };
}

/**
 * Generate User response schema for auth endpoints
 * Returns user fields without sensitive data like passwordHash
 */
function generateUserResponseSchema(): Record<string, unknown> {
  return {
    id: "number",
    email: "string",
    name: "string",
    username: "string",
    role: "string",
    createdAt: "string", // ISO date string
    updatedAt: "string", // ISO date string
  };
}

/**
 * Generate authentication endpoints (/auth/login, /auth/signup, /auth/refresh, /auth/logout, /auth/me)
 */
function generateAuthenticationEndpoints(metaData?: MetaDataInterface): EndPointInterface[] {
  const endpoints: EndPointInterface[] = [];
  const authMiddlewareId = "auth-middleware";
  const hasEmailPassword = metaData?.authenticationMethods?.emailPassword ?? true;

  if (hasEmailPassword) {
    // POST /api/auth/register (matches authRoutes.ts template)
    // Uses validateRequest helper function directly in routes, not the generic ValidationMiddleware
    endpoints.push({
      id: "auth-register-endpoint",
      method: HttpMethod.POST,
      path: "/api/auth/register",
      name: "Register",
      description: "Register a new user account with email and password",
      accessLevel: EndpointAccessLevel.PUBLIC,
      requiresAuth: false,
      middlewareIds: [],
      inputs: {
        body: {
          contentType: "application/json",
          schema: {
            email: "string",
            password: "string",
            username: "string",
          },
          required: true,
          description: "User registration data",
        },
      },
      outputs: {
        responses: [
          {
            statusCode: 201,
            description: "User registered successfully",
            schema: {
              user: generateUserResponseSchema(),
              accessToken: "string",
              refreshToken: "string",
            },
            contentType: "application/json",
            source: 'endpoint' as const,
          },
          {
            statusCode: 400,
            description: "Validation error or user already exists",
            schema: { error: "string", message: "string" },
            source: 'endpoint' as const,
          },
        ],
      },
      tags: ["auth", "authentication"],
      enabled: true,
      functionId: "auth-register-function",
      modelsRequired: [],
      servicesRequired: ["auth-service"],
      isStaticGenerated: true,
      updated: false,
      implementationSteps: [
        "Validate the request body data (email, password, username)",
        "Check if a user with the same email already exists in the database",
        "Hash the password using bcrypt",
        "Create a new user record in the database",
        "Generate JWT access token and refresh token",
        "Return the created user data with tokens as the response"
      ]
    });

    // POST /api/auth/login
    // Uses validateRequest helper function directly in routes, not the generic ValidationMiddleware
    endpoints.push({
      id: "auth-login-endpoint",
      method: HttpMethod.POST,
      path: "/api/auth/login",
      name: "Login",
      description: "Authenticate user with email and password, returns JWT tokens",
      accessLevel: EndpointAccessLevel.PUBLIC,
      requiresAuth: false,
      middlewareIds: [],
      inputs: {
        body: {
          contentType: "application/json",
          schema: {
            email: "string",
            password: "string",
          },
          required: true,
          description: "User credentials",
        },
      },
      outputs: {
        responses: [
          {
            statusCode: 200,
            description: "Login successful",
            schema: {
              user: generateUserResponseSchema(),
              accessToken: "string",
              refreshToken: "string",
            },
            contentType: "application/json",
            source: 'endpoint' as const,
          },
          {
            statusCode: 401,
            description: "Invalid credentials",
            schema: { error: "string", message: "string" },
            source: 'endpoint' as const,
          },
        ],
      },
      tags: ["auth", "authentication"],
      enabled: true,
      functionId: "auth-login-function",
      modelsRequired: [],
      servicesRequired: ["auth-service"],
      isStaticGenerated: true,
      updated: false,
      implementationSteps: [
        "Validate the request body data (email, password)",
        "Find the user in the database by email",
        "Compare the provided password with the hashed password in the database",
        "Generate JWT access token and refresh token",
        "Return the user data with tokens as the response"
      ]
    });
  }

  // These endpoints are always generated when authentication is enabled (regardless of method)
  // POST /api/auth/refresh - Refresh token endpoint
  // Uses validateRequest helper function directly in routes, not the generic ValidationMiddleware
  endpoints.push({
    id: "auth-refresh-token-endpoint",
    method: HttpMethod.POST,
    path: "/api/auth/refresh",
    name: "Refresh Access Token",
    description: "Generates a new access token using a valid refresh token",
    accessLevel: EndpointAccessLevel.PUBLIC,
    requiresAuth: false,
    middlewareIds: [],
    inputs: {
      body: {
        contentType: "application/json",
        schema: {
          refreshToken: "string",
        },
        required: true,
        description: "Refresh token data",
      },
    },
    outputs: {
      responses: [
        {
          statusCode: 200,
          description: "Token refreshed successfully",
          schema: { accessToken: "string" },
          contentType: "application/json",
          source: 'endpoint' as const,
        },
        {
          statusCode: 401,
          description: "Invalid or expired refresh token",
          schema: { error: "string", message: "string" },
          source: 'endpoint' as const,
        },
      ],
    },
    tags: ["auth", "authentication"],
    enabled: true,
    functionId: "auth-refresh-function",
    modelsRequired: [],
    servicesRequired: ["auth-service"],
    isStaticGenerated: true,
    updated: false,
    implementationSteps: [
      "Validate the request body data (refreshToken)",
      "Verify the refresh token is valid and not expired",
      "Generate a new JWT access token",
      "Return the new access token as the response"
    ]
  });

  // POST /api/auth/logout - Logout endpoint
  // Uses validateRequest helper function directly in routes, not the generic ValidationMiddleware
  endpoints.push({
    id: "auth-logout-endpoint",
    method: HttpMethod.POST,
    path: "/api/auth/logout",
    name: "Logout",
    description: "Invalidates the refresh token (if token blacklisting is implemented)",
    accessLevel: EndpointAccessLevel.PUBLIC,
    requiresAuth: false,
    middlewareIds: [],
    inputs: {
      body: {
        contentType: "application/json",
        schema: {
          refreshToken: "string",
        },
        required: true,
        description: "Refresh token to invalidate",
      },
    },
    outputs: {
      responses: [
        {
          statusCode: 200,
          description: "Logout successful",
          schema: { success: "boolean", message: "string" },
          contentType: "application/json",
          source: 'endpoint' as const,
        },
        {
          statusCode: 500,
          description: "Logout failed",
          schema: { error: "string", message: "string" },
          source: 'endpoint' as const,
        },
      ],
    },
    tags: ["auth", "authentication"],
    enabled: true,
    functionId: "auth-logout-function",
    modelsRequired: [],
    servicesRequired: ["auth-service"],
    isStaticGenerated: true,
    updated: false,
    implementationSteps: [
      "Validate the request body data (refreshToken)",
      "Invalidate the refresh token (add to blacklist if implemented)",
      "Return a success status as the response"
    ]
  });

  // GET /api/auth/me - Get current user endpoint (protected)
  // This is the ONLY auth endpoint that uses authMiddleware (as per authRoutes.ts template)
  endpoints.push({
    id: "auth-get-current-user-endpoint",
    method: HttpMethod.GET,
    path: "/api/auth/me",
    name: "Get Current User",
    description: "Returns the authenticated user's profile information",
    accessLevel: EndpointAccessLevel.PROTECTED,
    requiresAuth: true,
    middlewareIds: [authMiddlewareId],
    outputs: {
      responses: [
          {
            statusCode: 200,
            description: "User profile retrieved successfully",
            schema: { user: generateUserResponseSchema() },
            contentType: "application/json",
            source: 'endpoint' as const,
          },
        {
          statusCode: 500,
          description: "Server error",
          schema: { error: "string", message: "string" },
          source: 'endpoint' as const,
        },
      ],
    },
    tags: ["auth", "authentication"],
    enabled: true,
    functionId: "auth-get-current-user-function",
    modelsRequired: [],
    servicesRequired: ["auth-service"],
    isStaticGenerated: true,
    updated: false,
    implementationSteps: [
      "Extract the user ID from the authenticated token (via middleware)",
      "Find the user in the database by ID",
      "Return the user profile data as the response"
    ]
  });

  return endpoints;
}

/**
 * Connect FileUploadMiddleware to POST, PATCH, PUT endpoints of models with File properties
 * Endpoints with file type properties should be linked to middleware, not the service directly
 */
function connectFileUploadMiddlewareToEndpoints(
  endpoints: EndPointInterface[],
  models: ModelInterface[],
  middlewares: MiddlewareInterface[]
): void {
  const fileUploadMiddleware = middlewares.find((m) => m.id === "file-upload-middleware");
  if (!fileUploadMiddleware) return;

  // Create a map of model names to whether they have File properties
  const modelHasFile = new Map<string, boolean>();
  models.forEach((model) => {
    const hasFile = model.properties.some((p) => p.type === ModelPropertyType.File);
    modelHasFile.set(model.name, hasFile);
  });

  // Connect FileUploadMiddleware to POST, PATCH, PUT endpoints of models with File properties
  endpoints.forEach((endpoint) => {
    if (!endpoint.modelName) return;

    const hasFile = modelHasFile.get(endpoint.modelName) || false;
    const isFileMethod = endpoint.method === HttpMethod.POST ||
      endpoint.method === HttpMethod.PATCH ||
      endpoint.method === HttpMethod.PUT;

    if (hasFile && isFileMethod) {
      // Add file-upload-middleware to middlewareIds array (not servicesRequired)
      if (!endpoint.middlewareIds) {
        endpoint.middlewareIds = [];
      }
      if (!endpoint.middlewareIds.includes("file-upload-middleware")) {
        endpoint.middlewareIds.push("file-upload-middleware");
      }
    }
  });
}

/**
 * Connect file-service only to FileUploadMiddleware
 * The file service should only be linked to the middleware, not directly to endpoints
 */
function connectFileServiceToMiddleware(
  services: ServiceInterface[],
  middlewares: MiddlewareInterface[]
): void {
  const fileService = services.find((s) => s.id === "FileService");
  const fileUploadMiddleware = middlewares.find((m) => m.id === "file-upload-middleware");

  if (!fileService || !fileUploadMiddleware) return;

  // Link file-service to FileUploadMiddleware via servicesRequired
  // This ensures the middleware can use the file service
  if (!fileUploadMiddleware.servicesRequired) {
    fileUploadMiddleware.servicesRequired = [];
  }
  if (!fileUploadMiddleware.servicesRequired.includes("FileService")) {
    fileUploadMiddleware.servicesRequired.push("FileService");
  }
}

/**
 * Inject middleware response schemas into endpoint outputs
 * For each endpoint, look up its middlewareIds, find those middlewares,
 * and merge their failedResponses into the endpoint's outputs.responses
 * with source='middleware' and sourceName set to the middleware name.
 * This gives the endpoint node a complete picture of all possible response outcomes.
 */
function injectMiddlewareResponseSchemas(
  endpoints: EndPointInterface[],
  middlewares: MiddlewareInterface[]
): void {
  // Build a middleware lookup map for O(1) access
  const middlewareMap = new Map<string, MiddlewareInterface>();
  middlewares.forEach(mw => middlewareMap.set(mw.id, mw));

  endpoints.forEach(endpoint => {
    if (!endpoint.middlewareIds || endpoint.middlewareIds.length === 0) return;

    // Initialize outputs if not present
    if (!endpoint.outputs) {
      endpoint.outputs = { responses: [] };
    }

    // Track existing status codes to avoid exact duplicates from the same source
    const existingStatusCodes = new Set(
      endpoint.outputs.responses.map(r => `${r.statusCode}-${r.source || 'endpoint'}`)
    );

    endpoint.middlewareIds.forEach(middlewareId => {
      const middleware = middlewareMap.get(middlewareId);
      if (!middleware) return;

      // Inject failedResponses from middleware
      if (middleware.failedResponses && middleware.failedResponses.length > 0) {
        middleware.failedResponses.forEach(failedResp => {
          const key = `${failedResp.statusCode}-middleware-${middleware.middlewareName}`;
          if (!existingStatusCodes.has(key)) {
            endpoint.outputs!.responses.push({
              statusCode: failedResp.statusCode,
              description: failedResp.message || `${middleware.middlewareName} error`,
              schema: failedResp.schema || { error: "string", message: "string" },
              contentType: "application/json",
              source: 'middleware',
              sourceName: middleware.middlewareName,
            });
            existingStatusCodes.add(key);
          }
        });
      }
    });
  });
}

/**
 * Populate requirement arrays for endpoints after they are created
 * This ensures all endpoints have proper requirement arrays for edge creation
 */
function populateEndpointRequirements(
  endpoints: EndPointInterface[],
  models: ModelInterface[]
): void {
  // Create a map of model names to model IDs (lowercase)
  const modelNameToId = new Map<string, string>();
  models.forEach((model) => {
    modelNameToId.set(model.name, model.name.toLowerCase());
  });

  endpoints.forEach((endpoint) => {
    // Populate modelsRequired from modelName (use model ID format: lowercase)
    if (endpoint.modelName) {
      if (!endpoint.modelsRequired) {
        endpoint.modelsRequired = [];
      }
      const modelId = modelNameToId.get(endpoint.modelName) || endpoint.modelName.toLowerCase();
      if (!endpoint.modelsRequired.includes(modelId)) {
        endpoint.modelsRequired.push(modelId);
      }
    }

    // Initialize servicesRequired if not present
    if (!endpoint.servicesRequired) {
      endpoint.servicesRequired = [];
    }
  });
}

/**
 * Route relationship information
 * Maps routes to their associated models, middlewares, and endpoints
 */
export interface RouteRelationship {
  /** Route file name (e.g., "User.routes.ts") */
  routeFileName: string;
  /** Route base path (e.g., "/api/users") */
  routePath: string;
  /** Model name this route is for */
  modelName: string;
  /** Model ID */
  modelId: string;
  /** All endpoints using this route */
  endpointIds: string[];
  /** Unique middleware IDs used by all endpoints in this route */
  middlewareIds: string[];
  /** All middleware objects used by this route */
  middlewares: MiddlewareInterface[];
  /** All endpoints using this route */
  endpoints: EndPointInterface[];
}

/**
 * Extract route base path from endpoint path
 * Example: "/api/users/:id" -> "/api/users"
 */
function extractRouteBasePath(path: string): string {
  // Extract base path up to the last segment before parameters
  // Handle cases like "/api/users/:id" -> "/api/users"
  // and "/api/posts/:postId/comments" -> "/api/posts"
  const segments = path.split("/");
  const baseSegments: string[] = [];

  for (const segment of segments) {
    if (segment.startsWith(":")) {
      break; // Stop at first path parameter
    }
    baseSegments.push(segment);
  }

  return baseSegments.join("/") || "/";
}

/**
 * Get route file name from model name
 * Example: "User" -> "User.routes.ts"
 */
function getRouteFileName(modelName: string): string {
  return `${modelName}.routes.ts`;
}

/**
 * Build route relationships from models, endpoints, and middlewares
 * This links all routes to their associated models, middlewares, and endpoints
 */
export function buildRouteRelationships(
  models: ModelInterface[],
  endpoints: EndPointInterface[],
  middlewares: MiddlewareInterface[],
): RouteRelationship[] {
  const relationships: RouteRelationship[] = [];

  // Create a map of middleware by ID for quick lookup
  const middlewareMap = new Map<string, MiddlewareInterface>();
  middlewares.forEach((mw) => {
    middlewareMap.set(mw.id, mw);
  });

  // Group endpoints by their route base path
  const endpointsByRoute = new Map<string, EndPointInterface[]>();

  endpoints.forEach((endpoint) => {
    const routeBasePath = extractRouteBasePath(endpoint.path);
    if (!endpointsByRoute.has(routeBasePath)) {
      endpointsByRoute.set(routeBasePath, []);
    }
    endpointsByRoute.get(routeBasePath)!.push(endpoint);
  });

  // Build relationships for each model
  models.forEach((model) => {
    const modelName = model.name;
    const modelId = model.name.toLowerCase();

    // Determine the route base path for this model
    const routeBasePath = `/api/${modelName.toLowerCase()}`;

    // Get all endpoints for this route
    const routeEndpoints = endpointsByRoute.get(routeBasePath) || [];

    // Collect unique middleware IDs from all endpoints using middlewareRequired array
    const middlewareIdSet = new Set<string>();
    routeEndpoints.forEach((endpoint) => {
      const mwIds = endpoint.middlewareIds || [];
      mwIds.forEach((id: string) => middlewareIdSet.add(id));
    });

    const middlewareIds = Array.from(middlewareIdSet);
    const routeMiddlewares = middlewareIds
      .map((id) => middlewareMap.get(id))
      .filter((mw): mw is MiddlewareInterface => mw !== undefined);

    // Create route relationship
    const relationship: RouteRelationship = {
      routeFileName: getRouteFileName(modelName),
      routePath: routeBasePath,
      modelName,
      modelId,
      endpointIds: routeEndpoints.map((e) => e.id),
      middlewareIds,
      middlewares: routeMiddlewares,
      endpoints: routeEndpoints,
    };

    relationships.push(relationship);
  });

  // Also handle endpoints that don't match a model route (custom routes)
  endpointsByRoute.forEach((routeEndpoints, routePath) => {
    // Check if this route is already handled by a model
    const isModelRoute = relationships.some(
      (rel) => rel.routePath === routePath
    );

    if (!isModelRoute && routeEndpoints.length > 0) {
      // This is a custom route (not tied to a specific model)
      // Extract model name from endpoint if available
      const firstEndpoint = routeEndpoints[0];
      const modelName = firstEndpoint.modelName || "Custom";

      const middlewareIdSet = new Set<string>();
      routeEndpoints.forEach((endpoint) => {
        const mwIds = endpoint.middlewareIds || [];
        mwIds.forEach((id: string) => middlewareIdSet.add(id));
      });

      const middlewareIds = Array.from(middlewareIdSet);
      const routeMiddlewares = middlewareIds
        .map((id) => middlewareMap.get(id))
        .filter((mw): mw is MiddlewareInterface => mw !== undefined);

      // Extract route name from path (e.g., "/api/custom/feature" -> "Custom")
      const routeName = extractRouteName(routePath);

      const relationship: RouteRelationship = {
        routeFileName: `${routeName}.routes.ts`,
        routePath,
        modelName,
        modelId: routeName.toLowerCase(),
        endpointIds: routeEndpoints.map((e) => e.id),
        middlewareIds,
        middlewares: routeMiddlewares,
        endpoints: routeEndpoints,
      };

      relationships.push(relationship);
    }
  });

  return relationships;
}


/**
 * Extract route name from path
 * Example: "/api/custom/feature" -> "Custom"
 */
function extractRouteName(path: string): string {
  // Remove /api/ prefix and extract first meaningful segment
  const segments = path.split("/").filter((s) => s && s !== "api");
  if (segments.length === 0) {
    return "Custom";
  }

  // Capitalize first letter
  const name = segments[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

