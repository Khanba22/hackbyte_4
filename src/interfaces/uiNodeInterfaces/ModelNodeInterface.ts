import { Node } from "@xyflow/react";
import { ModelPropertyInterface } from '../entities/entity_blueprints/ModelPropertyInterface';
import { XYPosition } from '@xyflow/react';

/**
 * Model Node Data Interface
 * Data structure for Model nodes in React Flow (Legacy/Compatibility)
 */
export interface ModelNodeDataInterface {
  [key: string]: unknown;
  id: string;
  label: string;
  name: string;
  properties: ModelPropertyInterface[];
  theme?: string;
  isExpanded?: boolean; // UI-only flag for node expansion state
  allModels?: unknown[];
  updateNodeName: (nodeId: string, name: string) => void;
  addModelProperty: (name: string, type: string, reference: string, createEdge?: boolean) => void;
  addEdge: (sourceId: string, property: string) => void;
  removeEdgesBySourceHandle?: (sourceId: string, sourceHandle: string) => void;
  removeModelProperty: (name: string) => void;
  updateProperty: (nodeId: string, newProperty: ModelPropertyInterface[]) => void;
  removeEdge?: (sourceId: string, targetModelName: string) => void;
  position?: XYPosition;
  data?: unknown;
}

/**
 * Model Node Interface (Legacy/Compatibility)
 * React Flow node representing a Database Model
 * This is kept for backward compatibility with existing code
 * New code should use DatabaseNodeInterface
 */
export interface ModelNodeInterface extends Node {
  type: "database_model";
  data: ModelNodeDataInterface;
}
