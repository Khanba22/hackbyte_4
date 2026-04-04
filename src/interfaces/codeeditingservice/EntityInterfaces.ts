/**
 * Entity Interfaces for Code Editing Service
 * These interfaces map from the existing entity blueprints to the agent pipeline format
 */

import { EndPointInterface } from '../entities/entity_blueprints/EndPointInterface';
import { ServiceInterface } from '../entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface } from '../entities/entity_blueprints/MiddlewareInterface';
import { FunctionInterface } from '../entities/entity_blueprints/FunctionInterface';

// ==========================================
// Entity Category Types
// ==========================================

export type EntityCategory = 'endpoint' | 'service' | 'middleware' | 'function' | 'service_skeleton' | 'service_function' | 'validation' | 'batch_middleware' | 'batch_endpoint' | 'batch_function';

// ==========================================
// Agent Entity Types (Unified for Pipeline)
// ==========================================

/**
 * Endpoint entity as processed by the agent
 * Extends base EndPointInterface with agent-specific properties
 */
export interface AgentEndpointEntity {
  id: string;
  method: string;
  path: string;
  name: string;
  description: string;
  modelName?: string;
  middlewareIds: string[];
  servicesRequired: string[];
  implementationSteps: string[];
  requestBody?: {
    schema: Record<string, unknown>;
    required: boolean;
  };
  responses: Array<{
    statusCode: number;
    description: string;
    schema?: Record<string, unknown>;
  }>;
  isStaticGenerated: boolean;
  updated: boolean;
}

/**
 * Service entity as processed by the agent
 */
export interface AgentServiceEntity {
  id: string;
  serviceName: string;
  description: string;
  functionIds: string[];
  functions?: AgentFunctionEntity[];
  dependencies: {
    packages: string[];
    services: string[];
  };
  isStaticGenerated: boolean;
}

/**
 * Service function entity as processed by the agent
 */
export interface AgentServiceFunctionEntity {
  id: string;
  functionName: string;
  description: string;
  inputParameters: Array<{
    parameterName: string;
    parameterType: string;
    required: boolean;
    description?: string;
  }>;
  output: {
    parameterName: string;
    parameterType: string;
    required: boolean;
  };
  implementationSteps: string[];
  servicesNeeded: string[];
  isAsync: boolean;
}

/**
 * Middleware entity as processed by the agent
 */
export interface AgentMiddlewareEntity {
  id: string;
  middlewareName: string;
  description: string;
  middlewareType: 'authentication' | 'authorization' | 'validation' | 'rate_limiting' | 'logging' | 'error_handling' | 'cors' | 'compression' | 'custom';
  implementationSteps: string[];
  isStaticGenerated: boolean;
}

/**
 * Standalone function entity as processed by the agent
 */
export interface AgentFunctionEntity {
  id: string;
  functionName: string;
  description: string;
  inputParameters: Array<{
    parameterName: string;
    parameterType: string;
    required: boolean;
  }>;
  output: {
    parameterName: string;
    parameterType: string;
  };
  implementationSteps: string[];
  attachmentTypes: ('controller' | 'service' | 'middleware')[];
}

/**
 * Validation entity for validation tasks
 */
export interface AgentValidationEntity {
  id: string;
  validationType: 'route_registration' | 'middleware_integration' | 'imports' | 'syntax';
  description: string;
  endpoints?: string[];
  services?: string[];
  middlewares?: string[];
  runtime?: string;
}

/**
 * Service function entity with parent service context
 * Used when creating per-function tasks for a service
 */
export interface AgentServiceFunctionTaskEntity {
  id: string;
  functionName: string;
  description: string;
  inputParameters: Array<{
    parameterName: string;
    parameterType: string;
    required: boolean;
    description?: string;
  }>;
  output: {
    parameterName: string;
    parameterType: string;
  };
  implementationSteps: string[];
  isAsync: boolean;
  /** Parent service context */
  parentService: {
    id: string;
    serviceName: string;
    description: string;
    dependencies: {
      packages: string[];
      services: string[];
    };
  };
  /** All sibling function names in the service (for context) */
  siblingFunctions: string[];
  servicesNeeded: string[];
  modelsRequired: string[];
}

/**
 * Batch middleware entity - consolidates all middlewares into a single task
 */
export interface AgentBatchMiddlewareEntity {
  id: string;
  description: string;
  middlewares: AgentMiddlewareEntity[];
}

/**
 * Batch endpoint entity - consolidates all endpoints into a single task
 */
export interface AgentBatchEndpointEntity {
  id: string;
  description: string;
  endpoints: AgentEndpointEntity[];
}

/**
 * Batch function entity - consolidates all standalone functions into a single task
 */
export interface AgentBatchFunctionEntity {
  id: string;
  description: string;
  functions: AgentFunctionEntity[];
}

/**
 * Union type for all entity types processed by the agent
 */
export type AgentEntity =
  | AgentEndpointEntity
  | AgentServiceEntity
  | AgentMiddlewareEntity
  | AgentFunctionEntity
  | AgentValidationEntity
  | AgentServiceFunctionTaskEntity
  | AgentBatchMiddlewareEntity
  | AgentBatchEndpointEntity
  | AgentBatchFunctionEntity;

// ==========================================
// Utility Functions
// ==========================================

/**
 * Convert EndPointInterface to AgentEndpointEntity
 */
export function toAgentEndpoint(endpoint: EndPointInterface): AgentEndpointEntity {
  return {
    id: endpoint.id,
    method: endpoint.method,
    path: endpoint.path,
    name: endpoint.name,
    description: endpoint.description || '',
    modelName: endpoint.modelName || endpoint.modelsRequired?.[0],
    middlewareIds: endpoint.middlewareIds || (endpoint as any).middlewareRequired || [],
    servicesRequired: endpoint.servicesRequired || [],
    implementationSteps: endpoint.implementationSteps || [],
    requestBody: endpoint.inputs?.body ? {
      schema: typeof endpoint.inputs.body.schema === 'object' ? endpoint.inputs.body.schema : {},
      required: endpoint.inputs.body.required
    } : undefined,
    responses: (endpoint.outputs?.responses || (endpoint as any).responses || []).map((r: any) => ({
      statusCode: r.statusCode,
      description: r.description || '',
      schema: typeof r.schema === 'object' ? r.schema as Record<string, unknown> : undefined
    })),
    isStaticGenerated: endpoint.isStaticGenerated || false,
    updated: endpoint.updated || false
  };
}

/**
 * Convert ServiceInterface to AgentServiceEntity
 */
export function toAgentService(service: ServiceInterface, resolvedFunctions?: FunctionInterface[]): AgentServiceEntity {
  const functions = resolvedFunctions 
    ? resolvedFunctions.map(toAgentFunction)
    : service.serviceFunctions 
      ? service.serviceFunctions.map(toAgentFunction) 
      : [];

  return {
    id: service.id,
    serviceName: service.serviceName,
    description: service.description,
    functionIds: service.functionIds || [],
    functions,
    dependencies: {
      packages: service.dependencies?.packages?.map(p => p.name) || [],
      services: service.dependencies?.services || service.servicesRequired || []
    },
    isStaticGenerated: service.isStaticGenerated || false
  };
}

/**
 * Convert MiddlewareInterface to AgentMiddlewareEntity
 */
export function toAgentMiddleware(middleware: MiddlewareInterface): AgentMiddlewareEntity {
  return {
    id: middleware.id,
    middlewareName: middleware.middlewareName,
    description: middleware.description,
    middlewareType: middleware.middlewareType as AgentMiddlewareEntity['middlewareType'],
    implementationSteps: middleware.implementationSteps || [],
    isStaticGenerated: middleware.isStaticGenerated || false
  };
}

/**
 * Convert FunctionInterface to AgentFunctionEntity
 */
export function toAgentFunction(fn: FunctionInterface): AgentFunctionEntity {
  return {
    id: fn.id,
    functionName: fn.functionName,
    description: fn.description,
    inputParameters: fn.inputParameters.map(p => ({
      parameterName: p.parameterName,
      parameterType: p.parameterType,
      required: p.required
    })),
    output: {
      parameterName: fn.output.parameterName,
      parameterType: fn.output.parameterType
    },
    implementationSteps: fn.implementationSteps,
    attachmentTypes: fn.attachmentTypes.map(t => t as 'controller' | 'service' | 'middleware')
  };
}
