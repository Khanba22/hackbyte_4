import * as path from "path";
import * as fs from "fs";
import JSZip from "jszip"; // Assumes esModuleInterop is enabled
import { Model } from "../../../interfaces/Model";
import { generateCrudControllers } from "../functions/generateCrudControllers";
import { generateCrudRoutes } from "../functions/generateCrudRoutes";
import { generateInterfaceCode } from "../functions/generateInterfaceCode";
import { generateModelCode } from "../functions/generateModelCode";
import { generateIndexFilesCode } from "../functions/generateIndexFiles";
import { CodeGenerator } from "../../../classes/CodeGenerator";

export class MongoDBCodeGenerator extends CodeGenerator {
  constructor() {
    super(
      generateIndexFilesCode,
      generateInterfaceCode,
      generateModelCode,
       generateCrudControllers,
      generateCrudRoutes,
    );
  }

  generateSourceCode(models: Model[], projectName: string): Promise<Buffer> {
  return new Promise<Buffer>(async (resolve, reject) => {
    try {
      const zip = new JSZip();

      const indexFiles = generateIndexFilesCode(models, projectName);
      // Create index files
      for (const [filename, content] of Object.entries(indexFiles)) {
        zip.file(filename, content);
      }

      // Create code files under src/
      for (const model of models) {
        zip
          .folder("src/interfaces")
          ?.file(`${model.name}.ts`, this.generateInterfaceCode(model));
        zip
          .folder("src/models")
          ?.file(`${model.name}.ts`, this.generateModelCode(model));
        zip
          .folder("src/controllers")
          ?.file(`${model.name}.ts`, this.generateControllerCode(model));
        zip
          .folder("src/routes")
          ?.file(`${model.name}.ts`, this.generateRouteCode(model));
      }

      // Generate zip buffer
      const zipContent = await zip.generateAsync({ type: "nodebuffer" });
      await this.writeFilesToDiskForTesting(models)

      // Optional: Save a local copy if needed
      if (process.env.SAVE_LOCAL_COPY === 'true') {
        // Ensure output directory exists
        await fs.promises.mkdir("./output", { recursive: true });
        // Save zip
        const outputPath = path.resolve("./output", `${projectName}.zip`);
        fs.writeFileSync(outputPath, zipContent);
        console.log(`✔️ ${projectName}.zip generated successfully.`);
      }
      
      resolve(zipContent);
    } catch (error) {
      console.error("❌ Failed to generate source code:", error);
      reject(error);
    }
  });
}

  async writeFilesToDiskForTesting(models: Model[]) {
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
    const indexFiles = generateIndexFilesCode(models, "output");
    for (const [filename, content] of Object.entries(indexFiles)) {
      await write("/", filename, content,true);
    }

    // Create code files under src/
    for (const model of models) {
      await write(
        "interfaces",
        `${model.name}.ts`,
        this.generateInterfaceCode(model)
      );
      await write("models", `${model.name}.ts`, this.generateModelCode(model));
      await write(
        "controllers",
        `${model.name}.ts`,
        this.generateControllerCode(model)
      );
      await write("routes", `${model.name}.ts`, this.generateRouteCode(model));
    }

    console.log("✔️ Files also written to ./output/src for testing.");
  }
}
