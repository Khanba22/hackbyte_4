import { TaskInterface } from "@/interfaces/entities/schema_blueprints/TaskInterface";
import {ModelInterface} from "@/interfaces/entities/entity_blueprints/ModelInterface";
export interface ProjectState {
    models: ModelInterface[];
    metadata?: any;
    tasks?: TaskInterface[];
  }
