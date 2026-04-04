import { EntityType } from "../entities/EntityType";
import { BackendModel } from "../../data/backendViewData";
import { ServiceInterface } from "../entities/entity_blueprints/ServiceInterface";
import { MiddlewareInterface } from "../entities/entity_blueprints/MiddlewareInterface";
import { EndPointInterface } from "../entities/entity_blueprints/EndPointInterface";
import { FunctionInterface } from "../entities/entity_blueprints/FunctionInterface";
import { StateCommand, StateTrigger, ValidationResult, CommandExecutionResult, TriggerExecutionResult } from "./CommandInterfaces";
import { DependencyCheckResult, DependencyGraphSnapshot } from "./DependencyInterfaces";
import { MetaDataInterface } from "../entities/entity_blueprints/MetaDataInterface";

/**
 * System State
 * Complete snapshot of all entities in the system
 */
export interface SystemState {
    /** All models */
    models: BackendModel[];

    /** All services */
    services: ServiceInterface[];

    /** All middlewares */
    middlewares: MiddlewareInterface[];

    /** All endpoints */
    endpoints: EndPointInterface[];

    /** All functions */
    functions: FunctionInterface[];

    /** Dependency graph snapshot */
    dependencyGraph: DependencyGraphSnapshot;

    /** Project metadata */
    metadata?: MetaDataInterface;

    /** Timestamp of state */
    timestamp: string;
}

/**
 * Entity With Dependencies
 * Entity with its dependency information
 */
export interface EntityWithDependencies {
    /** Entity ID */
    entityId: string;

    /** Entity type */
    entityType: EntityType;

    /** Entity data */
    entity: unknown;

    /** Dependencies (what this entity uses) */
    dependencies: string[];

    /** Dependents (what uses this entity) */
    dependents: string[];

    /** Whether entity can be deleted */
    canDelete: boolean;

    /** Blocking dependencies if cannot be deleted */
    blockingDependencies?: DependencyCheckResult;
}

/**
 * Advanced State Manager Interface
 * Main interface for state management operations
 */
export interface IAdvancedStateManager {
    /**
     * Execute a single command
     */
    executeCommand(command: StateCommand): Promise<CommandExecutionResult>;

    /**
     * Execute a trigger (chain of commands)
     */
    executeTrigger(trigger: StateTrigger): Promise<TriggerExecutionResult>;

    /**
     * Validate command before execution
     */
    validateCommand(command: StateCommand): Promise<ValidationResult>;

    /**
     * Check dependencies before deletion
     */
    checkDependencies(entityId: string, entityType: EntityType): DependencyCheckResult;

    /**
     * Apply static dependencies automatically
     */
    applyStaticDependencies(entity: unknown, entityType: EntityType): void;

    /**
     * Cascade delete (with validation)
     */
    cascadeDelete(entityId: string, entityType: EntityType, force?: boolean): Promise<CascadeDeleteResult>;

    /**
     * Get current system state snapshot
     */
    getSystemState(): SystemState;

    /**
     * Get entity with dependencies
     */
    getEntityWithDependencies(entityId: string, entityType: EntityType): EntityWithDependencies | null;

    /**
     * Subscribe to state changes
     */
    subscribe(callback: (event: StateChangeEvent) => void): () => void;
}

/**
 * Cascade Delete Result
 */
export interface CascadeDeleteResult {
    /** Whether deletion was successful */
    success: boolean;

    /** Deleted entity IDs */
    deletedEntities: string[];

    /** Removed edge IDs */
    removedEdges: string[];

    /** Errors encountered */
    errors: string[];
}

/**
 * State Change Event
 * Event emitted when state changes
 */
export interface StateChangeEvent {
    /** Event type */
    type: 'entity_created' | 'entity_updated' | 'entity_deleted' | 'edge_added' | 'edge_removed' | 'system_reset' | 'metadata_updated';

    /** Entity type */
    entityType?: EntityType;

    /** Entity ID */
    entityId?: string;

    /** Edge ID (for edge events) */
    edgeId?: string;

    /** Entity data (for created/updated) */
    entity?: unknown;

    /** Timestamp */
    timestamp: string;
}

/**
 * Entity Manager Interface
 * Interface for managing entities (will be implemented separately)
 */
export interface IEntityManager {
    /** Get all models */
    getModels(): BackendModel[];

    /** Get all services */
    getServices(): ServiceInterface[];

    /** Get all middlewares */
    getMiddlewares(): MiddlewareInterface[];

    /** Get all endpoints */
    getEndpoints(): EndPointInterface[];

    /** Get all functions */
    getFunctions(): FunctionInterface[];

    /** Get entity by ID and type */
    getEntity(entityId: string, entityType: EntityType): unknown | null;

    /** Add entity */
    addEntity(entity: unknown, entityType: EntityType): void;

    /** Update entity */
    updateEntity(entityId: string, entityType: EntityType, updates: Partial<unknown>): void;

    getMetaData(): MetaDataInterface;

    /** Delete entity */
    deleteEntity(entityId: string, entityType: EntityType): void;
}

/**
 * Dependency Graph Interface
 * Interface for managing dependency graph (will be implemented separately)
 */
export interface IDependencyGraph {
    /** Add dependency edge */
    addEdge(sourceId: string, targetId: string, edgeType: string, metadata?: Record<string, unknown>): void;

    /** Remove dependency edge */
    removeEdge(sourceId: string, targetId: string): void;

    /** Get all dependencies (what an entity uses) */
    getDependencies(entityId: string): string[];

    /** Get all dependents (what uses an entity) */
    getDependents(entityId: string): string[];

    /** Check if entity can be deleted */
    canDelete(entityId: string, allowCascade?: boolean): DependencyCheckResult;

    /** Get dependency chain */
    getDependencyChain(sourceId: string, targetId: string): string[] | null;

    /** Get snapshot of graph */
    getSnapshot(): DependencyGraphSnapshot;
}

