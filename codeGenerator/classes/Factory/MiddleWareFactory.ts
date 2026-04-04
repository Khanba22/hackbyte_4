import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import { authMiddlewareTemplate } from "../../templates/middleWareTemplate/authMiddleWare";
import { errorMiddleWareTemplate } from "../../templates/middleWareTemplate/errorMiddleWare";
import { fileUploadMiddlewareTemplate } from "../../templates/middleWareTemplate/fileUploadMiddleware";
import { validationMiddlewareTemplate } from "../../templates/middleWareTemplate/validationMiddleware";
import CodeFactory from "./CodeFactory";
import fs from "fs";

class MiddleWareFactory extends CodeFactory {
    generateCode(): CodeDataInterface[] {
        const codeDataArr: CodeDataInterface[] = [];

        if(this.metaData?.authentication){
            codeDataArr.push({
                fileName: "authMiddleware.ts",
                code: this.generateAuthMiddleware()
            });
        }
        
        if (this.metaData?.fileStorage) {
            codeDataArr.push({
                fileName: "fileUploadMiddleware.ts",
                code: this.generateFileUploadMiddleware()
            });
        }
        codeDataArr.push({
            fileName: "validationMiddleware.ts",
            code: this.generateValidationMiddleware()
        });
        codeDataArr.push({
            fileName: "errorMiddleWare.ts",
            code: this.generateErrorMiddleWare()
        });
        return codeDataArr;
    }
    private generateFileUploadMiddleware(): string {
        return fileUploadMiddlewareTemplate
    }
    private generateAuthMiddleware = ()=>{
        return authMiddlewareTemplate
    }
    private generateValidationMiddleware = ()=>{
      return validationMiddlewareTemplate
    }
    private generateErrorMiddleWare = ()=>{
        return errorMiddleWareTemplate
    }
}

export default MiddleWareFactory