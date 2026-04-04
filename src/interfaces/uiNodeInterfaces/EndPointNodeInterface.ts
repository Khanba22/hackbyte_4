import { Node } from "@xyflow/react";
import { EndPointInterface } from '../entities/entity_blueprints/EndPointInterface';
import { FunctionInterface } from '../entities/entity_blueprints/FunctionInterface';
import { MiddlewareInterface } from '../entities/entity_blueprints/MiddlewareInterface';
import { DatabaseModelInterface } from '../entities/entity_blueprints/DatabaseModelInterface';
import { XYPosition } from '@xyflow/react';

/**
 * Endpoint Node Data Interface
 * Data structure for Endpoint nodes in React Flow
 */
export interface EndPointNodeDataInterface {
    /** The endpoint data */
    endpoint: EndPointInterface;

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

    /** Callback to update the endpoint name */
    updateEndpointName?: (nodeId: string, name: string) => void;

    /** Callback to update the HTTP method */
    updateMethod?: (nodeId: string, method: EndPointInterface["method"]) => void;

    /** Callback to update the path */
    updatePath?: (nodeId: string, path: string) => void;

    /** Callback to update the description */
    updateDescription?: (nodeId: string, description: string) => void;

    /** Callback to update access level */
    updateAccessLevel?: (nodeId: string, accessLevel: EndPointInterface["accessLevel"]) => void;

    /** Callback to toggle authentication requirement */
    toggleAuth?: (nodeId: string, requiresAuth: boolean) => void;

    /** Callback to attach a handler function */
    attachHandlerFunction?: (nodeId: string, functionId: string) => void;

    /** Callback to detach the handler function */
    detachHandlerFunction?: (nodeId: string) => void;

    /** Callback to attach middleware */
    attachMiddleware?: (nodeId: string, middlewareId: string) => void;

    /** Callback to detach middleware */
    detachMiddleware?: (nodeId: string, middlewareId: string) => void;

    /** Callback to update inputs (consolidated request structure) */
    updateInputs?: (nodeId: string, inputs: EndPointInterface["inputs"]) => void;

    /** Callback to update outputs (consolidated response structure) */
    updateOutputs?: (nodeId: string, outputs: EndPointInterface["outputs"]) => void;

    /** Callback to update tags */
    updateTags?: (nodeId: string, tags: string[]) => void;

    /** Callback to toggle enabled state */
    toggleEnabled?: (nodeId: string, enabled: boolean) => void;

    /** Callback to link to a database model */
    linkToModel?: (nodeId: string, modelId: string) => void;

    /** Callback to add an edge/connection */
    addEdge?: (sourceId: string, targetId: string, property?: string) => void;

    /** Callback to remove an edge */
    removeEdge?: (nodeId: string, targetId: string) => void;

    /** All available functions (for handler selection) */
    allFunctions?: FunctionInterface[];

    /** All available middlewares (for attachment) */
    allMiddlewares?: MiddlewareInterface[];

    /** All available models (for linking) */
    allModels?: DatabaseModelInterface[];

    /** Additional data */
    [key: string]: unknown;
}

/**
 * Endpoint Node Interface
 * React Flow node representing an API Endpoint
 */
export interface EndPointNodeInterface extends Node {
    type: "endpoint_model";
    data: EndPointNodeDataInterface;
}
