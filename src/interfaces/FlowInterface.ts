import {
  Edge,
  Connection,
  OnNodesChange,
  OnEdgesChange,
} from '@xyflow/react';
import { ModelNode } from '@/interfaces/NodeInterfaces/ModelNode'; // Adjust path to where you defined it
import { MetaDataInterface } from './MetaDataInterface';

export interface FlowInterface {
  nodes: ModelNode[];
  metaData:MetaDataInterface;
  updateMetaData:(metaData:MetaDataInterface)=>void;
  edges: Edge[];
  onNodesChange: OnNodesChange<ModelNode>;
  onEdgesChange: OnEdgesChange;
  addNode: () => void;
  removeNode: (id: string) => string;
  addEdge: (from: string, to: string, property?: string) => void;
  removeEdge: (id: string) => string;
  onConnect?: (params: Connection) => void;
  addAuthentication:()=>void,
  generateSchemaFromTemplate:()=>void
}
