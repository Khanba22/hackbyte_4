import { Property } from './Property';
import { XYPosition } from '@xyflow/react';

export interface NodeData {

  [key: string]: unknown;
  id: string;
  label: string;
  name: string;
  properties: Property[];
  theme?:string;
  allModels?: unknown[];
  updateNodeName?: (nodeId: string, name: string) => void;
  addProperty?: (name:string,type:string,reference:string) => void;
  addEdge?: (sourceId: string, property: string) => void;
  removeProperty?: (name: string) => void;
  updateProperty?: (nodeId:string,newProperty:Property[]) => void;
  removeEdge?: (sourceId: string, targetModelName: string) => void;
  position?: XYPosition;
  data?: unknown;
}