import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "../../interfaces/CodeDataInterface";
import { MetaDataInterface } from "../../interfaces/MetaDataInterface";
import { Model } from "../../interfaces/Model";
import { replaceText } from "../../utils/textReplacer";
import fs from "fs";

class IndexCodeFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    return [
      {
        fileName: "package.json",
        code: this.generatePackageJson(),
      },
      {
        fileName: "index.ts",
        code: this.generateIndexFileWithAuth(this.models, this.metaData),
      },
      {
        fileName: ".env",
        code: this.generateEnvFile(),
      },
      {
        fileName: "tsconfig.json",
        code: this.generateTsConfigFile(),
      },
    ];
  }

  private generatePackageJson(): string {
    const text = fs.readFileSync("./templates/indexTemplates/packageTemplate.json","utf-8");
    const replacedText = replaceText(text,"{{name}}","no-code-node");
    const replacedText2 = replaceText(replacedText,"{{description}}","A no-code node project");
    const metaData = this.metaData;
    const dependencies: Record<string, string> = {};
    // File storage
    if (metaData.fileStorage) {
      if (metaData.storageType === "AWS S3") {
        dependencies["@aws-sdk/client-s3"] = "^3.0.0";
      }
      if (metaData.storageType === "Google Cloud") {
        dependencies["@google-cloud/storage"] = "^7.0.0";
      }
      if (metaData.storageType === "Azure File Storage") {
        dependencies["@azure/storage-blob"] = "^12.0.0";
      }
    }

    const dependencyString = `${Object.entries(dependencies).map(([key, value]) => `"${key}": "${value}"`).join(", ")}`;

    const packageJson = replaceText(replacedText2,`"dependencies": "{{dependencies}}"`,dependencyString);
    return packageJson;
  }

  private generateIndexFileWithAuth = (
    Models: Model[],
    metaData?: MetaDataInterface
  ): string => {
    const text = fs.readFileSync("./templates/indexTemplates/indexTemplate.txt","utf-8");
    const routeImports = Models.map((model) => `import ${model.name}Routes from "./src/routes/${model.name}.routes";`).join("\n");
    const routeUsage = Models.map((model) => `app.use("/${model.name}", authMiddleware, ${model.name}Routes);`).join("\n");
    const replacedText = replaceText(text,"{{routeImports}}",routeImports);
    const replacedText2 = replaceText(replacedText,"{{routeUsage}}",routeUsage);
    return replacedText2;
  };

  private generateEnvFile = (metaData?: MetaDataInterface): string => {
    let storageENVS = "";
    if (metaData?.fileStorage) {
      if (metaData.storageType === "AWS S3") {
        storageENVS = `
      AWS_ACCESS_KEY_ID=your_aws_access_key_id
      AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
      AWS_REGION=your_aws_region
      AWS_S3_BUCKET_NAME=your_s3_bucket_name
            `;
      } else if (metaData.storageType === "Google Cloud") {
        storageENVS = `
      GOOGLE_CLOUD_PROJECT_ID=your_google_cloud_project_id
      GOOGLE_CLOUD_KEY_FILE=path_to_your_google_cloud_key_file.json
      GOOGLE_CLOUD_BUCKET_NAME=your_google_cloud_bucket_name
            `;
      } else if (metaData.storageType === "Azure File Storage") {
        storageENVS = `
      AZURE_STORAGE_ACCOUNT_NAME=your_azure_storage_account_name
      AZURE_STORAGE_ACCOUNT_KEY=your_azure_storage_account_key  
      AZURE_STORAGE_CONTAINER_NAME=your_azure_storage_container_name
            `;
      }
      storageENVS = `
      ${storageENVS}
      FILE_STORAGE_ENABLED=true
      FILE_STORAGE_TYPE=${metaData.storageType}
          `;
    }

    const text = fs.readFileSync("./templates/indexTemplates/exampleEnv.txt","utf-8");
    return replaceText(text,"{{storageENVS}}",storageENVS);
  };

  private generateTsConfigFile = (): string => {
    const text = fs.readFileSync("./templates/indexTemplates/tsConfigTemplate.json","utf-8");
    return text;
  };
}

export default IndexCodeFactory;
