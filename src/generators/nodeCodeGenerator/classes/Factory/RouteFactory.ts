// RouteFactory.ts
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { swaggerTemplate } from "@/generators/nodeCodeGenerator/templates/swaggerTemplate";
import { logM } from '@/managers/LogManager';

/**
 * Route configuration interface
 */
interface RouteConfig {
  hasFileFields: boolean;
  hasAuthentication: boolean;
  fileFieldNames: string[];
  modelName: string;
}

/**
 * Middleware chain builder
 */
class MiddlewareChain {
  private middlewares: string[] = [];
  private hasRBAC: boolean = false;

  addAuth(enabled: boolean): this {
    if (enabled) {
      this.middlewares.push("authMiddleware");
    }
    return this;
  }

  addRBAC(enabled: boolean): this {
    if (enabled) {
      this.hasRBAC = true;
      this.middlewares.push("rbacAccessMiddleware");
      this.middlewares.push("rbacKeyFilterMiddleware");
    }
    return this;
  }

  addFileUpload(enabled: boolean): this {
    if (enabled) {
      this.middlewares.push("...fileUploadMiddleware");
    }
    return this;
  }

  addValidation(schemaName: string): this {
    this.middlewares.push(`validateRequest(${schemaName})`);
    return this;
  }

  build(): string {
    return this.middlewares.length > 0 ? ` ${this.middlewares.join(", ")},` : "";
  }
}

class RouteFactory extends CodeFactory {
  /**
   * Generates route files for all models
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];

    // Generate individual route files
    for (const model of this.models) {
      const config = this.buildRouteConfig(model);
      const code = this.generateRoutes(model, config);
      const fileName = `${model.name}.routes.ts`;
      const filePath = "src/routes";

      codeDataArr.push({ code, fileName, filePath });
    }

    // Generate index file for route aggregation
    const indexCode = this.generateRoutesIndex();
    codeDataArr.push({
      code: indexCode,
      fileName: "index.ts",
      filePath: "src/routes",
    });

    // Generate Swagger documentation
    const swaggerDocs = this.generateSwaggerDocumentation();
    codeDataArr.push({
      code: swaggerDocs,
      fileName: "swagger.json",
      filePath: "src/docs",
    });

    // Generate Swagger setup file
    const swaggerSetup = this.generateSwaggerSetup();
    codeDataArr.push({
      code: swaggerSetup,
      fileName: "swagger.ts",
      filePath: "src/config",
    });

    return codeDataArr;
  }

  /**
   * Builds route configuration from model
   */
  private buildRouteConfig(model: ModelInterface): RouteConfig {
    const fileProperties = model.properties.filter(
      (prop) => prop.type === ModelPropertyType.File
    );

    return {
      hasFileFields: fileProperties.length > 0,
      hasAuthentication: Boolean(this.metaData?.authentication),
      fileFieldNames: fileProperties.map((prop) => prop.name),
      modelName: model.name,
    };
  }

  /**
   * Generates imports section
   */
  private generateImports(config: RouteConfig): string {
    const imports: string[] = [
      "import { Router } from 'express';",
      `import {
  create${config.modelName},
  get${config.modelName},
  update${config.modelName},
  delete${config.modelName},
  getAll${config.modelName}s,
  bulkCreate${config.modelName}s,
  bulkDelete${config.modelName}s,
  patch${config.modelName},
} from '@/src/controllers/${config.modelName}.controller';`,
      `import { ${config.modelName}Schema, ${config.modelName}UpdateSchema, ${config.modelName}PatchSchema } from '@/src/validators/${config.modelName}Schema';`,
      "import { validateRequest } from '@/src/middlewares/validationMiddleware';",
    ];

    if (config.hasAuthentication) {
      imports.push(
        "import { authMiddleware } from '@/src/middlewares/authMiddleware';"
      );
    }

    if (this.metaData?.rbac?.enabled && config.hasAuthentication) {
      imports.push(
        "import { rbacAccessMiddleware } from '@/src/middlewares/rbacAccessMiddleware';"
      );
      imports.push(
        "import { rbacKeyFilterMiddleware } from '@/src/middlewares/rbacKeyFilterMiddleware';"
      );
    }

    if (config.hasFileFields) {
      imports.push(
        "import { fileUploadMiddleware, handleMulterError } from '@/src/middlewares/fileUploadMiddleware';"
      );
    }

    return imports.join("\n");
  }

  /**
   * Builds middleware chain for a route
   */
  private buildMiddlewareChain(
    config: RouteConfig,
    options: {
      requireAuth?: boolean;
      requireFiles?: boolean;
      validationSchema?: string;
    }
  ): string {
    const chain = new MiddlewareChain();

    chain
      .addAuth(config.hasAuthentication && (options.requireAuth ?? true))
      .addRBAC(this.metaData?.rbac?.enabled && config.hasAuthentication && (options.requireAuth ?? true) || false)
      .addFileUpload(config.hasFileFields && (options.requireFiles ?? false));

    if (options.validationSchema) {
      chain.addValidation(options.validationSchema);
    }

    return chain.build();
  }

  /**
   * Generates route definitions
   */
  private generateRoutes(model: ModelInterface, config: RouteConfig): string {
    const imports = this.generateImports(config);

    // Middleware chains for different operations
    const createMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: true,
      validationSchema: `${config.modelName}Schema`,
    });

    const updateMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: true,
      validationSchema: `${config.modelName}UpdateSchema`,
    });

    const patchMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: true,
      validationSchema: `${config.modelName}PatchSchema`,
    });

    const getMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: false,
    });

    const deleteMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: false,
    });

    const bulkCreateMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: true,
    });

    const bulkDeleteMiddleware = this.buildMiddlewareChain(config, {
      requireFiles: false,
    });

    return `${imports}

const router = Router();

/**
 * @route   POST /api/${model.name.toLowerCase()}
 * @desc    Create a new ${model.name}
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.post('/',${createMiddleware} create${config.modelName});

/**
 * @route   GET /api/${model.name.toLowerCase()}/:id
 * @desc    Get ${model.name} by ID
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.get('/:id',${getMiddleware} get${config.modelName});

/**
 * @route   PUT /api/${model.name.toLowerCase()}/:id
 * @desc    Update ${model.name} (full update)
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.put('/:id',${updateMiddleware} update${config.modelName});

/**
 * @route   PATCH /api/${model.name.toLowerCase()}/:id
 * @desc    Partially update ${model.name}
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.patch('/:id',${patchMiddleware} patch${config.modelName});

/**
 * @route   DELETE /api/${model.name.toLowerCase()}/:id
 * @desc    Delete ${model.name}
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.delete('/:id',${deleteMiddleware} delete${config.modelName});

/**
 * @route   GET /api/${model.name.toLowerCase()}
 * @desc    Get all ${model.name}s with optional filtering and includes
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 * @query   {string} [include] - Comma-separated list of relations to include
 * @query   {any} [field] - Any model field to filter by
 */
router.get('/',${getMiddleware} getAll${config.modelName}s);

/**
 * @route   POST /api/${model.name.toLowerCase()}/bulk
 * @desc    Bulk create ${model.name}s
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.post('/bulk',${bulkCreateMiddleware} bulkCreate${config.modelName}s);

/**
 * @route   DELETE /api/${model.name.toLowerCase()}/bulk
 * @desc    Bulk delete ${model.name}s
 * @access  ${config.hasAuthentication ? "Private" : "Public"}
 */
router.delete('/bulk',${bulkDeleteMiddleware} bulkDelete${config.modelName}s);

${config.hasFileFields ? `
/**
 * File upload error handler
 * Must be placed after all routes that use file upload
 */
router.use(handleMulterError);
` : ""}
/**
 * Custom routes
 * Add your custom route definitions below
 * Example:
 * router.post('/custom',${getMiddleware} customHandler);
 */
// **CUSTOM_ROUTE_CODE**

export default router;
`;
  }

  /**
   * Generates routes index file for aggregating all routes
   * @param aiRoutes - Optional AI-generated route metadata
   */
  private generateRoutesIndex(aiRoutes?: import("@/interfaces/codeGeneratorInterfaces/AIPipelineInterface").RouteRegisterInfo[]): string {
    // Collect all route names to check for duplicates
    const routeNames = new Set<string>();

    // CRUD route imports (deduplicated)
    const crudImports: string[] = [];
    const crudRegistrations: string[] = [];
    const crudExports: string[] = [];

    this.models.forEach((model) => {
      const routeName = `${model.name.toLowerCase()}Routes`;
      if (!routeNames.has(routeName)) {
        routeNames.add(routeName);
        crudImports.push(`import ${routeName} from './${model.name}.routes';`);
        crudRegistrations.push(`  app.use('/api/${model.name.toLowerCase()}', ${routeName});`);
        crudExports.push(`  ${routeName}`);
      }
    });

    // AI-generated route imports and registrations (deduplicated)
    const aiImports: string[] = [];
    const aiRegistrations: string[] = [];
    const aiExports: string[] = [];

    if (aiRoutes && aiRoutes.length > 0) {
      aiRoutes.forEach((route) => {
        if (!routeNames.has(route.importName)) {
          routeNames.add(route.importName);
          aiImports.push(`import ${route.importName} from '${route.importPath}';`);
          aiRegistrations.push(`  app.use('${route.route}', ${route.importName});`);
          aiExports.push(`  ${route.importName}`);
        } else {
          logM.warn(`⚠️  Skipping duplicate route import: ${route.importName}`);
        }
      });
    }

    // Combine all imports (CRUD first, then AI)
    const allImports = [...crudImports, ...aiImports].join("\n");

    // Combine all registrations

    // Combine all exports
    const allExports = [...crudExports, ...aiExports].join(",\n");

    const hasAiRoutes = aiImports.length > 0;

    return `import { Express } from 'express';
${allImports}

/**
 * Register all routes
 * @param app - Express application instance
 */
export const registerRoutes = (app: Express): void => {
  // CRUD-generated routes
${crudRegistrations.join("\n")}${hasAiRoutes
        ? `

  // AI-generated routes
${aiRegistrations.join("\n")}`
        : ""
      }
};

/**
 * Export individual routes for testing
 */
export {
${allExports}
};
`;
  }

  /**
   * Public method to generate routes index with AI routes
   * @param aiRoutes - AI-generated route metadata
   */
  public generateRoutesIndexWithAIRoutes(
    aiRoutes: import("@/interfaces/codeGeneratorInterfaces/AIPipelineInterface").RouteRegisterInfo[]
  ): string {
    return this.generateRoutesIndex(aiRoutes);
  }

  /**
   * Adds custom routes to generated route code
   * @param customCode - Custom route code to inject
   * @param baseCode - Base route code
   */
  private addCustomRoutes(customCode: string, baseCode: string): string {
    return baseCode.replace("// **CUSTOM_ROUTE_CODE**", customCode);
  }

  /**
   * Generates property schema for Swagger
   */
  private generateSwaggerPropertySchema(property: any): any {
    const schema: any = {};

    switch (property.type) {
      case ModelPropertyType.String:
        schema.type = "string";
        if (property.minLength) schema.minLength = property.minLength;
        if (property.maxLength) schema.maxLength = property.maxLength;
        if (property.match) schema.pattern = property.match;
        if (property.enum) schema.enum = property.enum;
        break;
      case ModelPropertyType.Integer:
        schema.type = property.isArray ? "array" : "number";
        if (property.min !== undefined) schema.minimum = property.min;
        if (property.max !== undefined) schema.maximum = property.max;
        if (property.isArray) {
          schema.items = { type: "number" };
        }
        break;
      case ModelPropertyType.Float:
        schema.type = property.isArray ? "array" : "number";
        if (property.min !== undefined) schema.minimum = property.min;
        if (property.max !== undefined) schema.maximum = property.max;
        if (property.isArray) {
          schema.items = { type: "number" };
        }
        break;
      case ModelPropertyType.Boolean:
        schema.type = "boolean";
        break;
      case ModelPropertyType.Date:
        schema.type = "string";
        schema.format = "date-time";
        schema.example = "2024-01-01T00:00:00.000Z";
        break;
      case ModelPropertyType.File:
        schema.type = "string";
        schema.format = "uri";
        schema.description = "URL to uploaded file";
        break;
      case ModelPropertyType.Reference:
        if (property.isArray) {
          schema.type = "array";
          schema.items = {
            oneOf: [
              { type: "integer", description: `${property.reference} ID` },
              { $ref: `#/components/schemas/${property.reference}` },
            ],
          };
        } else {
          schema.oneOf = [
            { type: "integer", description: `${property.reference} ID` },
            { $ref: `#/components/schemas/${property.reference}` },
          ];
        }
        break;
      default:
        schema.type = "string";
    }

    if (property.default !== undefined) {
      schema.default = property.default;
    }

    if (!property.required) {
      schema.nullable = true;
    }

    return schema;
  }

  /**
   * Generates Swagger schema for a model
   */
  private generateSwaggerModelSchema(model: ModelInterface): any {
    const properties: any = {};
    const required: string[] = [];

    for (const prop of model.properties) {
      properties[prop.name] = this.generateSwaggerPropertySchema(prop);

      if (prop.required) {
        required.push(prop.name);
      }
    }

    // Add timestamp fields if enabled
    if (model.options?.timestamps) {
      properties.createdAt = {
        type: "string",
        format: "date-time",
        description: "Auto-generated creation timestamp",
        readOnly: true,
      };
      properties.updatedAt = {
        type: "string",
        format: "date-time",
        description: "Auto-generated update timestamp",
        readOnly: true,
      };
    }

    return {
      type: "object",
      properties,
      required: required.length > 0 ? required : undefined,
    };
  }

  /**
   * Generates multipart/form-data schema including all model fields
   */
  private generateMultipartSchema(model: ModelInterface, config: RouteConfig): any {
    const properties: any = {};
    const required: string[] = [];

    // Add all model properties
    for (const prop of model.properties) {
      if (prop.type === ModelPropertyType.File) {
        // File fields
        properties[prop.name] = {
          type: "string",
          format: "binary",
          description: `Upload ${prop.name} file`,
        };
      } else if (prop.type === ModelPropertyType.Reference) {
        // Reference fields should be IDs (or array of IDs for array references)
        if (prop.isArray) {
          properties[prop.name] = {
            type: "array",
            items: { type: "integer" },
            description: `Array of ${prop.reference} IDs (comma-separated in form data)`,
          };
        } else {
          properties[prop.name] = {
            type: "integer",
            description: `ID of referenced ${prop.reference}`,
          };
        }
      } else if (prop.type === ModelPropertyType.String) {
        properties[prop.name] = {
          type: "string",
          description: prop.name,
        };
        if (prop.minLength) properties[prop.name].minLength = prop.minLength;
        if (prop.maxLength) properties[prop.name].maxLength = prop.maxLength;
        if (prop.enum) properties[prop.name].enum = prop.enum;
      } else if (prop.type === ModelPropertyType.Integer || prop.type === ModelPropertyType.Float) {
        if (prop.isArray) {
          properties[prop.name] = {
            type: "array",
            items: { type: "number" },
            description: `Array of numbers (comma-separated in form data)`,
          };
        } else {
          properties[prop.name] = {
            type: "number",
            description: prop.name,
          };
          if (prop.min !== undefined) properties[prop.name].minimum = prop.min;
          if (prop.max !== undefined) properties[prop.name].maximum = prop.max;
        }
      } else if (prop.type === ModelPropertyType.Boolean) {
        properties[prop.name] = {
          type: "boolean",
          description: `${prop.name} (true/false or 1/0)`,
        };
      } else if (prop.type === ModelPropertyType.Date) {
        properties[prop.name] = {
          type: "string",
          format: "date-time",
          description: `${prop.name} in ISO 8601 format`,
          example: "2024-01-01T00:00:00.000Z",
        };
      } else {
        // Fallback for any other types
        properties[prop.name] = {
          type: "string",
          description: prop.name,
        };
      }

      if (prop.required) {
        required.push(prop.name);
      }
    }

    return {
      type: "object",
      properties,
      required: required.length > 0 ? required : undefined,
    };
  }

  /**
   * Generates Swagger path definitions for a model
   */
  private generateSwaggerPaths(model: ModelInterface, config: RouteConfig): any {
    const basePath = `/api/${model.name.toLowerCase()}`;
    const paths: any = {};

    const securityScheme = config.hasAuthentication
      ? [{ bearerAuth: [] }]
      : [];

    const fileUploadContent = config.hasFileFields
      ? {
        "multipart/form-data": {
          schema: this.generateMultipartSchema(model, config),
        },
      }
      : undefined;

    // POST /api/model - Create
    paths[basePath] = {
      post: {
        tags: [model.name],
        summary: `Create a new ${model.name}`,
        description: `Creates a new ${model.name} instance`,
        security: securityScheme,
        requestBody: {
          required: true,
          content: fileUploadContent || {
            "application/json": {
              schema: { $ref: `#/components/schemas/${model.name}` },
            },
          },
        },
        responses: {
          201: {
            description: `${model.name} created successfully`,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: `#/components/schemas/${model.name}` },
                  },
                },
              },
            },
          },
          400: {
            description: "Validation error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ValidationError" },
              },
            },
          },
          401: {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      get: {
        tags: [model.name],
        summary: `Get all ${model.name}s with optional filtering`,
        description: `Retrieves ${model.name}s with support for filtering by any field and dynamic relation includes`,
        security: securityScheme,
        parameters: [
          {
            name: "include",
            in: "query",
            schema: { type: "string" },
            description: "Comma-separated list of relations to include (e.g., 'user,posts')",
            example: model.properties.filter((prop: ModelPropertyInterface) => prop.type === ModelPropertyType.Reference).map((prop: ModelPropertyInterface) => prop.name).join(",Something for test"),
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
            description: "Page number",
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10 },
            description: "Items per page",
          },
          {
            name: "sort",
            in: "query",
            schema: { type: "string" },
            description: "Sort field (prefix with - for descending)",
          },
        ],
        responses: {
          200: {
            description: "List retrieved successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: { $ref: `#/components/schemas/${model.name}` },
                    },
                    pagination: {
                      type: "object",
                      properties: {
                        page: { type: "integer" },
                        limit: { type: "integer" },
                        total: { type: "integer" },
                        pages: { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    // GET /api/model/:id - Get by ID
    paths[`${basePath}/{id}`] = {
      get: {
        tags: [model.name],
        summary: `Get ${model.name} by ID`,
        description: `Retrieves a single ${model.name} by its ID`,
        security: securityScheme,
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
            description: `${model.name} ID`,
          },
        ],
        responses: {
          200: {
            description: `${model.name} found`,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: `#/components/schemas/${model.name}` },
                  },
                },
              },
            },
          },
          404: {
            description: `${model.name} not found`,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      put: {
        tags: [model.name],
        summary: `Update ${model.name}`,
        description: `Updates all fields of a ${model.name}`,
        security: securityScheme,
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        requestBody: {
          required: true,
          content: fileUploadContent || {
            "application/json": {
              schema: { $ref: `#/components/schemas/${model.name}` },
            },
          },
        },
        responses: {
          200: {
            description: "Updated successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: `#/components/schemas/${model.name}` },
                  },
                },
              },
            },
          },
          404: { description: "Not found" },
        },
      },
      patch: {
        tags: [model.name],
        summary: `Partially update ${model.name}`,
        description: `Updates specific fields of a ${model.name}`,
        security: securityScheme,
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        requestBody: {
          required: true,
          content: fileUploadContent || {
            "application/json": {
              schema: {
                type: "object",
                properties: this.generateSwaggerModelSchema(model).properties,
              },
            },
          },
        },
        responses: {
          200: {
            description: "Patched successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: { $ref: `#/components/schemas/${model.name}` },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        tags: [model.name],
        summary: `Delete ${model.name}`,
        description: `Deletes a ${model.name} by ID`,
        security: securityScheme,
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: {
            description: "Deleted successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    message: { type: "string", example: `${model.name} deleted successfully` },
                  },
                },
              },
            },
          },
          404: { description: "Not found" },
        },
      },
    };

    // POST /api/model/bulk - Bulk Create
    paths[`${basePath}/bulk`] = {
      post: {
        tags: [model.name],
        summary: `Bulk create ${model.name}s`,
        description: `Creates multiple ${model.name}s in a single request`,
        security: securityScheme,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: `#/components/schemas/${model.name}` },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Bulk creation successful",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: { $ref: `#/components/schemas/${model.name}` },
                    },
                    count: { type: "integer" },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        tags: [model.name],
        summary: `Bulk delete ${model.name}s`,
        description: `Deletes multiple ${model.name}s by IDs`,
        security: securityScheme,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  ids: {
                    type: "array",
                    items: { type: "integer" },
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Bulk deletion successful",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: true },
                    message: { type: "string" },
                    count: { type: "integer" },
                  },
                },
              },
            },
          },
        },
      },
    };

    return paths;
  }

  /**
   * Merges AI-generated Swagger documentation with CRUD Swagger docs
   * @param aiSwaggerDocs - AI-generated swagger path documentation
   */
  private mergeSwaggerPaths(
    crudPaths: any,
    aiSwaggerDocs?: Record<string, any>
  ): any {
    if (!aiSwaggerDocs) {
      return crudPaths;
    }

    // Merge AI paths into CRUD paths
    const mergedPaths = { ...crudPaths };

    for (const [path, pathDoc] of Object.entries(aiSwaggerDocs)) {
      if (mergedPaths[path]) {
        // If path exists, merge methods
        mergedPaths[path] = {
          ...mergedPaths[path],
          ...pathDoc,
        };
      } else {
        // Add new path
        mergedPaths[path] = pathDoc;
      }
    }

    return mergedPaths;
  }

  /**
   * Extracts unique tags from AI Swagger docs
   * @param aiSwaggerDocs - AI-generated swagger documentation
   */
  private extractAITags(aiSwaggerDocs?: Record<string, any>): string[] {
    if (!aiSwaggerDocs) {
      return [];
    }

    const tagSet = new Set<string>();

    for (const pathDoc of Object.values(aiSwaggerDocs)) {
      if (typeof pathDoc === 'object' && pathDoc !== null) {
        for (const methodDoc of Object.values(pathDoc)) {
          if (
            typeof methodDoc === 'object' &&
            methodDoc !== null &&
            'tags' in methodDoc &&
            Array.isArray(methodDoc.tags)
          ) {
            methodDoc.tags.forEach((tag: any) => {
              if (typeof tag === 'string') {
                tagSet.add(tag);
              }
            });
          }
        }
      }
    }

    return Array.from(tagSet);
  }

  /**
   * Generates complete Swagger documentation
   * @param aiSwaggerDocs - Optional AI-generated swagger documentation
   */
  private generateSwaggerDocumentation(
    aiSwaggerDocs?: { paths?: Record<string, any>; components?: Record<string, any> }
  ): string {
    const schemas: any = {};
    const paths: any = {};
    const tags: any[] = [];

    // **FIX: Only generate Auth documentation if authentication is enabled**
    if (this.metaData?.authentication) {
      // Add Auth schemas
      schemas.AuthRequest = {
        type: "object",
        properties: {
          username: { type: "string", example: "user_name" },
          email: { type: "string", format: "email", example: "user@example.com" },
          password: { type: "string", format: "password", example: "yourpassword" },
        },
        required: ["email", "password"],
      };

      schemas.AuthResponse = {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Authentication successful" },
          token: { type: "string", example: "jwt_token_here" },
          refreshToken: { type: "string", example: "refresh_token_here" },
          user: {
            type: "object",
            properties: {
              id: { type: "integer", example: 1 },
              email: { type: "string", example: "user@example.com" },
              // Add more user fields as needed
            },
          },
        },
      };

      schemas.AuthError = {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string", example: "Invalid credentials" },
        },
      };

      // Add Auth paths
      paths["/auth/login"] = {
        post: {
          tags: ["Auth"],
          summary: "User login",
          description: "Authenticate user and return JWT token. On successful authorization, the token is set in an HttpOnly cookie and also returned in the response body.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthRequest" },
              },
            },
          },
          responses: {
            200: {
              description: "Login successful",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } },
              headers: { "Set-Cookie": { description: "JWT token set in HttpOnly cookie", schema: { type: "string" } } },
            },
            401: {
              description: "Invalid credentials",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AuthError" } } },
            },
          },
        },
      };

      paths["/auth/register"] = {
        post: {
          tags: ["Auth"],
          summary: "User registration",
          description: "Register a new user and return JWT token. On successful registration, the token is set in an HttpOnly cookie and also returned in the response body.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthRequest" },
              },
            },
          },
          responses: {
            201: {
              description: "Registration successful",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } } },
              headers: { "Set-Cookie": { description: "JWT token set in HttpOnly cookie", schema: { type: "string" } } },
            },
            400: {
              description: "Registration error",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AuthError" } } },
            },
          },
        },
      };

      paths["/auth/logout"] = {
        post: {
          tags: ["Auth"],
          summary: "User logout",
          description: "Logs out the user and clears the authentication token cookie.",
          responses: {
            200: {
              description: "Logout successful",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      message: { type: "string", example: "Logged out successfully" },
                    },
                  },
                },
              },
              headers: { "Set-Cookie": { description: "Clears the JWT token cookie", schema: { type: "string" } } },
            },
          },
        },
      };

      // Add the "Auth" tag
      tags.push({
        name: "Auth",
        description: "Authentication endpoints (login, register, logout). On successful login/register, the JWT token is set in an HttpOnly cookie and also returned in the response body.",
      });
    }

    // Generate schemas and paths for each model
    for (const model of this.models) {
      const config = this.buildRouteConfig(model);

      schemas[model.name] = this.generateSwaggerModelSchema(model);

      const modelPaths = this.generateSwaggerPaths(model, config);
      Object.assign(paths, modelPaths);

      tags.push({
        name: model.name,
        description: `${model.name} management endpoints`,
      });
    }

    // Merge AI-generated swagger documentation
    const mergedPaths = this.mergeSwaggerPaths(paths, aiSwaggerDocs?.paths);

    // Add AI tags
    const aiTags = this.extractAITags(aiSwaggerDocs?.paths);
    aiTags.forEach((tagName) => {
      if (!tags.find((t) => t.name === tagName)) {
        tags.push({
          name: tagName,
          description: `${tagName} endpoints (AI-generated)`,
        });
      }
    });

    // Add common error schemas
    schemas.Error = {
      type: "object",
      properties: {
        success: { type: "boolean", example: false },
        error: { type: "string" },
        message: { type: "string" },
      },
    };

    schemas.ValidationError = {
      type: "object",
      properties: {
        success: { type: "boolean", example: false },
        error: { type: "string", example: "Validation failed" },
        message: { type: "string" },
        details: {
          type: "array",
          items: {
            type: "object",
            properties: {
              field: { type: "string" },
              message: { type: "string" },
              code: { type: "string" },
            },
          },
        },
      },
    };

    const swaggerDoc = {
      openapi: "3.0.0",
      info: {
        title: "API Documentation",
        version: "1.0.0",
        description: `Comprehensive API documentation for the Generated Application`,
        contact: {
          name: "API Support",
          email: "support@example.com",
        },
      },
      servers: [
        {
          url: "http://localhost:4000",
          description: "Development server",
        },
        {
          url: "https://api.example.com",
          description: "Production server",
        },
      ],
      tags,
      paths: mergedPaths,
      components: {
        ...(aiSwaggerDocs?.components || {}),
        schemas,
        securitySchemes: this.metaData?.authentication
          ? {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
              description: "Enter your JWT token",
            },
            ...((aiSwaggerDocs?.components?.securitySchemes) || {}),
          }
          : (aiSwaggerDocs?.components?.securitySchemes || undefined),
      },
    };

    return JSON.stringify(swaggerDoc, null, 2);
  }

  /**
   * Generates Swagger setup file for Express
   */
  private generateSwaggerSetup(): string {
    return swaggerTemplate
  }

  /**
   * Public method to generate Swagger documentation with AI docs
   * @param aiSwaggerDocs - AI-generated swagger documentation
   */
  public generateSwaggerDocumentationWithAIDocs(
    aiSwaggerDocs: { paths?: Record<string, any>; components?: Record<string, any> }
  ): string {
    return this.generateSwaggerDocumentation(aiSwaggerDocs);
  }
}

export default RouteFactory;
