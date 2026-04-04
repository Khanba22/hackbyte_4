import { ModelInterface } from '../entity_blueprints/ModelInterface';
import { MetaDataInterface } from '../entity_blueprints/MetaDataInterface';
import { TaskInterface } from './TaskInterface';
import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import mongoose from 'mongoose';

/**
 * Project Interface - Represents a project with its models, metadata, and tasks
 */
export interface ProjectInterface {
  name: string;
  description?: string;
  ownerId: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  models: ModelInterface[];
  metadata: MetaDataInterface;
  tasks: TaskInterface[];
  code: string; // URL to the generated code zip file
  srs: string; // URL to the SRS document
  backendState?: SystemState; // Backend entities state (models, services, middlewares, endpoints, functions)
  uiState?: SystemState; // UI entities state (models, services, middlewares, endpoints, functions)
  codefilesId?: mongoose.Types.ObjectId[]; // Array of CodeData document IDs
  createdAt?: Date;
  updatedAt?: Date;
}

