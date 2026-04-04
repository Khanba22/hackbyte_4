import { Node } from "@xyflow/react";
import { EndPointInterface } from '../entities/entity_blueprints/EndPointInterface';
import { XYPosition } from '@xyflow/react';

/**
 * Route Group Interface
 * Represents a group of endpoints that share the same path
 */
export interface RouteGroupInterface {
  /** Unique ID for the route group */
  id: string;

  /** The common path for all endpoints in this group (e.g., "/api/users") */
  path: string;

  /** Array of endpoint IDs that are part of this group */
  endpointIds: string[];

  /** Depth level at which routes were merged (1 = /api, 2 = /api/auth, etc.) */
  mergeDepth: number;

  /** Whether the route group is expanded */
  isExpanded?: boolean;

  /** UI state */
  ui?: {
    isExpanded?: boolean;
    position?: XYPosition;
  };
}

/**
 * Route Group Node Data Interface
 * Data structure for Route Group nodes in React Flow
 */
export interface RouteGroupNodeDataInterface {
  /** The route group data */
  routeGroup: RouteGroupInterface;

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

  /** All endpoints in this group (for display) */
  endpoints: EndPointInterface[];

  /** Callback to unmerge/expand the route group back into individual endpoints */
  onUnmerge?: (routeGroupId: string) => void;

  /** Callback to edit an endpoint in this route group */
  onEdit?: (endpointId: string) => void;

  /** Callback to toggle expansion */
  setModelNodeExpanded?: (nodeId: string, expanded: boolean) => void;

  /** Additional data */
  [key: string]: unknown;
}

/**
 * Route Group Node Interface
 * React Flow node representing a Route Group
 */
export interface RouteGroupNodeInterface extends Node {
  type: "backendRouteGroup";
  data: RouteGroupNodeDataInterface;
}

