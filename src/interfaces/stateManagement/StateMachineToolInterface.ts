/**
 * State Machine Tool Interface
 * 
 * This interface defines all methods available as tool endpoints for the state machine.
 * It provides a complete abstraction layer over the AdvancedStateManager, making all
 * functionality available as discrete, callable tool methods.
 * 
 * This interface ensures that:
 * - All state machine operations are accessible as tools
 * - Each method is atomic and well-defined
 * - Return types are clear and predictable
 * - Error handling is consistent
 * 
 * ## Organization
 * 
 * Methods are organized into logical groups:
 * 
 * 1. **Command Execution** - Low-level command/trigger execution
 * 2. **Service Operations** - CRUD operations for services
 * 3. **Middleware Operations** - CRUD operations for middlewares
 * 4. **Endpoint Operations** - CRUD operations for endpoints
 * 5. **Function Operations** - CRUD operations for functions
 * 6. **Model Operations** - Sync and delete operations for models
 * 7. **Dependency Operations** - Managing relationships and dependencies
 * 8. **System State Operations** - Overall state management
 * 9. **Static Dependency Operations** - Automatic dependency injection
 * 10. **Event Subscription** - State change event handling
 * 11. **Edge Operations** - Direct edge/relationship queries
 * 12. **Query Operations** - General entity queries
 * 13. **Validation Operations** - Pre-execution validation
 * 14. **Utility Operations** - Statistics and maintenance
 * 
 * ## Usage Patterns
 * 
 * ### High-Level Operations (Recommended)
 * Use the specific CRUD methods (createService, updateEndpoint, etc.) for most operations.
 * These methods handle command creation, validation, and execution automatically.
 * 
 * ### Low-Level Operations (Advanced)
 * Use executeCommand/executeTrigger for batch operations or custom command sequences.
 * 
 * ### Dependency Management
 * Use checkDependencies/canDeleteEntity before deletions to verify safety.
 * Use cascadeDelete when you want to delete an entity and all its dependencies.
 * 
 * ### Query Operations
 * Use getEntity/getEntitiesByType for read-only queries.
 * Use getEntityWithDependencies when you need dependency information.
 */

import { EntityType } from '@/interfaces/entities/EntityType';
import { ServiceInterface } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface } from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import { EndPointInterface } from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { BackendModel } from '@/data/backendViewData';
import {
    StateCommand,
    StateTrigger,
    CommandExecutionResult,
    TriggerExecutionResult,
    ValidationResult,
} from './CommandInterfaces';
import {
    SystemState,
    EntityWithDependencies,
    StateChangeEvent,
    CascadeDeleteResult
} from './StateManagerInterfaces';
import { DependencyCheckResult } from './DependencyInterfaces';
import { EdgeType } from '@/managers/EntityManager';

/**
 * State Machine Tool Interface
 * Complete abstraction of all state machine operations as tools
 */
export interface IStateMachineTool {
    // ==================== COMMAND EXECUTION ====================

    /**
     * Execute a single command
     * @param command - The command to execute
     * @returns Execution result with affected entities and edges
     */
    executeCommand(command: StateCommand): Promise<CommandExecutionResult>;

    /**
     * Execute a trigger (chain of commands)
     * @param trigger - The trigger containing commands to execute
     * @returns Execution result with aggregated results
     */
    executeTrigger(trigger: StateTrigger): Promise<TriggerExecutionResult>;

    /**
     * Validate a command before execution
     * @param command - The command to validate
     * @returns Validation result with errors and warnings
     */
    validateCommand(command: StateCommand): Promise<ValidationResult>;


    // ==================== SERVICE OPERATIONS ====================

    /**
     * Create a new service
     * @param service - The service to create
     * @returns Execution result
     */
    createService(service: ServiceInterface): Promise<CommandExecutionResult>;

    /**
     * Update an existing service
     * @param serviceId - The ID of the service to update
     * @param updates - Partial updates to apply
     * @returns Execution result
     */
    updateService(serviceId: string, updates: Partial<ServiceInterface>): Promise<CommandExecutionResult>;

    /**
     * Delete a service
     * @param serviceId - The ID of the service to delete
     * @param force - Force deletion even if dependencies exist
     * @returns Execution result with cascade information
     */
    deleteService(serviceId: string, force?: boolean): Promise<CommandExecutionResult>;

    /**
     * Get a service by ID
     * @param serviceId - The service ID
     * @returns The service or null if not found
     */
    getService(serviceId: string): ServiceInterface | null;

    /**
     * Get all services
     * @returns Array of all services
     */
    getServices(): ServiceInterface[];

    /**
     * Add a method (function) to a service
     * @param serviceId - The service ID
     * @param functionObject - The function to add as a method
     * @returns Execution result
     */
    addMethodToService(serviceId: string, functionObject: FunctionInterface): Promise<CommandExecutionResult>;

    /**
     * Update a method in a service
     * @param serviceId - The service ID
     * @param methodId - The method/function ID
     * @param updates - Partial updates to apply
     * @returns Execution result
     */
    updateMethodInService(serviceId: string, methodId: string, updates: Partial<FunctionInterface>): Promise<CommandExecutionResult>;

    /**
     * Remove a method from a service
     * @param serviceId - The service ID
     * @param methodId - The method/function ID to remove
     * @returns Execution result
     */
    removeMethodFromService(serviceId: string, methodId: string): Promise<CommandExecutionResult>;


    // ==================== MIDDLEWARE OPERATIONS ====================

    /**
     * Create a new middleware
     * @param middleware - The middleware to create
     * @returns Execution result
     */
    createMiddleware(middleware: MiddlewareInterface): Promise<CommandExecutionResult>;

    /**
     * Update an existing middleware
     * @param middlewareId - The ID of the middleware to update
     * @param updates - Partial updates to apply
     * @returns Execution result
     */
    updateMiddleware(middlewareId: string, updates: Partial<MiddlewareInterface>): Promise<CommandExecutionResult>;

    /**
     * Delete a middleware
     * @param middlewareId - The ID of the middleware to delete
     * @param force - Force deletion even if dependencies exist
     * @returns Execution result with cascade information
     */
    deleteMiddleware(middlewareId: string, force?: boolean): Promise<CommandExecutionResult>;

    /**
     * Get a middleware by ID
     * @param middlewareId - The middleware ID
     * @returns The middleware or null if not found
     */
    getMiddleware(middlewareId: string): MiddlewareInterface | null;

    /**
     * Get all middlewares
     * @returns Array of all middlewares
     */
    getMiddlewares(): MiddlewareInterface[];

    /**
     * Attach a function to middleware
     * @param middlewareId - The middleware ID
     * @param functionId - The function ID to attach
     * @param functionObject - Optional function object if creating new function
     * @returns Execution result
     */
    attachFunctionToMiddleware(middlewareId: string, functionId: string, functionObject?: FunctionInterface): Promise<CommandExecutionResult>;


    // ==================== ENDPOINT OPERATIONS ====================

    /**
     * Create a new endpoint
     * @param endpoint - The endpoint to create
     * @param functionObject - Optional handler function object
     * @returns Execution result
     */
    createEndpoint(endpoint: EndPointInterface, functionObject?: FunctionInterface): Promise<CommandExecutionResult>;

    /**
     * Update an existing endpoint
     * @param endpointId - The ID of the endpoint to update
     * @param updates - Partial updates to apply
     * @returns Execution result
     */
    updateEndpoint(endpointId: string, updates: Partial<EndPointInterface>): Promise<CommandExecutionResult>;

    /**
     * Delete an endpoint
     * @param endpointId - The ID of the endpoint to delete
     * @param force - Force deletion even if dependencies exist
     * @returns Execution result with cascade information
     */
    deleteEndpoint(endpointId: string, force?: boolean): Promise<CommandExecutionResult>;

    /**
     * Get an endpoint by ID
     * @param endpointId - The endpoint ID
     * @returns The endpoint or null if not found
     */
    getEndpoint(endpointId: string): EndPointInterface | null;

    /**
     * Get all endpoints
     * @returns Array of all endpoints
     */
    getEndpoints(): EndPointInterface[];

    /**
     * Attach middleware to an endpoint
     * @param endpointId - The endpoint ID
     * @param middlewareId - The middleware ID to attach
     * @returns Execution result
     */
    attachMiddlewareToEndpoint(endpointId: string, middlewareId: string): Promise<CommandExecutionResult>;

    /**
     * Detach middleware from an endpoint
     * @param endpointId - The endpoint ID
     * @param middlewareId - The middleware ID to detach
     * @returns Execution result
     */
    detachMiddlewareFromEndpoint(endpointId: string, middlewareId: string): Promise<CommandExecutionResult>;

    /**
     * Attach a function (handler) to an endpoint
     * @param endpointId - The endpoint ID
     * @param functionId - The function ID to attach
     * @param functionObject - Optional function object if creating new function
     * @returns Execution result
     */
    attachFunctionToEndpoint(endpointId: string, functionId: string, functionObject?: FunctionInterface): Promise<CommandExecutionResult>;

    /**
     * Attach a service to an endpoint
     * @param endpointId - The endpoint ID
     * @param serviceId - The service ID to attach
     * @returns Execution result
     */
    attachServiceToEndpoint(endpointId: string, serviceId: string): Promise<CommandExecutionResult>;

    /**
     * Update models required for an endpoint
     * @param endpointId - The endpoint ID
     * @param modelIds - Array of model IDs that are required
     * @returns Execution result
     */
    updateEndpointModels(endpointId: string, modelIds: string[]): Promise<CommandExecutionResult>;


    // ==================== FUNCTION OPERATIONS ====================

    /**
     * Create a new function
     * @param functionObject - The function to create
     * @returns Execution result
     */
    createFunction(functionObject: FunctionInterface): Promise<CommandExecutionResult>;

    /**
     * Update an existing function
     * @param functionId - The ID of the function to update
     * @param updates - Partial updates to apply
     * @returns Execution result
     */
    updateFunction(functionId: string, updates: Partial<FunctionInterface>): Promise<CommandExecutionResult>;

    /**
     * Delete a function
     * @param functionId - The ID of the function to delete
     * @param force - Force deletion even if dependencies exist
     * @returns Execution result
     */
    deleteFunction(functionId: string, force?: boolean): Promise<CommandExecutionResult>;

    /**
     * Get a function by ID
     * @param functionId - The function ID
     * @returns The function or null if not found
     */
    getFunction(functionId: string): FunctionInterface | null;

    /**
     * Get all functions
     * @returns Array of all functions
     */
    getFunctions(): FunctionInterface[];


    // ==================== MODEL OPERATIONS ====================

    /**
     * Sync a model (create or update)
     * @param model - The model to sync
     * @returns Execution result
     */
    syncModel(model: BackendModel): Promise<CommandExecutionResult>;

    /**
     * Delete a model
     * @param modelId - The ID of the model to delete
     * @param force - Force deletion even if dependencies exist
     * @returns Execution result with cascade information
     */
    deleteModel(modelId: string, force?: boolean): Promise<CommandExecutionResult>;

    /**
     * Get a model by ID
     * @param modelId - The model ID
     * @returns The model or null if not found
     */
    getModel(modelId: string): BackendModel | null;

    /**
     * Get all models
     * @returns Array of all models
     */
    getModels(): BackendModel[];


    // ==================== DEPENDENCY OPERATIONS ====================

    /**
     * Add a dependency edge between entities
     * @param sourceId - Source entity ID
     * @param targetId - Target entity ID
     * @param sourceType - Source entity type
     * @param targetType - Target entity type
     * @param edgeType - Type of edge/dependency
     * @param metadata - Optional metadata for the edge
     * @returns Execution result
     */
    addDependency(
        sourceId: string,
        targetId: string,
        sourceType: EntityType,
        targetType: EntityType,
        edgeType: EdgeType,
        metadata?: Record<string, unknown>
    ): Promise<CommandExecutionResult>;

    /**
     * Remove a dependency edge between entities
     * @param sourceId - Source entity ID
     * @param targetId - Target entity ID
     * @param edgeType - Optional edge type filter
     * @returns Execution result
     */
    removeDependency(
        sourceId: string,
        targetId: string,
        edgeType?: EdgeType
    ): Promise<CommandExecutionResult>;

    /**
     * Check dependencies for an entity
     * @param entityId - The entity ID to check
     * @param entityType - The entity type
     * @returns Dependency check result with blocking dependencies
     */
    checkDependencies(entityId: string, entityType: EntityType): DependencyCheckResult;

    /**
     * Get entity with all dependency information
     * @param entityId - The entity ID
     * @param entityType - The entity type
     * @returns Entity with dependencies, dependents, and deletion status
     */
    getEntityWithDependencies(entityId: string, entityType: EntityType): EntityWithDependencies | null;

    /**
     * Check if an entity can be deleted
     * @param entityId - The entity ID
     * @param entityType - The entity type
     * @returns True if entity can be deleted
     */
    canDeleteEntity(entityId: string, entityType: EntityType): boolean;

    /**
     * Get blocking dependencies for an entity
     * @param entityId - The entity ID
     * @param entityType - The entity type
     * @returns Array of blocking dependencies
     */
    getBlockingDependencies(entityId: string, entityType: EntityType): Array<{ entityId: string; entityType: EntityType; relationship: string }>;

    /**
     * Cascade delete an entity (delete entity and its dependencies)
     * @param entityId - The entity ID to delete
     * @param entityType - The entity type
     * @param force - Force deletion even if dependencies exist
     * @returns Cascade delete result
     */
    cascadeDelete(entityId: string, entityType: EntityType, force?: boolean): Promise<CascadeDeleteResult>;


    // ==================== SYSTEM STATE OPERATIONS ====================

    /**
     * Get the current system state snapshot
     * @returns Complete system state with all entities and dependencies
     */
    getSystemState(): SystemState;

    /**
     * Reset the entire system state
     * @param metadata - Optional metadata to set after reset
     * @returns void
     */
    resetState(metadata?: MetaDataInterface): void;

    /**
     * Update project metadata without altering entities
     * @param metadata - The metadata to set
     * @returns void
     */
    setMetadata(metadata?: MetaDataInterface): void;

    /**
     * Get current project metadata
     * @returns Current metadata or undefined
     */
    getMetadata(): MetaDataInterface ;


    // ==================== STATIC DEPENDENCY OPERATIONS ====================

    /**
     * Apply static dependencies automatically based on entity properties
     * This injects common dependencies (e.g., auth middleware) based on rules
     * @param entity - The entity to apply static dependencies to
     * @param entityType - The entity type
     * @returns void
     */
    applyStaticDependencies(entity: unknown, entityType: EntityType): void;


    // ==================== EVENT SUBSCRIPTION ====================

    /**
     * Subscribe to state change events
     * @param callback - Callback function to receive events
     * @returns Unsubscribe function
     */
    subscribe(callback: (event: StateChangeEvent) => void): () => void;

    /**
     * Get recent state change events
     * @param limit - Maximum number of events to return (default: 50)
     * @returns Array of recent events
     */
    getRecentEvents(limit?: number): StateChangeEvent[];


    // ==================== EDGE OPERATIONS ====================

    /**
     * Get all edges for an entity
     * @param entityId - The entity ID
     * @returns Array of edges connected to the entity
     */
    getEdgesForEntity(entityId: string): Array<{
        id: string;
        sourceId: string;
        targetId: string;
        edgeType: EdgeType;
        metadata?: Record<string, unknown>;
    }>;

    /**
     * Get all edges in the system
     * @returns Array of all edges
     */
    getAllEdges(): Array<{
        id: string;
        sourceId: string;
        targetId: string;
        sourceType: EntityType;
        targetType: EntityType;
        edgeType: EdgeType;
        metadata?: Record<string, unknown>;
    }>;

    /**
     * Find an edge between two entities
     * @param sourceId - Source entity ID
     * @param targetId - Target entity ID
     * @param edgeType - Optional edge type filter
     * @returns The edge or undefined if not found
     */
    findEdge(sourceId: string, targetId: string, edgeType?: EdgeType): {
        id: string;
        sourceId: string;
        targetId: string;
        edgeType: EdgeType;
        metadata?: Record<string, unknown>;
    } | undefined;


    // ==================== QUERY OPERATIONS ====================

    /**
     * Get all entities of a specific type
     * @param entityType - The entity type to query
     * @returns Array of entities
     */
    getEntitiesByType(entityType: EntityType): unknown[];

    /**
     * Get entity by ID and type
     * @param entityId - The entity ID
     * @param entityType - The entity type
     * @returns The entity or null if not found
     */
    getEntity(entityId: string, entityType: EntityType): unknown | null;

    /**
     * Check if an entity exists
     * @param entityId - The entity ID
     * @param entityType - The entity type
     * @returns True if entity exists
     */
    entityExists(entityId: string, entityType: EntityType): boolean;


    // ==================== VALIDATION OPERATIONS ====================

    /**
     * Validate an entity before creation/update
     * @param entity - The entity to validate
     * @param entityType - The entity type
     * @returns Validation result
     */
    validateEntity(entity: unknown, entityType: EntityType): ValidationResult;

    /**
     * Check if a command can be executed safely
     * @param command - The command to check
     * @returns True if command can be executed
     */
    canExecuteCommand(command: StateCommand): Promise<boolean>;


    // ==================== UTILITY OPERATIONS ====================

    /**
     * Get system statistics
     * @returns Statistics about entities and edges
     */
    getStats(): {
        services: number;
        middlewares: number;
        endpoints: number;
        functions: number;
        models: number;
        edges: number;
    };

    /**
     * Get entity count by type
     * @returns Map of entity type to count
     */
    getEntityCounts(): Record<EntityType, number>;

    /**
     * Clear all entities and edges (reset to empty state)
     * @returns void
     */
    clear(): void;
}

