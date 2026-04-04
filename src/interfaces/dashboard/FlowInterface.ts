import {
  Edge,
  Connection,
  OnNodesChange,
  OnEdgesChange,
} from '@xyflow/react';
import { ModelNodeInterface } from '@/interfaces/uiNodeInterfaces/ModelNodeInterface';
import { MetaDataInterface, TaskInterface } from '@/interfaces';
import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { ProjectState } from '../contextInterfaces/ProjectState';

export interface FlowInterface {
  modelNodes: ModelNodeInterface[];
  metaData:MetaDataInterface;
  updateMetaData:(metaData:MetaDataInterface)=>void;
  edges: Edge[];
  onNodesChange: OnNodesChange<ModelNodeInterface>;
  onEdgesChange: OnEdgesChange;
  addNode: () => ModelNodeInterface;
  loadProjectState: (projectState:ProjectState) => void;
  removeNode: (id: string) => string;
  clearWorkspaceState: () => void;
  addEdge: (from: string, to: string, property?: string) => void;
  removeEdge: (id: string) => string;
  onConnect?: (params: Connection) => void;
  addAuthentication:()=>void,
  addRoleModel:()=>void,
  generateSchemaFromTemplate:(s ?: string)=>void;

  // SRS and TaskInterface Extraction
  extractedTasks: TaskInterface[];
  extractedModels: ModelInterface[];
  selectedTasks: Set<string>;
  isExtracting: boolean;
  isGenerating: boolean;
  extractionError: string | null;

  // Functions
  extractTasksFromSRS: (srs: string) => Promise<void>;
  selectTask: (taskId: string, selected: boolean) => void;
  selectAllTasks: (selected: boolean) => void;
  generateCodeFromTasks: (projectId?: string) => Promise<void>;
  clearExtractedData: () => void;
  addCustomTask: (task: TaskInterface) => void;
  removeTask: (taskId: string) => void;
  deleteModel: (modelId: string) => void;
  alignNodes: () => void;
  saveProject: () => Promise<void>;
  isChanged: boolean;
}
