import { Node } from "@xyflow/react";
import { FunctionInterface, FunctionAttachmentType } from '../entities/entity_blueprints/FunctionInterface';
import { XYPosition } from '@xyflow/react';

/**
 * Function Node Data Interface
 * Data structure for Function nodes in React Flow
 */
export interface FunctionNodeDataInterface {
  /** The function data */
  function: FunctionInterface;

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

  /** Callback to update the function name */
  updateFunctionName?: (nodeId: string, name: string) => void;

  /** Callback to update the description */
  updateDescription?: (nodeId: string, description: string) => void;

  /** Callback to update input parameters */
  updateInputParameters?: (nodeId: string, parameters: FunctionInterface["inputParameters"]) => void;

  /** Callback to update output */
  updateOutput?: (nodeId: string, output: FunctionInterface["output"]) => void;

  /** Callback to update implementation steps */
  updateImplementationSteps?: (nodeId: string, steps: string[]) => void;

  /** Callback to update implementation code */
  updateImplementation?: (nodeId: string, code: string) => void;

  /** Callback to update attachment types */
  updateAttachmentTypes?: (nodeId: string, types: FunctionAttachmentType[]) => void;

  /** Callback to update SDKs used */
  updateSdkUsed?: (nodeId: string, sdks: string[]) => void;

  /** Callback to update services needed */
  updateServicesNeeded?: (nodeId: string, services: string[]) => void;

  /** Callback to update external functions needed */
  updateExternalFunctionsNeeded?: (nodeId: string, functions: string[]) => void;

  /** Callback to toggle async */
  toggleAsync?: (nodeId: string, isAsync: boolean) => void;

  /** Callback to update return type */
  updateReturnType?: (nodeId: string, returnType: string) => void;

  /** Callback to add an edge/connection */
  addEdge?: (sourceId: string, targetId: string, property?: string) => void;

  /** Callback to remove an edge */
  removeEdge?: (nodeId: string, targetId: string) => void;

  /** Additional data */
  [key: string]: unknown;
}

/**
 * Function Node Interface
 * React Flow node representing a Function
 */
export interface FunctionNodeInterface extends Node {
  type: "function_model";
  data: FunctionNodeDataInterface;
}
