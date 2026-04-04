import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { ModelConfig } from './ModelConfig';

export interface TaskInterface {
  taskInterfaceID: string;
  category: string;
  businessFunction: string;
  technicalSpecification: string;
  domainExpertiseRequired: string;
  businessImpact: string;
  implementationComplexity: string;
  modelsInvolved: string[];
  externalIntegrations: string[];
  performanceRequirements: string[];
  complianceConsiderations: string[];
}

export interface AIPipelineInput {
  tasks: TaskInterface[];
  models: ModelInterface[];
  metadata: MetaDataInterface;
}

export interface AIPipelineConfig {
  geminiApiKey?: string; // Deprecated: Use modelConfig instead
  modelConfig?: ModelConfig;
  outputDir: string;
  enableLogging: boolean;
  batchSize: number;
  rateLimitDelay: number;
}

export interface RouteRegisterInfo {
  route: string;
  importName: string;
  importPath: string;
}

export interface SwaggerPathDoc {
  [method: string]: {
    tags?: string[];
    summary?: string;
    description?: string;
    security?: Array<{ [key: string]: string[] }>;
    parameters?: Array<{
      name: string;
      in: 'path' | 'query' | 'header' | 'cookie';
      required?: boolean;
      schema: any;
      description?: string;
    }>;
    requestBody?: {
      required?: boolean;
      content: {
        [mediaType: string]: {
          schema: any;
        };
      };
    };
    responses: {
      [statusCode: string]: {
        description: string;
        content?: {
          [mediaType: string]: {
            schema: any;
          };
        };
      };
    };
  };
}

export interface SwaggerDocFragment {
  paths: { [apiPath: string]: SwaggerPathDoc };
  components?: {
    schemas?: Record<string, any>;
    securitySchemes?: Record<string, any>;
    [key: string]: any;
  };
}

export interface GeneratedCodeFile {
  path: string;
  type: 'service' | 'controller' | 'middleware' | 'util' | 'validator' | 'route' | 'workflow' | 'integration' | 'analytics';
  code: string;
  dependencies?: string[];
  routeRegister?: RouteRegisterInfo[];
  swaggerDoc?: SwaggerDocFragment | { [path: string]: SwaggerPathDoc };
}

export interface ProcessedTask {
  taskId: string;
  task: TaskInterface;
  generatedFiles: GeneratedCodeFile[];
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error?: string;
  processingTime?: number;
}

export interface OrchestratedFile {
  path: string;
  content: string;
  type: 'service' | 'controller' | 'middleware' | 'util' | 'validator' | 'route' | 'workflow' | 'integration' | 'analytics';
  hasCRUDMarker: boolean;
  dependencies: string[];
  routeRegister?: RouteRegisterInfo[];
  swaggerDoc?: SwaggerDocFragment | { [path: string]: SwaggerPathDoc };
}

export interface AIPipelineResult {
  success: boolean;
  generatedFiles: {
    fileName: string;
    code: string;
    filePath: string;
    dependencies?: string[];
    routeRegister?: RouteRegisterInfo[];
    swaggerDoc?: SwaggerDocFragment | { [path: string]: SwaggerPathDoc };
  }[];
  orchestratedFiles: {
    files: OrchestratedFile[];
    crudMarkers: Map<string, string[]>;
    summary: {
      totalFiles: number;
      filesWithMarkers: number;
      servicesGenerated: number;
      controllersGenerated: number;
      middlewaresGenerated: number;
      utilsGenerated: number;
      validatorsGenerated: number;
    };
  };
  processingSummary: {
    totalTasks: number;
    successfulTasks: number;
    failedTasks: number;
    totalProcessingTime: number;
    generatedFilesCount: number;
  };
  errors: string[];
  reportContent?: string;
}

export interface GeminiResponse {
  files: GeneratedCodeFile[];
  summary: string;
  dependencies: string[];
}

export interface TaskProcessingResult {
  successful: ProcessedTask[];
  failed: ProcessedTask[];
  totalProcessingTime: number;
  generatedFilesCount: number;
}

export interface OrchestrationResult {
  files: OrchestratedFile[];
  crudMarkers: Map<string, string[]>;
  summary: {
    totalFiles: number;
    filesWithMarkers: number;
    servicesGenerated: number;
    controllersGenerated: number;
    middlewaresGenerated: number;
    utilsGenerated: number;
    validatorsGenerated: number;
  };
}
