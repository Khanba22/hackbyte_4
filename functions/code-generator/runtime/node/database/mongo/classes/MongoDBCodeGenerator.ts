import * as path from "path";
import * as fs from "fs";
import JSZip from "jszip"; // Assumes esModuleInterop is enabled
import { Model } from "@/interfaces/Model";
import { generateCrudControllers } from "../functions/generateCrudControllers";
import { generateCrudRoutes } from "../functions/generateCrudRoutes";
import { generateInterfaceCode } from "../functions/generateInterfaceCode";
import { generateIndexFilesCode } from "../functions/generateIndexFiles";
import { CodeGenerator } from "../../../classes/CodeGenerator";
import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import generateServices from "../functions/generateServices";
import { prismaStringReturn } from "../../prisma/prisma";
import { sanitizeName } from "../../../utils/sanitizeName";
import { generateMiddleware } from "../functions/generateMiddleWare";

export class MongoDBCodeGenerator extends CodeGenerator {
  constructor() {
    super(
      generateIndexFilesCode,
      generateInterfaceCode,
      generateCrudControllers,
      generateCrudRoutes,
      generateServices,
      generateMiddleware,
    );
  }

  libDb = `import { PrismaClient } from "@prisma/client"
 
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }
 
export const db = globalForPrisma.prisma || new PrismaClient()
 
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db`

  generateSourceCode(models: Model[], projectName: string,metaData?:MetaDataInterface): Promise<Buffer> {
  return new Promise<Buffer>(async (resolve, reject) => {
    try {
      const zip = new JSZip();
      console.log(metaData,"Generating source code for MongoDB models");
      const indexFiles = generateIndexFilesCode(models, projectName,metaData);

      const servicesCodes = generateServices(metaData as MetaDataInterface);


      for (const [filename, content] of Object.entries(servicesCodes)) {
        zip.folder("src/services")?.file(filename, content);
      }

      // Create index files
      for (const [filename, content] of Object.entries(indexFiles)) {
        zip.file(filename, content);
      }
      // Create code files under src/
      for (const model of models) {
        const sanitizedModelName = sanitizeName(model.name);
        zip
          .folder("src/interfaces")
          ?.file(`${sanitizedModelName}.ts`, this.generateInterfaceCode(model,metaData));
        // zip
        //   .folder("src/models")
        //   ?.file(`${sanitizedModelName}.ts`, this.generateModelCode(model,metaData));
        zip
          .folder("src/controllers")
          ?.file(`${sanitizedModelName}.ts`, this.generateControllerCode(model,metaData));
        zip
          .folder("src/routes")
          ?.file(`${sanitizedModelName}.ts`, this.generateRouteCode(model,metaData));
      }

      // Create Prisma folder and schema file
      const prismaSchema = prismaStringReturn(models);
      zip
        .folder("prisma")
        ?.file("schema.prisma", prismaSchema);

        zip.folder("lib")
        ?.file("db.ts", this.libDb);

      // Generate zip buffer
      const zipContent = await zip.generateAsync({ type: "nodebuffer" });
      await this.writeFilesToDiskForTesting(models,metaData)

      // // Optional: Save a local copy if needed
      // if (process.env.SAVE_LOCAL_COPY === 'true') {
      //   // Ensure output directory exists
      //   await fs.promises.mkdir("./output", { recursive: true });
      //   // Save zip
      //   const outputPath = path.resolve("./output", `${projectName}.zip`);
      //   fs.writeFileSync(outputPath, zipContent);
      //   console.log(`✔️ ${projectName}.zip generated successfully.`);
      // }
      
      resolve(zipContent);
    } catch (error) {
      console.error("❌ Failed to generate source code:", error);
      reject(error);
    }
  });
}

  async writeFilesToDiskForTesting(models: Model[],metaData?:MetaDataInterface) {
    const write = async (subDir: string, filename: string, content: string,
      index: boolean = false
    ) => {
      console.log(`Writing ${filename} to ./output/${subDir}`);
       const dirPath = path.join(`./output${(!index?"/src":"")}`, subDir);
      await fs.promises.mkdir(dirPath, { recursive: true });
      const filePath = path.join(dirPath, filename);
      await fs.promises.writeFile(filePath, content);
    };

    // Create index files
    const indexFiles = generateIndexFilesCode(models, "output",metaData);

    const servicesCodes = generateServices(metaData as MetaDataInterface);
    for (const [filename, content] of Object.entries(servicesCodes)) {
      await write("src/services", filename, content,true);
    }

    const middlewareCodes = generateMiddleware(metaData as MetaDataInterface);
    for (const [filename, content] of Object.entries(middlewareCodes)) {
      await write("src/middlewares", filename, content,true);
    }

    for (const [filename, content] of Object.entries(indexFiles)) {
      await write("/", filename, content,true);
    }

    const prismaCode = prismaStringReturn(models);

    await write("/prisma", 'schema.prisma', prismaCode, true);
    await write("/lib", 'db.ts', this.libDb, true);



    // Create code files under src/
    for (const model of models) {
      const sanitizedModelName = sanitizeName(model.name);
      await write(
        "interfaces",
        `${sanitizedModelName}.ts`,
        this.generateInterfaceCode(model)
      );
      // await write("models", `${sanitizedModelName}.ts`, this.generateModelCode(model));
      await write(
        "controllers",
        `${sanitizedModelName}.ts`,
        this.generateControllerCode(model)
      );
      await write("routes", `${sanitizedModelName}.ts`, this.generateRouteCode(model));
      
    }

    console.log("✔️ Files also written to ./output/src for testing.");
  }
}

