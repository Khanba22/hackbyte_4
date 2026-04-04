import { MetaDataInterface } from "../entities/entity_blueprints/MetaDataInterface";
import { TaskInterface } from "../entities/schema_blueprints/TaskInterface";
import { ModelInterface } from "../entities/entity_blueprints/ModelInterface";
import { CodeDataInterface } from "../codeGeneratorInterfaces/CodeDataInterface";

export interface JobInterface{
    projectId: string;
    userId: string;
    jobId:string;

    // Job Metadata
    status:string;
    createdAt:Date;
    updatedAt:Date;

    // Job Data
    data:any;

    // Job Errors
    errors:string[];

    // Job Logs
    logs:string[];
    
    // Tasks
    tasks:TaskInterface[];
    models:ModelInterface[];
    metadata:MetaDataInterface;

    // generated Code
    codeFiles:CodeDataInterface[];

    

}