import {
  Edge,
  Connection,
  OnNodesChange,
  OnEdgesChange,
} from '@xyflow/react';
import { CustomNode } from '@/interfaces/CustomNode'; // Adjust path to where you defined it

export interface FlowInterface {
  nodes: CustomNode[];
  edges: Edge[];
  onNodesChange: OnNodesChange<CustomNode>;
  onEdgesChange: OnEdgesChange;
  addNode: () => void;
  removeNode: (id: string) => string;
  addEdge: (from: string, to: string, property?: string) => void;
  removeEdge: (id: string) => string;
  onConnect?: (params: Connection) => void;
}
