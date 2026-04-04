import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import { Model } from "@/interfaces/Property";

export class CodeGenerator {
    constructor(
         generateIndexFilesCode: (models:Model[],projectName:string,metaData?:MetaDataInterface) => Record<string, string>,
         generateInterfaceCode: (model: Model,metaData?:MetaDataInterface) => string,
         generateControllerCode: (model: Model,metaData?:MetaDataInterface) => string,
         generateRouteCode: (model: Model,metaData?:MetaDataInterface) => string,
         generateServices: (metaData:MetaDataInterface) => Record<string, string>,
         generateMiddleware:(metaData: MetaDataInterface) => Record<string, string>
    ) {
        this.generateIndexFilesCode = generateIndexFilesCode;
        this.generateInterfaceCode = generateInterfaceCode;
        this.generateControllerCode = generateControllerCode;
        this.generateRouteCode = generateRouteCode;
        this.generateServices = generateServices;
        this.generateMiddleware = generateMiddleware;
    }
    generateIndexFilesCode: (
        models: Model[],
        projectName: string
    ) => Record<string, string>;
    generateInterfaceCode: (model: Model,metaData?:MetaDataInterface) => string;
    // generateModelCode: (model: Model,metaData?:MetaDataInterface) => string;
    generateControllerCode: (model: Model,metaData?:MetaDataInterface) => string;
    generateRouteCode: (model: Model,metaData?:MetaDataInterface) => string;
    generateSourceCode(models: Model[],projectName:string,metaData?:MetaDataInterface): void {
        // This method should be implemented in subclasses
        console.log(models,projectName,metaData);
        throw new Error("Method not implemented.");
    }
    generateServices: (metaData:MetaDataInterface) => Record<string, string>;
    generateMiddleware: (metaData: MetaDataInterface) => Record<string, string> = () => {   
        // This method should be implemented in subclasses
        throw new Error("Method not implemented.");
    }

}