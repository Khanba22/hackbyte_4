import { writeAndZipFile } from "../../../../../../utility/writeFiles";
import { CodeGenerator } from "../../../classes/CodeGenerator";
import { Model } from "../../../interfaces/Model";
import { generateCrudControllers } from "../functions/generateCrudControllers";
import { generateCrudRoutes } from "../functions/generateCrudRoutes";
import { generateInterfaceCode } from "../functions/generateInterfaceCode";
import { generateModelCode } from "../functions/generateModelCode";

export class MongoDBCodeGenerator extends CodeGenerator{
    constructor(
        
    ){
        super({
            generateInterfaceCode,
            generateModelCode,
            generateControllerCode: generateCrudControllers,
            generateRouteCode: generateCrudRoutes,
        });
    }
    generateSourceCode(models:Model[]): void {
        models.forEach(async(model) => {
            await writeAndZipFile(model.name, "./src/interfaces", "ts", this.generateInterfaceCode(model));
            await writeAndZipFile(model.name, "./src/models", "ts", this.generateModelCode(model));
            await writeAndZipFile(model.name, "./src/controllers", "ts", this.generateControllerCode(model));
            await writeAndZipFile(model.name, "./src/routes", "ts", this.generateRouteCode(model));
           
        });
    }
}
