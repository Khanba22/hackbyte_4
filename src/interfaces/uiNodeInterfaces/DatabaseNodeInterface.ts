import { Node } from "@xyflow/react";
import { DatabaseModelInterface } from "../entities/entity_blueprints/DatabaseModelInterface";
import { XYPosition } from "@xyflow/react";

/**
 * Database Node Data Interface
 * Data structure for Database Model nodes in React Flow
 */
export interface DatabaseNodeDataInterface {
    /** The database model data */
    model: DatabaseModelInterface;

    /** Node label/display name */
    label: string;

    /** Node ID */
    id: string;

    /** Visual theme/color */
    theme?: string;

    /** Whether the node is expanded */
    isExpanded?: boolean;

    /** Position in the canvas */
    position?: XYPosition;

    /** Callback to update the model name */
    updateModelName?: (nodeId: string, name: string) => void;

    /** Callback to add a property to the model */
    addModelProperty?: (nodeId: string, property: {
        name: string;
        type: string;
        reference?: string;
        createEdge?: boolean;
    }) => void;

    /** Callback to remove a property from the model */
    removeModelProperty?: (nodeId: string, propertyName: string) => void;

    /** Callback to update properties */
    updateProperties?: (nodeId: string, properties: DatabaseModelInterface["properties"]) => void;

    /** Callback to add an edge/connection */
    addEdge?: (sourceId: string, targetId: string, property?: string) => void;

    /** Callback to remove an edge */
    removeEdge?: (sourceId: string, targetId: string) => void;

    /** All available models (for reference dropdowns) */
    allModels?: DatabaseModelInterface[];

    /** Additional data */
    [key: string]: unknown;
}

/**
 * Database Node Interface
 * React Flow node representing a Database Model
 */
export interface DatabaseNodeInterface extends Node {
    type: "database_model";
    data: DatabaseNodeDataInterface;
}
