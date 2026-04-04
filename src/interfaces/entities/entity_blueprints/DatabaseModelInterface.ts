import { EntityBase } from "./EntityBase";
import { ModelPropertyInterface } from "./ModelPropertyInterface";

/**
 * Database Model Interface
 * Represents a database table/model with its properties and configuration
 */
export interface DatabaseModelInterface extends EntityBase {
    /** Name of the database model/table */
    name: string;

    /** Properties/fields of the model */
    properties: ModelPropertyInterface[];

    /** Model options and configuration */
    options?: {
        /** Whether to include createdAt and updatedAt timestamps */
        timestamps?: boolean;
        /** Whether this model is soft-deletable */
        softDelete?: boolean;
        /** Custom table name (if different from model name) */
        tableName?: string;
    };

    /** Relationships to other models */
    relationships?: {
        /** One-to-many relationships */
        hasMany?: string[];
        /** Many-to-one relationships */
        belongsTo?: string[];
        /** Many-to-many relationships */
        hasManyAndBelongsToMany?: string[];
    };
}

