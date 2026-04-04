import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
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
        const text = fs.readFileSync("./templates/middleWareTemplate/fileUploadMiddleware.txt","utf-8");
        return text;
    }
    private generateAuthMiddleware = ()=>{
        const text = fs.readFileSync("./templates/middleWareTemplate/authMiddleWare.txt","utf-8");
        return text;
    }
    private generateValidationMiddleware = ()=>{
      const text = fs.readFileSync("./templates/middleWareTemplate/validationMiddleware.txt","utf-8");
      return text;
    }
    private generateErrorMiddleWare = ()=>{
        const text = fs.readFileSync("./templates/middleWareTemplate/errorMiddleWare.txt","utf-8");
        return text;
    }
}

export default MiddleWareFactory