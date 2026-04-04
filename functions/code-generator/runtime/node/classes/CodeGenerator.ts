import { Model } from "../interfaces/Model";

export class CodeGenerator {
    constructor(
         generateIndexFilesCode: (models:Model[],projectName:string) => Record<string, string>,
         generateInterfaceCode: (model: Model) => string,
         generateModelCode: (model: Model) => string,
         generateControllerCode: (model: Model) => string,
         generateRouteCode: (model: Model) => string
    ) {
        this.generateIndexFilesCode = generateIndexFilesCode;
        this.generateInterfaceCode = generateInterfaceCode;
        this.generateModelCode = generateModelCode;
        this.generateControllerCode = generateControllerCode;
        this.generateRouteCode = generateRouteCode;
    }
    generateIndexFilesCode: (
        models: Model[],
        projectName: string
    ) => Record<string, string>;
    generateInterfaceCode: (model: Model) => string;
    generateModelCode: (model: Model) => string;
    generateControllerCode: (model: Model) => string;
    generateRouteCode: (model: Model) => string;
    generateSourceCode(models: Model[],projectName:string): void {
        // This method should be implemented in subclasses
        console.log(models,projectName);
        throw new Error("Method not implemented.");
    }   

}