import { ModelInterface } from "../entity_blueprints/ModelInterface";
import { MetaDataInterface } from "../entity_blueprints/MetaDataInterface";
import { TaskInterface } from "@/interfaces/entities/schema_blueprints/TaskInterface";

export interface ProjectDataInterface {
  models: ModelInterface[];
  metadata: MetaDataInterface;
  tasks: TaskInterface[];
  code: string; // URL to the zip file
  srs: string; // URL to the SRS document
}
