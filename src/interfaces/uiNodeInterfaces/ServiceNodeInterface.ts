import { Node } from "@xyflow/react";
import { ServiceInterface } from '../entities/entity_blueprints/ServiceInterface';
import { FunctionInterface } from '../entities/entity_blueprints/FunctionInterface';
import { XYPosition } from '@xyflow/react';

/**
 * Service Node Data Interface
 * Data structure for Service nodes in React Flow
 */
export interface ServiceNodeDataInterface {
    /** The service data */
    service: ServiceInterface;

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

    /** Callback to update the service name */
    updateServiceName?: (nodeId: string, name: string) => void;

    /** Callback to add a function to the service */
    addFunction?: (nodeId: string, functionData: FunctionInterface) => void;

    /** Callback to remove a function from the service */
    removeFunction?: (nodeId: string, functionId: string) => void;

    /** Callback to update a function */
    updateFunction?: (nodeId: string, functionId: string, functionData: Partial<FunctionInterface>) => void;

    /** Callback to update service description */
    updateDescription?: (nodeId: string, description: string) => void;

    /** Callback to update data members */
    updateDataMembers?: (nodeId: string, dataMembers: Record<string, string>) => void;

    /** Callback to add an edge/connection */
    addEdge?: (sourceId: string, targetId: string, property?: string) => void;

    /** Callback to remove an edge */
    removeEdge?: (sourceId: string, targetId: string) => void;

    /** All available functions (for reference) */
    allFunctions?: FunctionInterface[];

    /** All available services (for dependencies) */
    allServices?: ServiceInterface[];

    /** Additional data */
    [key: string]: unknown;
}

/**
 * Service Node Interface
 * React Flow node representing a Service
 */
export interface ServiceNodeInterface extends Node {
    type: "service_model";
    data: ServiceNodeDataInterface;
}
