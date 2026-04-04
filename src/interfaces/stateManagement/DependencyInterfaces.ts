import { EntityType } from "../entities/EntityType";
import { EdgeType } from "../entities/EdgeType";
import { BackendModel } from "../../data/backendViewData";
import { MetaDataInterface } from "../entities/entity_blueprints/MetaDataInterface";
import { IEntityManager, IDependencyGraph } from "./StateManagerInterfaces";

/**
 * Dependency Edge
 * Represents a relationship between two entities
 */
export interface DependencyEdge {
    /** Unique edge ID */
    id: string;

    /** Source entity ID */
    sourceId: string;

    /** Target entity ID */
    targetId: string;

    /** Type of edge/relationship */
    edgeType: EdgeType;

    /** Additional metadata */
    metadata?: Record<string, unknown>;

    /** Whether this is a static dependency (auto-managed) */
    isStatic?: boolean;

    /** Whether this dependency is required (cannot be easily removed) */
    isRequired?: boolean;

    /** Creation timestamp */
    createdAt?: string;
}

/**
 * Dependency Chain
 * Represents a chain of dependencies
 */
export interface DependencyChain {
    /** Source entity ID */
    sourceId: string;

    /** Target entity ID */
    targetId: string;

    /** Path of entity IDs from source to target */
    path: string[];

    /** Edges in the chain */
    edges: DependencyEdge[];

    /** Length of the chain */
    length: number;
}

/**
 * Dependency Check Result
 * Result of checking if an entity can be deleted
 */
export interface DependencyCheckResult {
    /** Whether the entity can be deleted */
    canDelete: boolean;

    /** Blocking dependencies that prevent deletion */
    blockingDependencies: BlockingDependency[];

    /** Warnings about dependencies */
    warnings: string[];

    /** Whether cascading deletion is allowed */
    allowCascade?: boolean;
}

/**
 * Blocking Dependency
 * A dependency that blocks entity deletion
 */
export interface BlockingDependency {
    /** Entity ID that is blocking */
    entityId: string;

    /** Entity type that is blocking */
    entityType: EntityType;

    /** Type of relationship */
    relationship: string;

    /** Whether this is a static dependency */
    isStatic?: boolean;

    /** Whether this dependency is required */
    isRequired?: boolean;
}

/**
 * Dependency Context
 * Context for dependency operations
 */
export interface DependencyContext {
    /** Entity manager instance */
    entityManager: IEntityManager;

    /** Dependency graph instance */
    dependencyGraph?: IDependencyGraph;

    /** Project metadata */
    metadata?: MetaDataInterface;

    /** Current models */
    models?: BackendModel[];

    /** Additional context data */
    [key: string]: unknown;
}

/**
 * Static Dependency Rule
 * Defines automatic dependencies that are injected
 */
export interface StaticDependencyRule {
    /** Rule ID */
    id: string;

    /** Rule name */
    name: string;

    /** Condition to check if rule should apply */
    condition: (entity: unknown, context: DependencyContext) => boolean;

    /** Function to inject dependencies */
    injectDependencies: (entity: unknown, context: DependencyContext) => DependencyEdge[];

    /** Priority (higher = earlier execution) */
    priority?: number;

    /** Whether this rule is required (cannot be disabled) */
    required?: boolean;

    /** Description of the rule */
    description?: string;
}

/**
 * Cascade Delete Rule
 * Defines cascading deletion behavior
 */
export interface CascadeRule {
    /** Entities to cascade delete */
    cascadeTo: CascadeTarget[];

    /** Entity types that block deletion if they depend on this entity */
    blockIfUsedBy: EntityType[];

    /** Error message template */
    errorMessage?: (entityId: string, blockers: string[]) => string;

    /** Whether to allow deletion if only used by static entities */
    allowIfOnlyStatic?: boolean;
}

/**
 * Cascade Target
 * Target for cascading deletion
 */
export interface CascadeTarget {
    /** Entity type to cascade to */
    entityType: EntityType;

    /** Relationship type */
    relation: EdgeType;

    /** Action to take */
    action: 'delete' | 'removeEdge' | 'update';

    /** Condition function (if any) */
    condition?: (entity: unknown) => boolean;
}

/**
 * Dependency Graph Snapshot
 * Snapshot of the dependency graph for serialization/context
 */
export interface DependencyGraphSnapshot {
    /** All edges */
    edges: DependencyEdge[];

    /** Forward dependencies map (entity ID → array of dependent entity IDs) */
    forwardDeps: Record<string, string[]>;

    /** Backward dependencies map (entity ID → array of entities that depend on it) */
    backwardDeps: Record<string, string[]>;

    /** Timestamp of snapshot */
    timestamp: string;
}

