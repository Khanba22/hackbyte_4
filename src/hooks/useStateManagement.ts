/**
 * React Hooks for State Management
 * Provides convenient hooks for interacting with the Advanced State Manager from UI components
 */

import { useCallback, useMemo } from 'react';
import { useStateManager } from '@/context/StateManagerContext';
import {
    StateCommand,
    StateTrigger,
    CommandAction,
} from '@/interfaces/stateManagement/CommandInterfaces';
import { EntityType } from '@/interfaces/entities/EntityType';
import {
    ServiceInterface,
} from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import {
    MiddlewareInterface,
} from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import {
    EndPointInterface,
} from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import {
    FunctionInterface,
} from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { StateChangeEvent } from '@/interfaces/stateManagement/StateManagerInterfaces';
/**
 * Hook for executing commands
 */
export function useCommandExecution() {
    const { executeCommand, executeTrigger, isLoading, lastError } = useStateManager();

    /**
     * Execute a single command
     */
    const execCommand = useCallback(
        async (command: StateCommand) => {
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Execute multiple commands as a trigger
     */
    const execCommands = useCallback(
        async (commands: StateCommand[], options?: { stopOnError?: boolean; rollbackOnError?: boolean }) => {
            const trigger: StateTrigger = {
                id: `trigger_${Date.now()}`,
                name: 'Command Chain',
                commands,
                mode: 'sequential',
                stopOnError: options?.stopOnError ?? true,
                rollbackOnError: options?.rollbackOnError ?? false,
            };
            return await executeTrigger(trigger);
        },
        [executeTrigger]
    );

    return {
        executeCommand: execCommand,
        executeCommands: execCommands,
        isLoading,
        lastError,
    };
}

/**
 * Hook for service operations
 */
export function useServiceOperations() {
    const { executeCommand } = useCommandExecution();

    /**
     * Add a method to a service
     */
    const addMethod = useCallback(
        async (serviceId: string, methodName: string, functionObject: FunctionInterface) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ADD_METHOD,
                target: {
                    service: serviceId,
                    method: methodName,
                },
                functionObject,
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Remove a method from a service
     */
    const removeMethod = useCallback(
        async (serviceId: string, methodName: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.REMOVE_METHOD,
                target: {
                    service: serviceId,
                    method: methodName,
                },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Update a method in a service
     */
    const updateMethod = useCallback(
        async (serviceId: string, methodId: string, updates: Partial<FunctionInterface>) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.UPDATE_METHOD,
                target: {
                    service: serviceId,
                    method: methodId,
                },
                data: { updates },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Create a new service
     */
    const createService = useCallback(
        async (service: ServiceInterface) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ADD_SERVICE,
                target: {
                    service: service.id,
                },
                data: { service },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Update an existing service
     */
    const updateService = useCallback(
        async (serviceId: string, updates: Partial<ServiceInterface>) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.UPDATE_SERVICE,
                target: {
                    service: serviceId,
                },
                data: { updates },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Delete a service
     */
    const deleteService = useCallback(
        async (serviceId: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.REMOVE_SERVICE,
                target: {
                    service: serviceId,
                },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    return {
        addMethod,
        updateMethod,
        removeMethod,
        createService,
        updateService,
        deleteService,
    };
}

/**
 * Hook for middleware operations
 */
export function useMiddlewareOperations() {
    const { executeCommand } = useCommandExecution();

    /**
     * Create a new middleware
     */
    const createMiddleware = useCallback(
        async (middleware: MiddlewareInterface) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ADD_MIDDLEWARE,
                target: {
                    middleware: middleware.id,
                },
                data: { middleware },
                functionObject: middleware.functionId
                    ? undefined
                    : undefined, // TODO: Get function if needed
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Update an existing middleware
     */
    const updateMiddleware = useCallback(
        async (middlewareId: string, updates: Partial<MiddlewareInterface>) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.UPDATE_MIDDLEWARE,
                target: {
                    middleware: middlewareId,
                },
                data: { updates },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Delete a middleware
     */
    const deleteMiddleware = useCallback(
        async (middlewareId: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.REMOVE_MIDDLEWARE,
                target: {
                    middleware: middlewareId,
                },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    return {
        createMiddleware,
        updateMiddleware,
        deleteMiddleware,
    };
}

/**
 * Hook for endpoint operations
 */
export function useEndpointOperations() {
    const { executeCommand } = useCommandExecution();

    /**
     * Create a new endpoint
     */
    const createEndpoint = useCallback(
        async (endpoint: EndPointInterface, functionObject?: FunctionInterface) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ADD_ENDPOINT,
                target: {
                    endpoint: {
                        name: endpoint.name,
                        method: endpoint.method,
                        path: endpoint.path,
                    },
                },
                data: { endpoint },
                functionObject,
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Update an existing endpoint
     */
    const updateEndpoint = useCallback(
        async (endpointId: string, updates: Partial<EndPointInterface>) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.UPDATE_ENDPOINT,
                target: {
                    endpoint: {
                        name: endpointId,
                    },
                },
                data: { updates },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Delete an endpoint
     */
    const deleteEndpoint = useCallback(
        async (endpointId: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.REMOVE_ENDPOINT,
                target: {
                    endpoint: {
                        name: endpointId,
                    },
                },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Attach middleware to an endpoint (command-based)
     */
    const attachMiddleware = useCallback(
        async (endpointId: string, middlewareId: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ATTACH_MIDDLEWARE_TO_ENDPOINT,
                target: {
                    endpoint: {
                        name: endpointId,
                    },
                },
                data: { middlewareId },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Detach middleware by updating endpoint data
     */
    const detachMiddleware = useCallback(
        async (endpoint: EndPointInterface, middlewareId: string) => {
            const nextIds = (endpoint.middlewareIds || []).filter((id) => id !== middlewareId);
            const nextRequired = ((endpoint as any).middlewareRequired || []).filter((id: string) => id !== middlewareId);
            return await updateEndpoint(endpoint.id, {
                middlewareIds: nextIds,
                middlewareRequired: nextRequired,
            } as any);
        },
        [updateEndpoint]
    );

    /**
     * Attach a function (handler) to an endpoint
     */
    const attachFunction = useCallback(
        async (endpointId: string, functionId: string, functionObject?: FunctionInterface) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ATTACH_FUNCTION_TO_ENDPOINT,
                target: {
                    endpoint: {
                        name: endpointId,
                    },
                },
                data: { functionId },
                functionObject,
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Attach a service to an endpoint
     */
    const attachService = useCallback(
        async (endpointId: string, serviceId: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ATTACH_SERVICE_TO_ENDPOINT,
                target: {
                    endpoint: {
                        name: endpointId,
                    },
                },
                data: { serviceId },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    /**
     * Update models required for an endpoint
     */
    const updateEndpointModels = useCallback(
        async (endpoint: EndPointInterface, modelId: string, shouldAdd: boolean) => {
            const current = new Set(endpoint.modelsRequired || []);
            if (shouldAdd) {
                current.add(modelId);
            } else {
                current.delete(modelId);
            }
            return await updateEndpoint(endpoint.id, {
                modelsRequired: Array.from(current),
                modelName: shouldAdd ? modelId : endpoint.modelName === modelId ? undefined : endpoint.modelName,
            });
        },
        [updateEndpoint]
    );

    return {
        createEndpoint,
        updateEndpoint,
        deleteEndpoint,
        attachMiddleware,
        detachMiddleware,
        attachFunction,
        attachService,
        updateEndpointModels,
    };
}

/**
 * Hook for function operations
 */
export function useFunctionOperations() {
    const { executeCommand } = useCommandExecution();

    const createFunction = useCallback(
        async (func: FunctionInterface) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.ADD_FUNCTION,
                target: {
                    functionId: func.id,
                },
                functionObject: func,
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    const updateFunction = useCallback(
        async (functionId: string, updates: Partial<FunctionInterface>) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.UPDATE_FUNCTION,
                target: {
                    functionId,
                },
                data: { updates },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    const deleteFunction = useCallback(
        async (functionId: string) => {
            const command: StateCommand = {
                id: `cmd_${Date.now()}`,
                action: CommandAction.REMOVE_FUNCTION,
                target: {
                    functionId,
                },
                timestamp: new Date().toISOString(),
            };
            return await executeCommand(command);
        },
        [executeCommand]
    );

    return {
        createFunction,
        updateFunction,
        deleteFunction,
    };
}

/**
 * Hook for checking entity dependencies
 */
export function useEntityDependencies() {
    const { getEntityWithDependencies, canDeleteEntity, systemState } = useStateManager();

    /**
     * Get dependencies for an entity
     */
    const getDependencies = useCallback(
        (entityId: string, entityType: EntityType) => {
            return getEntityWithDependencies(entityId, entityType);
        },
        [getEntityWithDependencies]
    );

    /**
     * Check if entity can be deleted
     */
    const canDelete = useCallback(
        (entityId: string, entityType: EntityType) => {
            return canDeleteEntity(entityId, entityType);
        },
        [canDeleteEntity]
    );

    /**
     * Get blocking dependencies
     */
    const getBlockingDependencies = useCallback(
        (entityId: string, entityType: EntityType) => {
            const entityWithDeps = getEntityWithDependencies(entityId, entityType);
            return entityWithDeps?.blockingDependencies?.blockingDependencies || [];
        },
        [getEntityWithDependencies]
    );

    return {
        getDependencies,
        canDelete,
        getBlockingDependencies,
        systemState,
    };
}

/**
 * Hook for getting system state
 */
export function useSystemState() {
    const { systemState, getSystemState } = useStateManager();

    const services = useMemo(() => systemState.services, [systemState.services]);
    const middlewares = useMemo(() => systemState.middlewares, [systemState.middlewares]);
    const endpoints = useMemo(() => systemState.endpoints, [systemState.endpoints]);
    const functions = useMemo(() => systemState.functions, [systemState.functions]);
    const models = useMemo(() => systemState.models, [systemState.models]);

    return {
        systemState,
        services,
        middlewares,
        endpoints,
        functions,
        models,
        refresh: getSystemState,
    };
}

/**
 * Hook for state change events
 */
export function useStateEvents() {
    const { recentEvents } = useStateManager();

    const latestEvent = useMemo(() => {
        return recentEvents[0] || null;
    }, [recentEvents]);

    const eventsByType = useMemo(() => {
        const grouped: Record<string, StateChangeEvent[]> = {};
        recentEvents.forEach(event => {
            if (!grouped[event.type]) {
                grouped[event.type] = [];
            }
            grouped[event.type].push(event);
        });
        return grouped;
    }, [recentEvents]);

    return {
        recentEvents,
        latestEvent,
        eventsByType,
    };
}

