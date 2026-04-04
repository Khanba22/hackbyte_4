/**
 * Code Editing Service - Main Entry Point
 * 
 * Provides AI-powered code editing capabilities with:
 * - Dual context sources (payload + code state)
 * - Pre-indexing for large codebases (20k+ lines)
 * - Language-specific prompt generation (Node.js/Python)
 * - Tool-calling based AI interaction
 */

import { 
  CodeEditingPipelineInput, 
  CodeEditingPipelineOutput, 
  PipelineSummary,
  BackendState 
} from '@/interfaces/codeeditingservice/ConfigInterfaces';
import { 
  TaskDefinition, 
  createTaskDefinition, 
  generateTaskId 
} from '@/interfaces/codeeditingservice/TaskInterfaces';
import { 
  toAgentEndpoint,
  toAgentService,
  toAgentMiddleware,
  toAgentFunction,
  AgentBatchMiddlewareEntity,
  AgentBatchEndpointEntity,
  AgentBatchFunctionEntity,
  AgentServiceFunctionTaskEntity,
} from '@/interfaces/codeeditingservice/EntityInterfaces';
import { ProjectInterface } from '@/interfaces/entities/schema_blueprints/ProjectInterface';
import { MetaDataInterface, Runtime} from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { logM } from '@/managers/LogManager';

// Internal imports
import { ContextIndexer } from './context';
import { CodeEditingAgent, AgentExecutionResult, AgentConfig } from './agent';

// Re-export modules
export * from './context';
export * from './prompts';
export * from './tools';
export * from './agent';

/**
 * Run the code editing pipeline
 * Main entry point for AI-powered code editing
 */
export async function runCodeEditingPipeline(
  input: CodeEditingPipelineInput
): Promise<CodeEditingPipelineOutput> {
  const startTime = Date.now();
  const logs: string[] = [];
  const log = (msg: string) => {
    logs.push(`[${new Date().toISOString()}] ${msg}`);
    logM.info(`[CodeEditingPipeline] ${msg}`);
  };

  log('Starting code editing pipeline...');

  try {
    // Use the single CodeManagingTool instance passed from the orchestrator
    // All AI edits are applied directly to this instance ("skin over skeleton")
    const codeManager = input.codeManager;
    const staticCode = codeManager.getAllCodeFiles();
    log(`Using shared CodeManagingTool with ${staticCode.length} files`);

    // Initialize context indexer with full payload including metadata
    const indexer = new ContextIndexer();
    indexer.initialize(
      input.inputPayload.backendState, 
      staticCode,
      input.inputPayload.metadata,
      input.inputPayload.models
    );
    
    const stats = indexer.getStats();
    const runtime = indexer.getRuntime();
    log(`Runtime: ${runtime}`);
    log(`Indexed ${stats.payload.totalEntities} entities and ${stats.code.totalFiles} files (${stats.code.totalLines} lines)`);

    // Extract tasks from backend state
    const tasks = extractTasks(input.inputPayload.backendState);
    log(`Extracted ${tasks.length} tasks for implementation`);

    if (tasks.length === 0) {
      log('No tasks to process');
      return {
        success: true,
        modifiedFiles: [],
        summary: {
          tasksProcessed: 0,
          tasksCompleted: 0,
          tasksFailed: 0,
          filesCreated: 0,
          filesModified: 0,
          errors: [],
          executionTimeMs: Date.now() - startTime,
        },
        logs: logs.join('\n'),
      };
    }

    // Create agent - runtime is extracted from indexer (which gets it from metadata)
    const agent = new CodeEditingAgent(
      indexer,
      codeManager,
      runtime, // Use runtime from indexer instead of input.runtime
      input.config?.modelConfig,
      input.config as AgentConfig
    );

    // Process implementation tasks
    const results: AgentExecutionResult[] = [];
    const errors: string[] = [];
    const implementedEndpoints: string[] = [];
    const implementedServices: string[] = [];
    const implementedMiddlewares: string[] = [];

    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      log(`Processing task ${i + 1}/${tasks.length}: ${task.taskId}`);

      try {
        const result = await agent.executeTask(task);
        results.push(result);

        if (result.success) {
          log(`Task ${task.taskId} completed: ${result.summary}`);
          
          // Track implemented entities for validation
          if (task.category === 'endpoint' && 'id' in task.entityData) {
            implementedEndpoints.push(task.entityData.id);
          } else if (task.category === 'batch_endpoint' && 'endpoints' in task.entityData) {
            const batchEntity = task.entityData as AgentBatchEndpointEntity;
            implementedEndpoints.push(...batchEntity.endpoints.map(e => e.id));
          } else if (task.category === 'service' && 'id' in task.entityData) {
            implementedServices.push(task.entityData.id);
          } else if (task.category === 'service_function' && 'parentService' in task.entityData) {
            const sfEntity = task.entityData as AgentServiceFunctionTaskEntity;
            if (!implementedServices.includes(sfEntity.parentService.id)) {
              implementedServices.push(sfEntity.parentService.id);
            }
          } else if (task.category === 'middleware' && 'id' in task.entityData) {
            implementedMiddlewares.push(task.entityData.id);
          } else if (task.category === 'batch_middleware' && 'middlewares' in task.entityData) {
            const batchEntity = task.entityData as AgentBatchMiddlewareEntity;
            implementedMiddlewares.push(...batchEntity.middlewares.map(m => m.id));
          }
        } else {
          log(`Task ${task.taskId} failed: ${result.errors.join(', ')}`);
          errors.push(...result.errors);
        }
      } catch (taskError) {
        const errorMsg = taskError instanceof Error ? taskError.message : 'Unknown error';
        log(`Task ${task.taskId} threw error: ${errorMsg}`);
        errors.push(`Task ${task.taskId}: ${errorMsg}`);
        results.push({
          success: false,
          taskId: task.taskId,
          summary: `Error: ${errorMsg}`,
          filesModified: [],
          iterations: 0,
          errors: [errorMsg],
        });
      }
    }

    // Generate and process validation tasks
    log('Generating validation tasks...');
    const { generateValidationTasks } = await import('./validationTaskGenerator');
    const validationTasks = generateValidationTasks(
      input.inputPayload.backendState,
      runtime,
      implementedEndpoints,
      implementedServices,
      implementedMiddlewares
    );

    if (validationTasks.length > 0) {
      log(`Generated ${validationTasks.length} validation tasks`);
      
      for (let i = 0; i < validationTasks.length; i++) {
        const task = validationTasks[i];
        log(`Processing validation task ${i + 1}/${validationTasks.length}: ${task.taskId}`);

        try {
          const result = await agent.executeTask(task);
          results.push(result);

          if (result.success) {
            log(`Validation task ${task.taskId} completed: ${result.summary}`);
          } else {
            log(`Validation task ${task.taskId} failed: ${result.errors.join(', ')}`);
            errors.push(...result.errors);
          }
        } catch (taskError) {
          const errorMsg = taskError instanceof Error ? taskError.message : 'Unknown error';
          log(`Validation task ${task.taskId} threw error: ${errorMsg}`);
          errors.push(`Validation task ${task.taskId}: ${errorMsg}`);
          results.push({
            success: false,
            taskId: task.taskId,
            summary: `Error: ${errorMsg}`,
            filesModified: [],
            iterations: 0,
            errors: [errorMsg],
          });
        }
      }
    }

    // Calculate summary
    const tasksCompleted = results.filter(r => r.success).length;
    const tasksFailed = results.filter(r => !r.success).length;
    const allFilesModified = new Set<string>();
    results.forEach(r => r.filesModified.forEach(f => allFilesModified.add(f)));

    // Collect all modified file paths from the shared CodeManagingTool
    const modifiedFiles = codeManager.getModifiedFiles();
    const modifiedFilePaths = modifiedFiles.map(f => `${f.filePath}/${f.fileName}`.replace(/^\//, ''));

    // Also include files reported by agent tasks
    const allModifiedPaths = new Set<string>(modifiedFilePaths);
    results.forEach(r => r.filesModified.forEach(f => allModifiedPaths.add(f)));

    const summary: PipelineSummary = {
      tasksProcessed: tasks.length + validationTasks.length,
      tasksCompleted,
      tasksFailed,
      filesCreated: 0,
      filesModified: allModifiedPaths.size,
      errors,
      executionTimeMs: Date.now() - startTime,
    };

    log(`Pipeline completed: ${tasksCompleted}/${tasks.length} tasks successful, ${allModifiedPaths.size} files modified`);

    return {
      success: tasksFailed === 0,
      modifiedFiles: Array.from(allModifiedPaths),
      summary,
      logs: logs.join('\n'),
    };

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    log(`Pipeline failed: ${errorMsg}`);

    return {
      success: false,
      modifiedFiles: [],
      summary: {
        tasksProcessed: 0,
        tasksCompleted: 0,
        tasksFailed: 0,
        filesCreated: 0,
        filesModified: 0,
        errors: [errorMsg],
        executionTimeMs: Date.now() - startTime,
      },
      logs: logs.join('\n'),
    };
  }
}

/**
 * Extract tasks from backend state
 * 
 * Task consolidation strategy:
 * - Services: One task per function inside the service class (service_function category)
 * - Middlewares: ONE consolidated task containing all middlewares (batch_middleware)
 * - Endpoints/Routes: ONE consolidated task containing all endpoints (batch_endpoint)
 * - Standalone Functions: ONE consolidated task containing all functions (batch_function)
 * 
 * This dramatically reduces task count from 50+ to typically 5-10 tasks.
 */
function extractTasks(backendState?: BackendState): TaskDefinition[] {
  if (!backendState) {
    logM.warn('[extractTasks] No backendState provided');
    return [];
  }

  const tasks: TaskDefinition[] = [];
  let priority = 1;

  logM.info('[extractTasks] === EXTRACTING ENTITIES FOR IMPLEMENTATION (CONSOLIDATED) ===');
  logM.info(`[extractTasks] Services in payload: ${backendState.services?.length || 0}`);
  logM.info(`[extractTasks] Middlewares in payload: ${backendState.middlewares?.length || 0}`);
  logM.info(`[extractTasks] Functions in payload: ${backendState.functions?.length || 0}`);
  logM.info(`[extractTasks] Endpoints in payload: ${backendState.endpoints?.length || 0}`);

  // DEPENDENCY ORDER: Standalone Functions → Service Functions → Middlewares → Endpoints

  // ─────────────────────────────────────────────────────────────────────────────
  // Step 1: Consolidate standalone functions into ONE batch task
  // ─────────────────────────────────────────────────────────────────────────────
  if (backendState.functions) {
    const nonStaticFunctions = backendState.functions.filter(f => {
      return !f.isStaticGenerated || Boolean(f.updated);
    });
    logM.info(`[extractTasks] Non-static/updated standalone functions: ${nonStaticFunctions.length} out of ${backendState.functions.length}`);

    if (nonStaticFunctions.length > 0) {
      const batchFunctionEntity: AgentBatchFunctionEntity = {
        id: 'batch-functions-all',
        description: `Implement all ${nonStaticFunctions.length} standalone utility functions`,
        functions: nonStaticFunctions.map(fn => toAgentFunction(fn)),
      };
      const taskId = 'task-batch-functions';
      logM.info(`[extractTasks]   -> Batch function task with ${nonStaticFunctions.length} functions: ${nonStaticFunctions.map(f => f.functionName).join(', ')}`);
      tasks.push(createTaskDefinition(taskId, 'batch_function', batchFunctionEntity, priority++));
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Step 2: For services, create ONE task per function inside the service
  // ─────────────────────────────────────────────────────────────────────────────
  if (backendState.services) {
    const nonStaticServices = backendState.services.filter(s => {
      const shouldInclude = !s.isStaticGenerated || Boolean(s.updated);
      if (!shouldInclude) {
        logM.debug(`[extractTasks] Skipping service: ${s.serviceName} (static: ${s.isStaticGenerated}, updated: ${s.updated})`);
      }
      return shouldInclude;
    });
    logM.info(`[extractTasks] Non-static/updated services: ${nonStaticServices.length} out of ${backendState.services.length}`);

    nonStaticServices.forEach(service => {
      // Resolve service functions from functionIds or serviceFunctions
      const serviceFunctions = resolveServiceFunctions(service, backendState);
      
      const agentEntity = toAgentService(service, serviceFunctions);
      const taskId = generateTaskId('service', service.id, service.serviceName);
      
      logM.info(`[extractTasks]   -> Service Task: ${service.serviceName} containing ${serviceFunctions.length} function(s) (id: ${service.id})`);
      tasks.push(createTaskDefinition(taskId, 'service', agentEntity, priority++));
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Step 3: Consolidate all middlewares into ONE batch task
  // ─────────────────────────────────────────────────────────────────────────────
  if (backendState.middlewares) {
    const nonStaticMiddlewares = backendState.middlewares.filter(m => {
      return !m.isStaticGenerated || Boolean(m.updated);
    });
    logM.info(`[extractTasks] Non-static/updated middlewares: ${nonStaticMiddlewares.length} out of ${backendState.middlewares.length}`);

    if (nonStaticMiddlewares.length > 0) {
      const batchMiddlewareEntity: AgentBatchMiddlewareEntity = {
        id: 'batch-middlewares-all',
        description: `Implement all ${nonStaticMiddlewares.length} middlewares: ${nonStaticMiddlewares.map(m => m.middlewareName).join(', ')}`,
        middlewares: nonStaticMiddlewares.map(m => toAgentMiddleware(m)),
      };
      const taskId = 'task-batch-middlewares';
      logM.info(`[extractTasks]   -> Batch middleware task with ${nonStaticMiddlewares.length} middlewares: ${nonStaticMiddlewares.map(m => m.middlewareName).join(', ')}`);
      tasks.push(createTaskDefinition(taskId, 'batch_middleware', batchMiddlewareEntity, priority++));
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Step 4: Consolidate all endpoints into ONE batch task
  // ─────────────────────────────────────────────────────────────────────────────
  if (backendState.endpoints) {
    const nonStaticEndpoints = backendState.endpoints.filter(e => {
      return !e.isStaticGenerated || Boolean(e.updated);
    });
    logM.info(`[extractTasks] Non-static/updated endpoints: ${nonStaticEndpoints.length} out of ${backendState.endpoints.length}`);

    if (nonStaticEndpoints.length > 0) {
      const batchEndpointEntity: AgentBatchEndpointEntity = {
        id: 'batch-endpoints-all',
        description: `Implement all ${nonStaticEndpoints.length} endpoints: ${nonStaticEndpoints.map(e => `${e.method} ${e.path}`).join(', ')}`,
        endpoints: nonStaticEndpoints.map(e => toAgentEndpoint(e)),
      };
      const taskId = 'task-batch-endpoints';
      logM.info(`[extractTasks]   -> Batch endpoint task with ${nonStaticEndpoints.length} endpoints: ${nonStaticEndpoints.map(e => `${e.name}`).join(', ')}`);
      tasks.push(createTaskDefinition(taskId, 'batch_endpoint', batchEndpointEntity, priority++));
    }
  }

  logM.info(`[extractTasks] === TOTAL TASKS EXTRACTED: ${tasks.length} (consolidated) ===`);
  return tasks;
}

/**
 * Resolve service functions - get FunctionInterface[] from the service
 * Tries functionIds first (linked function nodes), then falls back to serviceFunctions (inline)
 */
function resolveServiceFunctions(
  service: import('@/interfaces/entities/entity_blueprints/ServiceInterface').ServiceInterface,
  backendState: BackendState
): import('@/interfaces/entities/entity_blueprints/FunctionInterface').FunctionInterface[] {
  // Priority 1: If service has functionIds, resolve them from backendState.functions
  if (service.functionIds && service.functionIds.length > 0 && backendState.functions) {
    const resolved = service.functionIds
      .map(fid => backendState.functions!.find(f => f.id === fid))
      .filter((f): f is NonNullable<typeof f> => f !== undefined);
    
    if (resolved.length > 0) {
      logM.debug(`[resolveServiceFunctions] Resolved ${resolved.length} functions from functionIds for service ${service.serviceName}`);
      return resolved;
    }
  }

  // Priority 2: Fall back to inline serviceFunctions (deprecated but still used)
  if (service.serviceFunctions && service.serviceFunctions.length > 0) {
    logM.debug(`[resolveServiceFunctions] Using ${service.serviceFunctions.length} inline serviceFunctions for service ${service.serviceName}`);
    return service.serviceFunctions;
  }

  return [];
}

/**
 * Convert project to input payload format
 */
export function projectToInputPayload(project: ProjectInterface): CodeEditingPipelineInput['inputPayload'] {
  return {
    models: project.models,
    metadata: project.metadata as MetaDataInterface,
    backendState: project.backendState as BackendState,
  };
}

/**
 * Get runtime from metadata
 */
export function getRuntime(metadata?: MetaDataInterface): Runtime {
  return metadata?.runtime || Runtime.NODEJS;
}


