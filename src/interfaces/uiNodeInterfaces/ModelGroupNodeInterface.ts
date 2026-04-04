import { Node } from "@xyflow/react";
import { BackendModel } from "@/data/backendViewData";
import { XYPosition } from '@xyflow/react';

/**
 * Model Group Interface
 * Represents a group of models merged into a single node
 */
export interface ModelGroupInterface {
  /** Unique ID for the model group */
  id: string;

  /** Name of the group */
  name: string;

  /** Array of model IDs that are part of this group */
  modelIds: string[];

  /** UI state */
  ui?: {
    isExpanded?: boolean;
    position?: XYPosition;
  };
}

/**
 * Model Group Node Data Interface
 * Data structure for Model Group nodes in React Flow
 */
export interface ModelGroupNodeDataInterface {
  /** The model group data */
  modelGroup: ModelGroupInterface;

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

  /** All models in this group (for display) */
  models: BackendModel[];

  /** Callback to toggle expansion */
  setModelGroupExpanded?: (nodeId: string, expanded: boolean) => void;

    /** Callback to ungroup models */
  onUngroup?: () => void;

  /** Additional data */
  [key: string]: unknown;
}

/**
 * Model Group Node Interface
 * React Flow node representing a Model Group
 */
export interface ModelGroupNodeInterface extends Node {
  type: "backendModelGroup";
  data: ModelGroupNodeDataInterface;
}
