import { Node } from "@xyflow/react";
import { MiddlewareInterface } from '../entities/entity_blueprints/MiddlewareInterface';
import { FunctionInterface } from '../entities/entity_blueprints/FunctionInterface';
import { XYPosition } from '@xyflow/react';

/**
 * Middleware Node Data Interface
 * Data structure for Middleware nodes in React Flow
 */
export interface MiddlewareNodeDataInterface {
    /** The middleware data */
    middleware: MiddlewareInterface;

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

    /** Callback to update the middleware name */
    updateMiddlewareName?: (nodeId: string, name: string) => void;

    /** Callback to update middleware description */
    updateDescription?: (nodeId: string, description: string) => void;

    /** Callback to update middleware type */
    updateMiddlewareType?: (nodeId: string, type: MiddlewareInterface["middlewareType"]) => void;

    /** Callback to attach a function to the middleware */
    attachFunction?: (nodeId: string, functionId: string) => void;

    /** Callback to detach a function from the middleware */
    detachFunction?: (nodeId: string, functionId: string) => void;

    /** Callback to update attached function IDs */
    updateFunctionIds?: (nodeId: string, functionIds: string[]) => void;

    /** Callback to update success responses */
    updateSuccessResponses?: (nodeId: string, responses: MiddlewareInterface["successResponses"]) => void;

    /** Callback to update failed responses */
    updateFailedResponses?: (nodeId: string, responses: MiddlewareInterface["failedResponses"]) => void;

    /** Callback to update implementation steps */
    updateImplementationSteps?: (nodeId: string, steps: string[]) => void;

    /** Callback to update configuration */
    updateConfig?: (nodeId: string, config: Record<string, unknown>) => void;

    /** Callback to add an edge/connection */
    addEdge?: (sourceId: string, targetId: string, property?: string) => void;

    /** Callback to remove an edge */
    removeEdge?: (sourceId: string, targetId: string) => void;

    /** All available functions (for attachment) */
    allFunctions?: FunctionInterface[];

    /** Additional data */
    [key: string]: unknown;
}

/**
 * Middleware Node Interface
 * React Flow node representing a Middleware
 */
export interface MiddlewareNodeInterface extends Node {
    type: "middleware_model";
    data: MiddlewareNodeDataInterface;
}
