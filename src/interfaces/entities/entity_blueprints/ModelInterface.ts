import { EntityBase } from "./EntityBase";
import { ModelPropertyInterface } from "./ModelPropertyInterface";

/**
 * Model Interface
 * Represents a database model/entity schema (read-only, synced from database)
 */
export interface ModelInterface extends Omit<EntityBase, 'id'> {
    /** Unique identifier for the model (may be generated from name if not provided) */
    id?: string;

    /** Model name (PascalCase) - from database table/collection name */
    name: string;

    /** Schema properties/fields of the model */
    properties: ModelPropertyInterface[];

    /** Model configuration options */
    options?: {
        timestamps: boolean;
    };

    /** READ-ONLY FLAG: Indicates this model is synced from database */
    readonly isSynced?: boolean;

    /** Sync metadata (when was it last synced, source database, etc.) */
    syncMetadata?: {
        /** ISO timestamp of last sync */
        lastSyncedAt?: string;
        /** Database name/connection identifier */
        sourceDatabase?: string;
        /** Sync status */
        syncStatus?: 'synced' | 'pending' | 'error';
        /** Error message if sync failed */
        syncError?: string;
    };

    /** Database table/collection name (may differ from model name) */
    tableName?: string;

    /** Schema name (for databases that support schemas like PostgreSQL) */
    schemaName?: string;

    // DEPRECATED: Legacy UI properties (migrate to ui property)
    /** @deprecated Use ui.position instead */
    position?: {
        x: number;
        y: number;
    };
    /** @deprecated Use ui.isExpanded instead */
    isExpanded?: boolean;
}