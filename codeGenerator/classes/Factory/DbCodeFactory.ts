import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "../../interfaces/CodeDataInterface";

class DbCodeFactory extends CodeFactory {
    generateCode(): CodeDataInterface[] {
        return [
            {
                fileName: "db.ts",
                code: this.generateDBClient()
            }
        ]
    }
    private generateDBClient(): string {
        return `import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

export default db;
    `
    }
}       
export default DbCodeFactory;