import { NextRequest, NextResponse } from "next/server";
import { TaskInterface, ModelInterface, MetaDataInterface, DatabaseType, StorageType, ModelPropertyType } from "@/interfaces";
import { generateConstellationSchema } from "@/utils/flow/constellationSchemaAlgo";
import { getConstellationPositions } from "@/utils/flow/getConstellationPositions";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { logM } from '@/managers/LogManager';
import TemplateGenerator from "@/generators/coreGenerator/classes/AIGenerators/TemplateGenerator";
import BackendEntitiesGenerator from "@/generators/coreGenerator/classes/AIGenerators/BackendEntitiesGenerator";
import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { HttpMethod, EndpointAccessLevel } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { MiddlewareType } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { ParameterType, FunctionAttachmentType } from "@/interfaces/entities/entity_blueprints/FunctionInterface";

type ExtractResult = { 
  tasks: TaskInterface[]; 
  models: ModelInterface[]; 
  metadata: MetaDataInterface;
  backendState?: BackendState;
};

function coerceArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') return value.split(',').map(s => s.trim()).filter(Boolean);
  return [];
}

function validateAndNormalizeMetadata(metadata: any): MetaDataInterface {
  // Validate and normalize databaseType
  const validDatabaseTypes = Object.values(DatabaseType);
  const normalizedDatabaseType = validDatabaseTypes.includes(metadata.databaseType) 
    ? metadata.databaseType 
    : DatabaseType.MONGODB;

  // Validate and normalize storageType
  const validStorageTypes = Object.values(StorageType);
  const normalizedStorageType = validStorageTypes.includes(metadata.storageType) 
    ? metadata.storageType 
    : StorageType.AWS_S3;

  return {
    ...metadata,
    databaseType: normalizedDatabaseType,
    storageType: normalizedStorageType
  };
}

function validateAndNormalizeModels(models: ModelInterface[]): ModelInterface[] {
  return models.map(model => ({
    ...model,
    properties: model.properties.map(property => {
      // Validate and normalize property type
      const validPropertyTypes = Object.values(ModelPropertyType);
      const normalizedType = validPropertyTypes.includes(property.type as ModelPropertyType) 
        ? property.type as ModelPropertyType 
        : ModelPropertyType.String;

      return {
        ...property,
        type: normalizedType
      };
    })
  }));
}

/**
 * Create JSON schema for backend entities extraction
 */
function createBackendEntitiesSchema() {
  return {
    type: "object",
    properties: {
      services: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            serviceName: { type: "string" },
            description: { type: "string" },
            dataMembers: { type: "object" },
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
                services: { type: "array", items: { type: "string" } },
                models: { type: "array", items: { type: "string" } }
              }
            },
            isSingleton: { type: "boolean" }
          },
          required: ["id", "serviceName", "description"]
        }
      },
      endpoints: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            method: { type: "string" },
            path: { type: "string" },
            name: { type: "string" },
            accessLevel: { type: "string" },
            requiresAuth: { type: "boolean" },
            enabled: { type: "boolean" },
            functionId: { type: "string" },
            middlewareIds: { type: "array", items: { type: "string" } },
            modelsRequired: { type: "array", items: { type: "string" } },
            servicesRequired: { type: "array", items: { type: "string" } },
            inputs: { type: "object" },
            outputs: { type: "object" },
            implementationSteps: { type: "array", items: { type: "string" } }
          },
          required: ["id", "method", "path", "name", "accessLevel", "requiresAuth", "enabled"]
        }
      },
      middlewares: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            middlewareName: { type: "string" },
            description: { type: "string" },
            middlewareType: { type: "string" },
            functionId: { type: "string" },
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
            enabled: { type: "boolean" },
            order: { type: "number" },
            dependencies: { type: "object" },
            servicesRequired: { type: "array", items: { type: "string" } },
            config: { type: "object" }
          },
          required: ["id", "middlewareName", "description", "middlewareType", "successResponses", "failedResponses", "enabled"]
        }
      },
      functions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            functionName: { type: "string" },
            description: { type: "string" },
            inputParameters: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  parameterName: { type: "string" },
                  parameterType: { type: "string" },
                  required: { type: "boolean" },
                  description: { type: "string" },
                  defaultValue: {}
                },
                required: ["parameterName", "parameterType", "required"]
              }
            },
            output: {
              type: "object",
              properties: {
                parameterName: { type: "string" },
                parameterType: { type: "string" },
                description: { type: "string" }
              },
              required: ["parameterName", "parameterType"]
            },
            implementationSteps: { type: "array", items: { type: "string" } },
            isAsync: { type: "boolean" },
            attachmentTypes: { type: "array", items: { type: "string" } },
            sdkUsed: { type: "array", items: { type: "string" } },
            servicesNeeded: { type: "array", items: { type: "string" } },
            modelsRequired: { type: "array", items: { type: "string" } }
          },
          required: ["id", "functionName", "description", "inputParameters", "output", "implementationSteps", "isAsync", "attachmentTypes"]
        }
      }
    },
    required: ["services", "endpoints", "middlewares", "functions"]
  };
}

/**
 * Validate and normalize services
 */
function validateAndNormalizeServices(services: any[]): ServiceInterface[] {
  return services.map((service, index) => ({
    id: service.id || `service-${index + 1}`,
    serviceName: service.serviceName || `Service${index + 1}`,
    description: service.description || '',
    dataMembers: service.dataMembers || {},
    dependencies: service.dependencies,
    isSingleton: service.isSingleton || false
  } as ServiceInterface));
}

/**
 * Validate and normalize endpoints
 */
function validateAndNormalizeEndpoints(endpoints: any[]): EndPointInterface[] {
  const validMethods = Object.values(HttpMethod);
  const validAccessLevels = Object.values(EndpointAccessLevel);
  
  return endpoints.map((endpoint, index) => ({
    id: endpoint.id || `endpoint-${index + 1}`,
    method: validMethods.includes(endpoint.method as HttpMethod) ? endpoint.method as HttpMethod : HttpMethod.GET,
    path: endpoint.path || `/api/${endpoint.name || `endpoint${index + 1}`}`,
    name: endpoint.name || `endpoint${index + 1}`,
    accessLevel: validAccessLevels.includes(endpoint.accessLevel as EndpointAccessLevel) 
      ? endpoint.accessLevel as EndpointAccessLevel 
      : EndpointAccessLevel.PUBLIC,
    requiresAuth: endpoint.requiresAuth || false,
    enabled: endpoint.enabled !== undefined ? endpoint.enabled : true,
    functionId: endpoint.functionId,
    middlewareIds: endpoint.middlewareIds || [],
    modelsRequired: endpoint.modelsRequired || [],
    servicesRequired: endpoint.servicesRequired || [],
    inputs: endpoint.inputs,
    outputs: endpoint.outputs,
    implementationSteps: endpoint.implementationSteps || []
  } as EndPointInterface));
}

/**
 * Validate and normalize middlewares
 */
function validateAndNormalizeMiddlewares(middlewares: any[]): MiddlewareInterface[] {
  const validMiddlewareTypes = Object.values(MiddlewareType);
  
  return middlewares.map((middleware, index) => ({
    id: middleware.id || `middleware-${index + 1}`,
    middlewareName: middleware.middlewareName || `middleware${index + 1}`,
    description: middleware.description || '',
    middlewareType: validMiddlewareTypes.includes(middleware.middlewareType as MiddlewareType)
      ? middleware.middlewareType as MiddlewareType
      : MiddlewareType.CUSTOM,
    functionId: middleware.functionId,
    successResponses: middleware.successResponses || [{ statusCode: 200 }],
    failedResponses: middleware.failedResponses || [{ statusCode: 500, message: 'Internal server error' }],
    enabled: middleware.enabled !== undefined ? middleware.enabled : true,
    order: middleware.order,
    dependencies: middleware.dependencies,
    servicesRequired: middleware.servicesRequired || [],
    config: middleware.config || {}
  } as MiddlewareInterface));
}

/**
 * Validate and normalize functions
 */
function validateAndNormalizeFunctions(functions: any[]): FunctionInterface[] {
  const validParameterTypes = Object.values(ParameterType);
  const validAttachmentTypes = Object.values(FunctionAttachmentType);
  
  return functions.map((func, index) => ({
    id: func.id || `function-${index + 1}`,
    functionName: func.functionName || `function${index + 1}`,
    description: func.description || '',
    inputParameters: (func.inputParameters || []).map((param: any) => ({
      parameterName: param.parameterName || 'param',
      parameterType: validParameterTypes.includes(param.parameterType as ParameterType)
        ? param.parameterType as ParameterType
        : ParameterType.ANY,
      required: param.required !== undefined ? param.required : true,
      description: param.description,
      defaultValue: param.defaultValue
    })),
    output: {
      parameterName: func.output?.parameterName || 'result',
      parameterType: validParameterTypes.includes(func.output?.parameterType as ParameterType)
        ? func.output.parameterType as ParameterType
        : ParameterType.ANY,
      description: func.output?.description
    },
    implementationSteps: func.implementationSteps || [],
    isAsync: func.isAsync !== undefined ? func.isAsync : true,
    attachmentTypes: (func.attachmentTypes || []).map((type: string) =>
      validAttachmentTypes.includes(type as FunctionAttachmentType)
        ? type as FunctionAttachmentType
        : FunctionAttachmentType.SERVICE
    ),
    sdkUsed: func.sdkUsed || [],
    servicesNeeded: func.servicesNeeded || [],
    modelsRequired: func.modelsRequired || []
  } as FunctionInterface));
}

async function extractTasksFromSRS(srsText: string, modelConfig?: ModelConfig): Promise<ExtractResult> {
  // const extractor = new TaskExtractor(modelConfig); // Disabled as per user request
  const templateGenerator = new TemplateGenerator(modelConfig);
  logM.log("Extracting Models & Metadata From The Text (JSON mode)")

  // Task generation disabled
  /*
  const taskSchema = {
    ...
  };
  */

  const modelSchema = {
    type: "object",
    properties: {
      models: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            properties: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  type: { type: "string" },
                  required: { type: "boolean" },
                  unique: { type: "boolean" },
                  reference: { type: ["string", "null"] }
                },
                required: ["name", "type"]
              }
            }
          },
          required: ["name", "properties"]
        }
      },
      metadata: {
        type: "object",
        properties: {
          authentication: { type: "boolean" },
          authenticationMethods: {
            type: "object",
            properties: {
              emailPassword: { type: "boolean" },
              googleAuth: { type: "boolean" }
            }
          },
          fileStorage: { type: "boolean" },
          databaseType: { type: "string" },
          storageType: { type: "string" },
          rateLimiterEnabled: { type: "boolean" },
          rateLimiterConfig: {
            type: "object",
            properties: {
              windowMs: { type: "number" },
              max: { type: "number" },
              message: { type: "string" },
              skipSuccessfulRequests: { type: "boolean" },
              skipFailedRequests: { type: "boolean" }
            },
            additionalProperties: true
          },
          corsEnabled: { type: "boolean" },
          corsConfig: {
            type: "object",
            properties: {
              origin: { 
                oneOf: [
                  { type: "string" },
                  { type: "array", items: { type: "string" } },
                  { type: "boolean" }
                ]
              },
              methods: { type: "array", items: { type: "string" } },
              allowedHeaders: { type: "array", items: { type: "string" } },
              credentials: { type: "boolean" },
              optionsSuccessStatus: { type: "number" }
            },
            additionalProperties: true
          },
          websocketEnabled: { type: "boolean" },
          websocketConfig: {
            type: "object",
            properties: {
              path: { type: "string" },
              cors: {
                type: "object",
                properties: {
                  origin: { 
                    oneOf: [
                      { type: "string" },
                      { type: "array", items: { type: "string" } }
                    ]
                  },
                  methods: { type: "array", items: { type: "string" } }
                },
                additionalProperties: true
              },
              transports: { type: "array", items: { type: "string" } },
              pingTimeout: { type: "number" },
              pingInterval: { type: "number" }
            },
            additionalProperties: true
          }
        },
        required: ["authentication", "authenticationMethods", "fileStorage", "databaseType", "storageType"]
      }
    },
    required: ["models", "metadata"]
  };

  // const generatedTasksPromise = extractor.generateJSONData(`${srsText}`, taskSchema);
  const generatedTemplatePromise = templateGenerator.generateJSONData(srsText, modelSchema)
  
  // const [generatedTasks, generatedTemplate] = await Promise.all([generatedTasksPromise, generatedTemplatePromise]);
  const generatedTemplate = await generatedTemplatePromise;

  const rawModels = JSON.parse(generatedTemplate).models;
  const rawMetadata = JSON.parse(generatedTemplate).metadata;
  
  // Validate and normalize AI responses
  const validatedModels = validateAndNormalizeModels(rawModels);
  const validatedMetadata = validateAndNormalizeMetadata(rawMetadata);
  
  // Apply constellation positioning to models
  const constellationSchema = generateConstellationSchema(validatedModels);
  const positions = getConstellationPositions(constellationSchema);
  
  // Add positions to models
  const positionedModels = validatedModels.map((model: ModelInterface) => ({
    ...model,
    position: positions[model.name] || { x: 0, y: 0 }
  }));
  
  // Step 2: Extract backend entities using models as context
  logM.log("Extracting Backend Entities (Services, Endpoints, Middlewares, Functions) From The Text (JSON mode)");
  
  let backendState: BackendState | undefined;
  
  try {
    const backendEntitiesGenerator = new BackendEntitiesGenerator(modelConfig);
    const backendEntitiesSchema = createBackendEntitiesSchema();
    
    const generatedBackendEntities = await backendEntitiesGenerator.generateBackendEntities(
      srsText,
      positionedModels,
      backendEntitiesSchema
    );
    
    const rawBackendEntities = JSON.parse(generatedBackendEntities);
    
    // Validate and normalize backend entities
    const validatedBackendState: BackendState = {
      services: validateAndNormalizeServices(rawBackendEntities.services || []),
      endpoints: validateAndNormalizeEndpoints(rawBackendEntities.endpoints || []),
      middlewares: validateAndNormalizeMiddlewares(rawBackendEntities.middlewares || []),
      functions: validateAndNormalizeFunctions(rawBackendEntities.functions || [])
    };
    
    backendState = validatedBackendState;
    logM.success(`Extracted ${validatedBackendState.services?.length || 0} services, ${validatedBackendState.endpoints?.length || 0} endpoints, ${validatedBackendState.middlewares?.length || 0} middlewares, ${validatedBackendState.functions?.length || 0} functions`);
  } catch (error) {
    logM.warn("Failed to extract backend entities, continuing with models only:", error);
    // Don't fail the entire extraction if backend entities fail
  }

  const resultJson = {
    tasks: [], // Empty tasks as requested
    models: positionedModels,
    metadata: validatedMetadata,
    backendState
  }
  logM.log(resultJson)
  return resultJson;
}

export const POST = async (request: NextRequest) => {
  try {
    const { srs, modelConfig } = await request.json();

    if (!srs || typeof srs !== 'string' || srs.trim().length === 0) {
      return NextResponse.json(
        { error: 'SRS text is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    logM.log('Extracting tasks from SRS...');
    const { tasks, models, metadata, backendState } = await extractTasksFromSRS(srs.trim(), modelConfig as ModelConfig | undefined);

    const servicesCount = backendState?.services?.length || 0;
    const endpointsCount = backendState?.endpoints?.length || 0;
    const middlewaresCount = backendState?.middlewares?.length || 0;
    const functionsCount = backendState?.functions?.length || 0;

    logM.log(`Extracted ${tasks.length} tasks, ${models.length} models, ${servicesCount} services, ${endpointsCount} endpoints, ${middlewaresCount} middlewares, ${functionsCount} functions`);

    return NextResponse.json({
      success: true,
      data: {
        tasks,
        models,
        metadata,
        backendState
      },
      message: `Successfully extracted ${tasks.length} tasks, ${models.length} models, ${servicesCount} services, ${endpointsCount} endpoints, ${middlewaresCount} middlewares, ${functionsCount} functions`
    });

  } catch (error) {
    logM.error('Error in extract API:', error);
    return NextResponse.json(
      {
        error: 'Failed to extract tasks from SRS',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
};

export const GET = async () => {
  return NextResponse.json({
    message: 'SRS Extraction API - Extracts models, metadata, and backend entities from SRS',
    usage: {
      method: 'POST',
      body: {
        srs: 'string - The SRS document text to extract from',
        modelConfig: 'ModelConfig (optional) - AI model configuration'
      },
      response: {
        success: 'boolean',
        data: {
          tasks: 'TaskInterface[]',
          models: 'ModelInterface[]',
          metadata: 'MetaDataInterface',
          backendState: 'BackendState (optional) - Contains services, endpoints, middlewares, and functions'
        },
        message: 'string'
      }
    }
  });
};
