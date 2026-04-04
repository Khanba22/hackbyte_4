import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { CodeDataInterface } from "./CodeDataInterface";
export interface CodeFactoryInterface{
    models:ModelInterface[],
    metaData:MetaDataInterface,
    generateCode:()=>CodeDataInterface[];
}