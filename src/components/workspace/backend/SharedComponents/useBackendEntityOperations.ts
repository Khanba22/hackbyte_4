/**
 * Hook for entity operations with automatic edge creation
 * Provides CRUD operations that automatically manage edges/dependencies
 * Works seamlessly with both UI interactions and AI operations
 */

import { useCallback, useContext } from 'react';
import { StateManagerContext } from '@/context/StateManagerContext';
import {
  useServiceOperations,
  useMiddlewareOperations,
  useEndpointOperations,
  useFunctionOperations,
  useCommandExecution,
} from '@/hooks/useStateManagement';
import { StateCommand, CommandAction } from '@/interfaces/stateManagement/CommandInterfaces';
import { FunctionInterface, FunctionAttachmentType, ParameterType } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { ServiceInterface } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface, MiddlewareType } from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import { EndPointInterface, HttpMethod, EndpointAccessLevel } from '@/interfaces/entities/entity_blueprints/EndPointInterface';

export interface StepOperation {
  entityId: string;
  entityType: 'function' | 'middleware' | 'endpoint';
  currentSteps?: string[]; // Current steps array for the entity
}

export interface DependencyOperation {
  sourceId: string;
  sourceType: 'endpoint' | 'middleware' | 'service' | 'function';
  targetId: string;
  targetType: 'model' | 'service' | 'middleware' | 'function';
}

export interface BackendEntityOperations {
  // Step operations (for functions, middleware, endpoints)
  addStep: (op: StepOperation, step: string, index?: number) => Promise<boolean>;
  removeStep: (op: StepOperation, index: number) => Promise<boolean>;
  reorderSteps: (op: StepOperation, fromIndex: number, toIndex: number) => Promise<boolean>;
  updateStep: (op: StepOperation, index: number, newStep: string) => Promise<boolean>;

  // Dependency operations with automatic edge creation
  addDependency: (op: DependencyOperation) => Promise<boolean>;
  removeDependency: (op: DependencyOperation) => Promise<boolean>;

  // Service-specific operations
  addServiceFunction: (serviceId: string, func: Partial<FunctionInterface>) => Promise<boolean>;
  removeServiceFunction: (serviceId: string, functionId: string) => Promise<boolean>;
  updateServiceProperty: (serviceId: string, propertyName: string, value: unknown) => Promise<boolean>;
  deleteService: (serviceId: string) => Promise<boolean>;

  // Middleware-specific operations
  updateMiddlewareConfig: (middlewareId: string, config: Record<string, unknown>) => Promise<boolean>;
  toggleMiddlewareEnabled: (middlewareId: string, enabled: boolean) => Promise<boolean>;
  setMiddlewareOrder: (middlewareId: string, order: number) => Promise<boolean>;

  // Endpoint-specific operations
  attachMiddlewareToEndpoint: (endpointId: string, middlewareId: string) => Promise<boolean>;
  detachMiddlewareFromEndpoint: (endpointId: string, middlewareId: string) => Promise<boolean>;
  attachServiceToEndpoint: (endpointId: string, serviceId: string) => Promise<boolean>;
  detachServiceFromEndpoint: (endpointId: string, serviceId: string) => Promise<boolean>;
  attachModelToEndpoint: (endpointId: string, modelId: string) => Promise<boolean>;
  detachModelFromEndpoint: (endpointId: string, modelId: string) => Promise<boolean>;

  // Function-specific operations
  addFunctionParameter: (functionId: string, param: { name: string; type: ParameterType; required?: boolean }) => Promise<boolean>;
  removeFunctionParameter: (functionId: string, paramName: string) => Promise<boolean>;
  updateFunctionOutput: (functionId: string, output: { name: string; type: ParameterType }) => Promise<boolean>;

  // Entity creation helpers with defaults
  createServiceWithDefaults: (name: string, options?: Partial<ServiceInterface>) => Promise<ServiceInterface | null>;
  createMiddlewareWithDefaults: (name: string, type: MiddlewareType, options?: Partial<MiddlewareInterface>) => Promise<MiddlewareInterface | null>;
  createEndpointWithDefaults: (name: string, method: HttpMethod, path: string, options?: Partial<EndPointInterface>) => Promise<EndPointInterface | null>;
  createFunctionWithDefaults: (name: string, attachmentType: FunctionAttachmentType, options?: Partial<FunctionInterface>) => Promise<FunctionInterface | null>;

  // Loading state
  isLoading: boolean;
  lastError: string | null;
}

/**
 * Hook for backend entity operations with automatic edge management
 */
export function useBackendEntityOperations(): BackendEntityOperations {
  const stateManagerContext = useContext(StateManagerContext);
  const { executeCommand, isLoading, lastError } = useCommandExecution();
  const serviceOps = useServiceOperations();
  const middlewareOps = useMiddlewareOperations();
  const endpointOps = useEndpointOperations();
  const functionOps = useFunctionOperations();

  // ==================== STEP OPERATIONS ====================

  const addStep = useCallback(async (op: StepOperation, step: string, index?: number): Promise<boolean> => {
    let command: StateCommand;
    
    if (op.entityType === 'endpoint') {
      command = {
        id: `cmd_step_add_${Date.now()}`,
        action: CommandAction.UPDATE_ENDPOINT,
        target: { endpoint: { name: op.entityId } },
        data: {
          updates: {
            implementationSteps: [
              ...(op.currentSteps || []).slice(0, index !== undefined ? index : (op.currentSteps?.length || 0)  ),
              step,
              ...(op.currentSteps || []).slice(index !== undefined ? index : (op.currentSteps?.length || 0)),
            ],
          },
        },
        timestamp: new Date().toISOString(),
      };
    } else if (op.entityType === 'middleware') {
      command = {
        id: `cmd_step_add_${Date.now()}`,
        action: CommandAction.UPDATE_MIDDLEWARE,
        target: { middleware: op.entityId },
        data: {
          updates: {
            implementationSteps: [
              ...(op.currentSteps || []).slice(0, index !== undefined ? index : (op.currentSteps?.length || 0)),
              step,
              ...(op.currentSteps || []).slice(index !== undefined ? index : (op.currentSteps?.length || 0)),
            ],
          },
        },
        timestamp: new Date().toISOString(),
      };
    } else {
      // function
      command = {
        id: `cmd_step_add_${Date.now()}`,
        action: CommandAction.UPDATE_FUNCTION,
        target: { functionId: op.entityId },
        data: {
          updates: {
            implementationSteps: [
              ...(op.currentSteps || []).slice(0, index !== undefined ? index : (op.currentSteps?.length || 0)),
              step,
              ...(op.currentSteps || []).slice(index !== undefined ? index : (op.currentSteps?.length || 0)),
            ],
          },
        },
        timestamp: new Date().toISOString(),
      };
    }

    const result = await executeCommand(command);
    return result.success;
  }, [executeCommand]);

  const removeStep = useCallback(async (op: StepOperation, index: number): Promise<boolean> => {
    let command: StateCommand;
    const newSteps = (op.currentSteps || []).filter((_, i) => i !== index);
    
    if (op.entityType === 'endpoint') {
      command = {
        id: `cmd_step_remove_${Date.now()}`,
        action: CommandAction.UPDATE_ENDPOINT,
        target: { endpoint: { name: op.entityId } },
        data: {
          updates: {
            implementationSteps: newSteps,
          },
        },
        timestamp: new Date().toISOString(),
      };
    } else if (op.entityType === 'middleware') {
      command = {
        id: `cmd_step_remove_${Date.now()}`,
        action: CommandAction.UPDATE_MIDDLEWARE,
        target: { middleware: op.entityId },
        data: {
          updates: {
            implementationSteps: newSteps,
          },
        },
        timestamp: new Date().toISOString(),
      };
    } else {
      // function
      command = {
        id: `cmd_step_remove_${Date.now()}`,
        action: CommandAction.UPDATE_FUNCTION,
        target: { functionId: op.entityId },
        data: {
          updates: {
            implementationSteps: newSteps,
          },
        },
        timestamp: new Date().toISOString(),
      };
    }

    const result = await executeCommand(command);
    return result.success;
  }, [executeCommand]);

  const reorderSteps = useCallback(async (op: StepOperation, fromIndex: number, toIndex: number): Promise<boolean> => {
    let command: StateCommand;
    const steps = [...(op.currentSteps || [])];
    const [moved] = steps.splice(fromIndex, 1);
    steps.splice(toIndex, 0, moved);
    
    if (op.entityType === 'endpoint') {
      command = {
        id: `cmd_step_reorder_${Date.now()}`,
        action: CommandAction.UPDATE_ENDPOINT,
        target: { endpoint: { name: op.entityId } },
        data: {
          updates: {
            implementationSteps: steps,
          },
        },
        timestamp: new Date().toISOString(),
      };
    } else if (op.entityType === 'middleware') {
      command = {
        id: `cmd_step_reorder_${Date.now()}`,
        action: CommandAction.UPDATE_MIDDLEWARE,
        target: { middleware: op.entityId },
        data: {
          updates: {
            implementationSteps: steps,
          },
        },
        timestamp: new Date().toISOString(),
      };
    } else {
      // function
      command = {
        id: `cmd_step_reorder_${Date.now()}`,
        action: CommandAction.UPDATE_FUNCTION,
        target: { functionId: op.entityId },
        data: {
          updates: {
            implementationSteps: steps,
          },
        },
        timestamp: new Date().toISOString(),
      };
    }

    const result = await executeCommand(command);
    return result.success;
  }, [executeCommand]);

  const updateStep = useCallback(async (op: StepOperation, index: number, newStep: string): Promise<boolean> => {
    const command: StateCommand = {
      id: `cmd_step_update_${Date.now()}`,
      action: CommandAction.UPDATE_FUNCTION,
      target: { functionId: op.entityId },
      data: {
        operation: 'updateStep',
        index,
        step: newStep,
      },
      timestamp: new Date().toISOString(),
    };

    const result = await executeCommand(command);
    return result.success;
  }, [executeCommand]);

  // ==================== DEPENDENCY OPERATIONS ====================

  const addDependency = useCallback(async (op: DependencyOperation): Promise<boolean> => {
    // Map to appropriate command based on source and target types
    let action: CommandAction;
    let target: Record<string, unknown>;
    let data: Record<string, unknown>;

    if (op.sourceType === 'endpoint') {
      if (op.targetType === 'middleware') {
        action = CommandAction.ATTACH_MIDDLEWARE_TO_ENDPOINT;
        target = { endpoint: { name: op.sourceId } };
        data = { middlewareId: op.targetId };
      } else if (op.targetType === 'service') {
        action = CommandAction.ATTACH_SERVICE_TO_ENDPOINT;
        target = { endpoint: { name: op.sourceId } };
        data = { serviceId: op.targetId };
      } else if (op.targetType === 'function') {
        action = CommandAction.ATTACH_FUNCTION_TO_ENDPOINT;
        target = { endpoint: { name: op.sourceId } };
        data = { functionId: op.targetId };
      } else {
        // Model dependency
        action = CommandAction.UPDATE_ENDPOINT;
        target = { endpoint: { name: op.sourceId } };
        data = { modelId: op.targetId, addModel: true };
      }
    } else if (op.sourceType === 'middleware') {
      if (op.targetType === 'service') {
        action = CommandAction.UPDATE_MIDDLEWARE;
        target = { middleware: op.sourceId };
        data = { serviceId: op.targetId, addService: true };
      } else {
        action = CommandAction.UPDATE_MIDDLEWARE;
        target = { middleware: op.sourceId };
        data = { dependencyId: op.targetId, dependencyType: op.targetType };
      }
    } else if (op.sourceType === 'service') {
      action = CommandAction.UPDATE_SERVICE;
      target = { service: op.sourceId };
      data = { dependencyId: op.targetId, dependencyType: op.targetType };
    } else {
      // Function dependencies
      action = CommandAction.UPDATE_FUNCTION;
      target = { functionId: op.sourceId };
      data = { dependencyId: op.targetId, dependencyType: op.targetType };
    }

    const command: StateCommand = {
      id: `cmd_dep_add_${Date.now()}`,
      action,
      target,
      data,
      timestamp: new Date().toISOString(),
    };

    const result = await executeCommand(command);
    return result.success;
  }, [executeCommand]);

  const removeDependency = useCallback(async (op: DependencyOperation): Promise<boolean> => {
    // Similar to addDependency but with removal flag
    let action: CommandAction;
    let target: Record<string, unknown>;
    let data: Record<string, unknown>;

    if (op.sourceType === 'endpoint') {
      action = CommandAction.UPDATE_ENDPOINT;
      target = { endpoint: { name: op.sourceId } };
      data = {
        removeId: op.targetId,
        removeType: op.targetType,
      };
    } else if (op.sourceType === 'middleware') {
      action = CommandAction.UPDATE_MIDDLEWARE;
      target = { middleware: op.sourceId };
      data = { removeId: op.targetId, removeType: op.targetType };
    } else if (op.sourceType === 'service') {
      action = CommandAction.UPDATE_SERVICE;
      target = { service: op.sourceId };
      data = { removeId: op.targetId, removeType: op.targetType };
    } else {
      action = CommandAction.UPDATE_FUNCTION;
      target = { functionId: op.sourceId };
      data = { removeId: op.targetId, removeType: op.targetType };
    }

    const command: StateCommand = {
      id: `cmd_dep_remove_${Date.now()}`,
      action,
      target,
      data,
      timestamp: new Date().toISOString(),
    };

    const result = await executeCommand(command);
    return result.success;
  }, [executeCommand]);

  // ==================== SERVICE OPERATIONS ====================

  const addServiceFunction = useCallback(async (serviceId: string, func: Partial<FunctionInterface>): Promise<boolean> => {
    const fullFunc: FunctionInterface = {
      id: func.id || `func_${Date.now()}`,
      functionName: func.functionName || 'newFunction',
      description: func.description || '',
      inputParameters: func.inputParameters || [],
      output: func.output || { parameterName: 'result', parameterType: ParameterType.ANY, required: true },
      implementationSteps: func.implementationSteps || [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: func.sdkUsed || [],
      servicesNeeded: func.servicesNeeded || [],
      externalFunctionsNeeded: func.externalFunctionsNeeded || [],
      isAsync: func.isAsync ?? true,
    };

    const result = await serviceOps.addMethod(serviceId, fullFunc.functionName, fullFunc);
    return result.success;
  }, [serviceOps]);

  const removeServiceFunction = useCallback(async (serviceId: string, functionId: string): Promise<boolean> => {
    const result = await serviceOps.removeMethod(serviceId, functionId);
    return result.success;
  }, [serviceOps]);

  const updateServiceProperty = useCallback(async (serviceId: string, propertyName: string, value: unknown): Promise<boolean> => {
    const result = await serviceOps.updateService(serviceId, { [propertyName]: value });
    return result.success;
  }, [serviceOps]);

  const deleteService = useCallback(async (serviceId: string): Promise<boolean> => {
    const result = await serviceOps.deleteService(serviceId);
    return result.success;
  }, [serviceOps]);

  // ==================== MIDDLEWARE OPERATIONS ====================

  const updateMiddlewareConfig = useCallback(async (middlewareId: string, config: Record<string, unknown>): Promise<boolean> => {
    const result = await middlewareOps.updateMiddleware(middlewareId, { config });
    return result.success;
  }, [middlewareOps]);

  const toggleMiddlewareEnabled = useCallback(async (middlewareId: string, enabled: boolean): Promise<boolean> => {
    const result = await middlewareOps.updateMiddleware(middlewareId, { enabled });
    return result.success;
  }, [middlewareOps]);

  const setMiddlewareOrder = useCallback(async (middlewareId: string, order: number): Promise<boolean> => {
    const result = await middlewareOps.updateMiddleware(middlewareId, { order });
    return result.success;
  }, [middlewareOps]);

  // ==================== ENDPOINT OPERATIONS ====================

  const attachMiddlewareToEndpoint = useCallback(async (endpointId: string, middlewareId: string): Promise<boolean> => {
    const result = await endpointOps.attachMiddleware(endpointId, middlewareId);
    return result.success;
  }, [endpointOps]);

  const detachMiddlewareFromEndpoint = useCallback(async (endpointId: string, middlewareId: string): Promise<boolean> => {
    // Get current endpoint to update
    const systemState = stateManagerContext?.getSystemState();
    const endpoint = systemState?.endpoints.find((e: EndPointInterface) => e.id === endpointId);
    if (!endpoint) return false;

    const result = await endpointOps.detachMiddleware(endpoint, middlewareId);
    return result.success;
  }, [endpointOps, stateManagerContext]);

  const attachServiceToEndpoint = useCallback(async (endpointId: string, serviceId: string): Promise<boolean> => {
    const result = await endpointOps.attachService(endpointId, serviceId);
    return result.success;
  }, [endpointOps]);

  const detachServiceFromEndpoint = useCallback(async (endpointId: string, serviceId: string): Promise<boolean> => {
    const systemState = stateManagerContext?.getSystemState();
    const endpoint = systemState?.endpoints.find((e: EndPointInterface) => e.id === endpointId);
    if (!endpoint) return false;

    const servicesRequired = (endpoint.servicesRequired || []).filter((id: string) => id !== serviceId);
    const result = await endpointOps.updateEndpoint(endpointId, { servicesRequired });
    return result.success;
  }, [endpointOps, stateManagerContext]);

  const attachModelToEndpoint = useCallback(async (endpointId: string, modelId: string): Promise<boolean> => {
    const systemState = stateManagerContext?.getSystemState();
    const endpoint = systemState?.endpoints.find((e: EndPointInterface) => e.id === endpointId);
    if (!endpoint) return false;

    const result = await endpointOps.updateEndpointModels(endpoint, modelId, true);
    return result.success;
  }, [endpointOps, stateManagerContext]);

  const detachModelFromEndpoint = useCallback(async (endpointId: string, modelId: string): Promise<boolean> => {
    const systemState = stateManagerContext?.getSystemState();
    const endpoint = systemState?.endpoints.find((e: EndPointInterface) => e.id === endpointId);
    if (!endpoint) return false;

    const result = await endpointOps.updateEndpointModels(endpoint, modelId, false);
    return result.success;
  }, [endpointOps, stateManagerContext]);

  // ==================== FUNCTION OPERATIONS ====================

  const addFunctionParameter = useCallback(async (
    functionId: string,
    param: { name: string; type: ParameterType; required?: boolean }
  ): Promise<boolean> => {
    const result = await functionOps.updateFunction(functionId, {
      // This would need the current function to append
    });
    return result.success;
  }, [functionOps]);

  const removeFunctionParameter = useCallback(async (functionId: string, paramName: string): Promise<boolean> => {
    const result = await functionOps.updateFunction(functionId, {
      // This would need the current function to filter
    });
    return result.success;
  }, [functionOps]);

  const updateFunctionOutput = useCallback(async (
    functionId: string,
    output: { name: string; type: ParameterType }
  ): Promise<boolean> => {
    const result = await functionOps.updateFunction(functionId, {
      output: {
        parameterName: output.name,
        parameterType: output.type,
        required: true,
      },
    });
    return result.success;
  }, [functionOps]);

  // ==================== ENTITY CREATION WITH DEFAULTS ====================

  const createServiceWithDefaults = useCallback(async (
    name: string,
    options?: Partial<ServiceInterface>
  ): Promise<ServiceInterface | null> => {
    const service: ServiceInterface = {
      id: options?.id || `service_${Date.now()}`,
      serviceName: name,
      description: options?.description || `${name} service`,
      isSingleton: options?.isSingleton ?? true,
      serviceFunctions: options?.serviceFunctions || [],
      dataMembers: options?.dataMembers || {},
      ui: options?.ui || { isExpanded: true },
    };

    const result = await serviceOps.createService(service);
    return result.success ? service : null;
  }, [serviceOps]);

  const createMiddlewareWithDefaults = useCallback(async (
    name: string,
    type: MiddlewareType,
    options?: Partial<MiddlewareInterface>
  ): Promise<MiddlewareInterface | null> => {
    const middleware: MiddlewareInterface = {
      id: options?.id || `middleware_${Date.now()}`,
      middlewareName: name,
      description: options?.description || `${name} middleware`,
      middlewareType: type,
      enabled: options?.enabled ?? true,
      order: options?.order ?? 0,
      implementationSteps: options?.implementationSteps || [],
      config: options?.config || {},
      successResponses: options?.successResponses || [],
      failedResponses: options?.failedResponses || [],
      ui: options?.ui || { isExpanded: true },
    };

    const result = await middlewareOps.createMiddleware(middleware);
    return result.success ? middleware : null;
  }, [middlewareOps]);

  const createEndpointWithDefaults = useCallback(async (
    name: string,
    method: HttpMethod,
    path: string,
    options?: Partial<EndPointInterface>
  ): Promise<EndPointInterface | null> => {
    const endpoint: EndPointInterface = {
      id: options?.id || `endpoint_${Date.now()}`,
      name,
      method,
      path,
      description: options?.description || `${method} ${path}`,
      accessLevel: options?.accessLevel || EndpointAccessLevel.PUBLIC,
      requiresAuth: options?.requiresAuth ?? false,
      enabled: options?.enabled ?? true,
      isStaticGenerated: options?.isStaticGenerated ?? false,
      middlewareIds: options?.middlewareIds || [],
      servicesRequired: options?.servicesRequired || [],
      modelsRequired: options?.modelsRequired || [],
      implementationSteps: options?.implementationSteps || [],
      ui: options?.ui || { isExpanded: true },
    };

    const result = await endpointOps.createEndpoint(endpoint);
    return result.success ? endpoint : null;
  }, [endpointOps]);

  const createFunctionWithDefaults = useCallback(async (
    name: string,
    attachmentType: FunctionAttachmentType,
    options?: Partial<FunctionInterface>
  ): Promise<FunctionInterface | null> => {
    const func: FunctionInterface = {
      id: options?.id || `func_${Date.now()}`,
      functionName: name,
      description: options?.description || `${name} function`,
      inputParameters: options?.inputParameters || [],
      output: options?.output || { parameterName: 'result', parameterType: ParameterType.ANY, required: true },
      implementationSteps: options?.implementationSteps || [],
      attachmentTypes: [attachmentType],
      sdkUsed: options?.sdkUsed || [],
      servicesNeeded: options?.servicesNeeded || [],
      externalFunctionsNeeded: options?.externalFunctionsNeeded || [],
      isAsync: options?.isAsync ?? true,
      modelsRequired: options?.modelsRequired || [], // Include modelsRequired
    };

    const result = await functionOps.createFunction(func);
    return result.success ? func : null;
  }, [functionOps]);

  return {
    // Step operations
    addStep,
    removeStep,
    reorderSteps,
    updateStep,

    // Dependency operations
    addDependency,
    removeDependency,

    // Service operations
    addServiceFunction,
    removeServiceFunction,
    updateServiceProperty,
    deleteService,

    // Middleware operations
    updateMiddlewareConfig,
    toggleMiddlewareEnabled,
    setMiddlewareOrder,

    // Endpoint operations
    attachMiddlewareToEndpoint,
    detachMiddlewareFromEndpoint,
    attachServiceToEndpoint,
    detachServiceFromEndpoint,
    attachModelToEndpoint,
    detachModelFromEndpoint,

    // Function operations
    addFunctionParameter,
    removeFunctionParameter,
    updateFunctionOutput,

    // Entity creation
    createServiceWithDefaults,
    createMiddlewareWithDefaults,
    createEndpointWithDefaults,
    createFunctionWithDefaults,

    // State
    isLoading,
    lastError,
  };
}

export default useBackendEntityOperations;

