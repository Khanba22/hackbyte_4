/**
 * Payload Handler - Implements get_entity_details, list_entities, and get_project_metadata tools
 */

import { ContextIndexer, EntitySummary } from '../../context';
import { EntityCategory } from '@/interfaces/codeeditingservice/EntityInterfaces';
import { ToolResult } from '../../prompts/PromptFeeder';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';

/**
 * Get entity details handler arguments
 */
export interface GetEntityDetailsArgs {
  entity_id: string;
  entity_type?: EntityCategory;
}

/**
 * List entities handler arguments
 */
export interface ListEntitiesArgs {
  entity_type?: EntityCategory;
  only_pending?: boolean;
}

/**
 * Get project metadata handler arguments
 */
export interface GetProjectMetadataArgs {
  include_models?: boolean;
}

/**
 * Handle get_entity_details tool call
 */
export function handleGetEntityDetails(
  args: GetEntityDetailsArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { entity_id } = args;

    // Get summary first
    const summary = indexer.getEntitySummary(entity_id);
    if (!summary) {
      return {
        toolName: 'get_entity_details',
        success: false,
        error: `Entity not found: ${entity_id}`,
      };
    }

    // Get full details
    const details = indexer.getEntityDetails(entity_id);
    if (!details) {
      return {
        toolName: 'get_entity_details',
        success: true,
        result: formatEntitySummary(summary),
      };
    }

    const formatted = formatEntityDetails(summary, details);
    return {
      toolName: 'get_entity_details',
      success: true,
      result: formatted,
    };
  } catch (error) {
    return {
      toolName: 'get_entity_details',
      success: false,
      error: `Get entity details failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Handle list_entities tool call
 */
export function handleListEntities(
  args: ListEntitiesArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { entity_type, only_pending = true } = args;

    let entities: EntitySummary[];

    if (only_pending) {
      entities = indexer.getEntitiesNeedingImplementation();
    } else {
      const payloadIndex = indexer.getPayloadIndex();
      entities = [];
      
      if (entity_type) {
        entities = payloadIndex.getEntitiesByType(entity_type);
      } else {
        const types: EntityCategory[] = ['endpoint', 'service', 'middleware', 'function'];
        types.forEach(type => {
          entities.push(...payloadIndex.getEntitiesByType(type));
        });
      }
    }

    // Filter by type if specified
    if (entity_type && only_pending) {
      entities = entities.filter(e => e.type === entity_type);
    }

    if (entities.length === 0) {
      return {
        toolName: 'list_entities',
        success: true,
        result: entity_type 
          ? `No ${entity_type} entities found${only_pending ? ' needing implementation' : ''}.`
          : `No entities found${only_pending ? ' needing implementation' : ''}.`,
      };
    }

    const formatted = formatEntityList(entities);
    return {
      toolName: 'list_entities',
      success: true,
      result: formatted,
    };
  } catch (error) {
    return {
      toolName: 'list_entities',
      success: false,
      error: `List entities failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Handle get_project_metadata tool call
 */
export function handleGetProjectMetadata(
  args: GetProjectMetadataArgs,
  indexer: ContextIndexer
): ToolResult {
  try {
    const { include_models = false } = args;
    const metadata = indexer.getMetadata();
    const runtime = indexer.getRuntime();

    if (!metadata) {
      return {
        toolName: 'get_project_metadata',
        success: true,
        result: `Project Runtime: ${runtime}\n\nNo additional metadata available.`,
      };
    }

    const formatted = formatProjectMetadata(metadata, runtime);
    
    let result = formatted;
    
    if (include_models) {
      const models = indexer.getModels();
      if (models && models.length > 0) {
        result += '\n\n--- Models ---\n';
        result += JSON.stringify(models, null, 2);
      }
    }

    return {
      toolName: 'get_project_metadata',
      success: true,
      result,
    };
  } catch (error) {
    return {
      toolName: 'get_project_metadata',
      success: false,
      error: `Get project metadata failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Format project metadata for display
 */
function formatProjectMetadata(metadata: MetaDataInterface, runtime: string): string {
  const lines: string[] = ['=== Project Metadata ==='];
  
  // Runtime
  lines.push(`\nRuntime: ${runtime}`);
  
  // Database
  lines.push(`Database Type: ${metadata.databaseType}`);
  
  // Authentication
  lines.push(`\n--- Authentication ---`);
  lines.push(`Enabled: ${metadata.authentication}`);
  if (metadata.authentication && metadata.authenticationMethods) {
    const methods: string[] = [];
    if (metadata.authenticationMethods.emailPassword) methods.push('Email/Password');
    if (metadata.authenticationMethods.googleAuth) methods.push('Google OAuth');
    lines.push(`Methods: ${methods.length > 0 ? methods.join(', ') : 'None configured'}`);
  }
  
  // File Storage
  lines.push(`\n--- File Storage ---`);
  lines.push(`Enabled: ${metadata.fileStorage}`);
  if (metadata.fileStorage) {
    lines.push(`Storage Type: ${metadata.storageType}`);
  }
  
  // CORS
  lines.push(`\n--- CORS ---`);
  lines.push(`Enabled: ${metadata.corsEnabled}`);
  if (metadata.corsEnabled && metadata.corsConfig) {
    lines.push(`Allowed Methods: ${metadata.corsConfig.allowedMethods.join(', ')}`);
    lines.push(`Allowed Origins: ${metadata.corsConfig.allowedOrigins.join(', ')}`);
    lines.push(`Allow Credentials: ${metadata.corsConfig.allowCredentials}`);
  }
  
  // Rate Limiter
  lines.push(`\n--- Rate Limiter ---`);
  lines.push(`Enabled: ${metadata.rateLimiterEnabled}`);
  if (metadata.rateLimiterEnabled && metadata.rateLimiterConfig) {
    lines.push(`Window: ${metadata.rateLimiterConfig.windowMs}ms`);
    lines.push(`Max Requests: ${metadata.rateLimiterConfig.maxRequests}`);
    lines.push(`Message: ${metadata.rateLimiterConfig.message}`);
  }
  
  // WebSocket
  lines.push(`\n--- WebSocket ---`);
  lines.push(`Enabled: ${metadata.websocketEnabled}`);
  if (metadata.websocketEnabled && metadata.websocketConfig) {
    lines.push(`Path: ${metadata.websocketConfig.path}`);
  }
  
  // Auto Scale
  if (metadata.autoScaleConfig?.enabled) {
    lines.push(`\n--- Auto Scaling ---`);
    lines.push(`Cloud Provider: ${metadata.autoScaleConfig.cloudProvider}`);
    lines.push(`Min Instances: ${metadata.autoScaleConfig.minInstances || 'Not set'}`);
    lines.push(`Max Instances: ${metadata.autoScaleConfig.maxInstances || 'Not set'}`);
    lines.push(`Scaling Policy: ${metadata.autoScaleConfig.scalingPolicy || 'Not set'}`);
  }
  
  return lines.join('\n');
}

/**
 * Format entity summary
 */
function formatEntitySummary(summary: EntitySummary): string {
  const lines: string[] = [
    `=== ${summary.type.toUpperCase()}: ${summary.name} ===`,
    `ID: ${summary.id}`,
    `Description: ${summary.description}`,
    `Status: ${summary.updated ? 'UPDATED' : summary.isStaticGenerated ? 'STATIC' : 'NEW'}`,
  ];

  if (summary.filePath) {
    lines.push(`File: ${summary.filePath}`);
  }

  if (summary.dependencies.length > 0) {
    lines.push(`Dependencies: ${summary.dependencies.join(', ')}`);
  }

  return lines.join('\n');
}

/**
 * Format full entity details
 */
function formatEntityDetails(summary: EntitySummary, details: unknown): string {
  const lines: string[] = [formatEntitySummary(summary), '\n--- Full Details ---'];
  
  const entity = details as Record<string, unknown>;

  // Format based on entity type
  switch (summary.type) {
    case 'service':
      if (entity.serviceName) lines.push(`Service Name: ${entity.serviceName}`);
      if (entity.functionIds && Array.isArray(entity.functionIds)) {
        lines.push(`Functions: ${(entity.functionIds as string[]).join(', ')}`);
      }
      if (entity.dependencies) {
        const deps = entity.dependencies as Record<string, unknown>;
        if (deps.packages && Array.isArray(deps.packages)) {
          lines.push(`Packages: ${(deps.packages as string[]).join(', ')}`);
        }
        if (deps.services && Array.isArray(deps.services)) {
          lines.push(`Service Dependencies: ${(deps.services as string[]).join(', ')}`);
        }
      }
      break;

    case 'endpoint':
      if (entity.method) lines.push(`Method: ${entity.method}`);
      if (entity.path) lines.push(`Path: ${entity.path}`);
      if (entity.middlewareIds && Array.isArray(entity.middlewareIds)) {
        lines.push(`Middlewares: ${(entity.middlewareIds as string[]).join(', ')}`);
      }
      if (entity.servicesRequired && Array.isArray(entity.servicesRequired)) {
        lines.push(`Services Required: ${(entity.servicesRequired as string[]).join(', ')}`);
      }
      if (entity.requestBody) {
        lines.push(`Request Body: ${JSON.stringify(entity.requestBody, null, 2)}`);
      }
      if (entity.responses && Array.isArray(entity.responses)) {
        lines.push(`Responses:`);
        (entity.responses as Array<{ statusCode: number; description?: string }>).forEach(r => {
          lines.push(`  - ${r.statusCode}: ${r.description || 'No description'}`);
        });
      }
      break;

    case 'middleware':
      if (entity.middlewareName) lines.push(`Middleware Name: ${entity.middlewareName}`);
      if (entity.middlewareType) lines.push(`Type: ${entity.middlewareType}`);
      break;

    case 'function':
      if (entity.functionName) lines.push(`Function Name: ${entity.functionName}`);
      if (entity.inputParameters && Array.isArray(entity.inputParameters)) {
        lines.push(`Parameters:`);
        (entity.inputParameters as Array<{ parameterName: string; parameterType: string; required: boolean }>).forEach(p => {
          lines.push(`  - ${p.parameterName}: ${p.parameterType}${p.required ? ' (required)' : ''}`);
        });
      }
      if (entity.output) {
        const output = entity.output as { parameterName: string; parameterType: string };
        lines.push(`Returns: ${output.parameterType}`);
      }
      if (entity.isAsync) lines.push(`Async: true`);
      break;
  }

  // Implementation steps (common to all types)
  if (entity.implementationSteps && Array.isArray(entity.implementationSteps)) {
    lines.push(`\nImplementation Steps:`);
    (entity.implementationSteps as string[]).forEach((step, i) => {
      lines.push(`  ${i + 1}. ${step}`);
    });
  }

  return lines.join('\n');
}

/**
 * Format entity list
 */
function formatEntityList(entities: EntitySummary[]): string {
  // Group by type
  const grouped = new Map<EntityCategory, EntitySummary[]>();
  entities.forEach(e => {
    const list = grouped.get(e.type) || [];
    list.push(e);
    grouped.set(e.type, list);
  });

  const lines: string[] = [`Found ${entities.length} entities:\n`];

  const types: EntityCategory[] = ['endpoint', 'service', 'middleware', 'function'];
  types.forEach(type => {
    const list = grouped.get(type);
    if (list && list.length > 0) {
      lines.push(`\n[${type.toUpperCase()}S] (${list.length})`);
      list.forEach(e => {
        const status = e.updated ? '[UPDATED]' : e.isStaticGenerated ? '[STATIC]' : '[NEW]';
        const desc = e.description.length > 60 
          ? e.description.slice(0, 60) + '...' 
          : e.description;
        lines.push(`  - ${e.name} (${e.id}) ${status}`);
        lines.push(`    ${desc}`);
      });
    }
  });

  return lines.join('\n');
}

