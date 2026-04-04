import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { DatabaseType, ModelPropertyType } from "@/interfaces";
import { AIPipelineConfig, AIPipelineResult, OrchestratedFile, GeneratedCodeFile, OrchestrationResult } from "./AIPipelineInterface";

// Centralized interfaces for code generator modules

export interface IntegratedGeneratorConfig extends AIPipelineConfig {
  enableAIPipeline: boolean;
  enableCRUDGeneration: boolean;
  enableFileGeneration: boolean;
  enableZipGeneration: boolean;
  enableIndividualProcessing: boolean;
}

export interface IntegratedGeneratorResult {
  success: boolean;
  aiPipelineResult?: AIPipelineResult;
  crudGeneratedFiles: CodeDataLike[];
  totalFiles: number;
  zipBuffer?: Buffer;
  errors: string[];
  reportContent?: string;
}

// Narrow version of CodeDataInterface to avoid import cycle
export interface CodeDataLike {
  code: string;
  fileName: string;
  filePath: string;
}


// Prisma generation specific interfaces
export interface PrismaConfig {
  database: DatabaseType;
  databaseUrl?: string;
  shadowDatabaseUrl?: string;
  directUrl?: string;
}

export interface RelationInfo {
  fromModel: string;
  fromField: string;
  toModel: string;
  isArray: boolean;
  required: boolean;
  relationName: string;
  isSelfReferential: boolean;
}

export interface ProcessedProperty extends ModelPropertyInterface {
  isPrimaryKey?: boolean;
  isRelationField?: boolean;
  isForeignKey?: boolean;
  relationName?: string;
  relatedModel?: string;
  needsReferentialActions?: boolean;
}

export interface ProcessedModel extends ModelInterface {
  sanitizedName: string;
  processedProperties: ProcessedProperty[];
}



