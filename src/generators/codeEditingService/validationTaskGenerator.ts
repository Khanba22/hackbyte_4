/**
 * Validation Task Generator
 * Creates validation tasks to check integration, imports, syntax, and route registration
 */

import { BackendState } from "@/interfaces/codeeditingservice/ConfigInterfaces";
import { TaskDefinition, createTaskDefinition } from "@/interfaces/codeeditingservice/TaskInterfaces";
import { AgentValidationEntity } from "@/interfaces/codeeditingservice/EntityInterfaces";
import { Runtime } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { logM } from "@/managers/LogManager";

/**
 * Generate validation tasks based on implemented entities
 */
export function generateValidationTasks(
  backendState: BackendState | undefined,
  runtime: Runtime,
  implementedEndpoints: string[],
  implementedServices: string[],
  implementedMiddlewares: string[]
): TaskDefinition[] {
  const tasks: TaskDefinition[] = [];
  let priority = 1000; // Start after implementation tasks

  if (!backendState) {
    return tasks;
  }

  logM.info('[generateValidationTasks] === GENERATING VALIDATION TASKS ===');

  // 1. Route Registration Validation
  if (implementedEndpoints.length > 0) {
    const validationEntity: AgentValidationEntity = {
      id: 'validation-route-registration',
      validationType: 'route_registration',
      description: 'Validate that all route files are registered in the main application file',
      endpoints: implementedEndpoints,
      runtime: runtime === Runtime.PYTHON ? 'python' : 'nodejs'
    };
    const routeValidationTask = createTaskDefinition(
      'validation-route-registration',
      'validation',
      validationEntity,
      priority++
    );
    tasks.push(routeValidationTask);
    logM.info(`[generateValidationTasks] Added route registration validation task`);
  }

  // 2. Middleware Integration Validation
  if (implementedMiddlewares.length > 0 && backendState.endpoints) {
    const endpointsWithMiddlewares = backendState.endpoints.filter(
      ep => ep.middlewareIds && ep.middlewareIds.length > 0 && implementedEndpoints.includes(ep.id)
    );

    if (endpointsWithMiddlewares.length > 0) {
      const validationEntity: AgentValidationEntity = {
        id: 'validation-middleware-integration',
        validationType: 'middleware_integration',
        description: 'Validate that all required middlewares are properly integrated with endpoints',
        endpoints: endpointsWithMiddlewares.map(ep => ep.id),
        middlewares: implementedMiddlewares,
        runtime: runtime === Runtime.PYTHON ? 'python' : 'nodejs'
      };
      const middlewareValidationTask = createTaskDefinition(
        'validation-middleware-integration',
        'validation',
        validationEntity,
        priority++
      );
      tasks.push(middlewareValidationTask);
      logM.info(`[generateValidationTasks] Added middleware integration validation task`);
    }
  }

  // 3. Import Validation
  if (implementedServices.length > 0 || implementedEndpoints.length > 0) {
    const validationEntity: AgentValidationEntity = {
      id: 'validation-imports',
      validationType: 'imports',
      description: 'Validate that all imports are correct in the files modified or added by the AI (skip static framework code)',
      services: implementedServices,
      endpoints: implementedEndpoints,
      runtime: runtime === Runtime.PYTHON ? 'python' : 'nodejs'
    };
    const importValidationTask = createTaskDefinition(
      'validation-imports',
      'validation',
      validationEntity,
      priority++
    );
    tasks.push(importValidationTask);
    logM.info(`[generateValidationTasks] Added import validation task`);
  }

  // 4. Syntax Validation
  const validationEntity: AgentValidationEntity = {
    id: 'validation-syntax',
    validationType: 'syntax',
    description: 'Validate that all AI-modified files have correct syntax (skip static framework code)',
    services: implementedServices,
    endpoints: implementedEndpoints,
    middlewares: implementedMiddlewares,
    runtime: runtime === Runtime.PYTHON ? 'python' : 'nodejs'
  };
  const syntaxValidationTask = createTaskDefinition(
    'validation-syntax',
    'validation',
    validationEntity,
    priority++
  );
  tasks.push(syntaxValidationTask);
  logM.info(`[generateValidationTasks] Added syntax validation task`);

  logM.info(`[generateValidationTasks] Generated ${tasks.length} validation tasks`);
  return tasks;
}

