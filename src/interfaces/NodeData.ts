import { Property } from './Property';
import { XYPosition } from '@xyflow/react';

export interface NodeData {

  [key: string]: unknown;
  id: string;
  label: string;
  name: string;
  properties: Property[];
  allModels?: unknown[];
  updateNodeName?: (nodeId: string, name: string) => void;
  addProperty?: (name:string,type:string) => void;
  addEdge?: (sourceId: string, targetModelName: string) => void;
  removeProperty?: (name: string) => void;
  updateProperty?: (name: string, type: string) => void;
  removeEdge?: (sourceId: string, targetModelName: string) => void;
  position?: XYPosition;
  data?: unknown;
}