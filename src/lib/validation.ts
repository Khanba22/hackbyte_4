import { z } from 'zod';
import { DatabaseType, StorageType } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

export const ModelPropertySchema = z.object({
  name: z.string().min(1, "ModelPropertyInterface name is required"),
  type: z.string().min(1, "ModelPropertyInterface type is required"),
  required: z.boolean().optional(),
  isArray: z.boolean().optional(),
  reference: z.string().optional(),
  unique: z.boolean().optional(),
  enum: z.array(z.unknown()).optional(),
  schema: z.array(z.unknown()).optional(), // Can refine this if schema structure is known
  default: z.unknown().optional(),
  index: z.boolean().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  match: z.string().optional(),
  minLength: z.number().optional(),
  maxLength: z.number().optional(),
});

export const ModelSchema = z.object({
  name: z.string().min(1, "ModelInterface name is required"),
  properties: z.array(ModelPropertySchema).min(1, "At least one property is required for a model"),
  options: z.object({
    timestamps: z.boolean().optional(),
  }).optional(),
  position: z.object({
    x: z.number(),
    y: z.number()
  }).optional(),
});

export const CorsConfigSchema = z.object({
  allowedMethods: z.array(z.enum(["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])).optional(), // Made array optional
  allowedHeaders: z.array(z.string()).optional(), // Made array optional
  allowedOrigins: z.array(z.string().url("Invalid origin URL").or(z.literal("")).or(z.literal("*"))).optional(), // Allowed empty string or wildcard
  allowCredentials: z.boolean().optional(),
  maxAge: z.number().optional(),
  preflightContinue: z.boolean().optional(),
});

export const RateLimiterConfigSchema = z.object({
  windowMs: z.number().optional(),
  maxRequests: z.number().optional(),
  standardHeaders: z.boolean().optional(),
  max: z.number().optional(),
  legacyHeaders: z.boolean().optional(),
  message: z.string().optional(),
  skipFailedRequests: z.boolean().optional(),
});

export const WebSocketConfigSchema = z.object({
  path: z.string().min(1, "WebSocket path is required"),
  corsConfig: CorsConfigSchema.optional(),
});

export const MetaDataSchema = z.object({
  authentication: z.boolean(),
  authenticationMethods: z.object({
    emailPassword: z.boolean(),
    googleAuth: z.boolean(),
  }),
  fileStorage: z.boolean(),
  databaseType: z.nativeEnum(DatabaseType),
  storageType: z.nativeEnum(StorageType).optional(),
  rateLimiterEnabled: z.boolean(),
  rateLimiterConfig: RateLimiterConfigSchema.optional(),
  corsEnabled: z.boolean(),
  corsConfig: CorsConfigSchema.optional(),
  websocketEnabled: z.boolean(),
  websocketConfig: WebSocketConfigSchema.optional(),
});

export const TaskSchema = z.object({
  taskInterfaceID: z.string().min(1, "TaskInterface ID is required"),
  category: z.string().min(1, "Category is required"),
  businessFunction: z.string().min(1, "Business Function is required"),
  technicalSpecification: z.string().min(1, "Technical Specification is required"),
  domainExpertiseRequired: z.string().min(1, "Domain Expertise Required is required"),
  businessImpact: z.string().min(1, "Business Impact is required"),
  implementationComplexity: z.string().min(1, "Implementation Complexity is required"),
  modelsInvolved: z.array(z.string()).min(0).optional(),
  externalIntegrations: z.array(z.string()).min(0).optional(),
  performanceRequirements: z.array(z.string()).min(0).optional(),
  complianceConsiderations: z.array(z.string()).min(0).optional(),
});

export const ProjectDataSchema = z.object({
  models: z.array(ModelSchema),
  metadata: MetaDataSchema,
  tasks: z.array(TaskSchema),
  code: z.string().optional(), // No URL validation, can be empty
  srs: z.string().optional(), // No URL validation, can be empty
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  name: z.string().min(1, "Name is required"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const userUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(['user', 'admin']).optional(),
});

export const projectCreateSchema = z.object({
  name: z.string().min(1, "Project name is required").optional(),
  description: z.string().optional(),
  models: z.array(ModelSchema).optional(),
  metadata: MetaDataSchema.optional(),
  tasks: z.array(TaskSchema).optional(),
  code: z.string().optional(), // No URL validation, can be empty
  srs: z.string().optional(), // No URL validation, can be empty
});

export const projectUpdateSchema = projectCreateSchema.partial();