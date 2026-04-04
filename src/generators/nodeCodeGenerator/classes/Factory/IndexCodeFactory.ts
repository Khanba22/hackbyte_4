import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { MetaDataInterface, StorageType } from "@/interfaces";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { replaceText } from "../../../coreGenerator/utils/textReplacer";
import { indexTemplate, loggerTemplate } from "../../templates/indexTemplates/indexTemplate";
import { generatePackageTemplate } from "../../templates/indexTemplates/packageTemplate";
import { getTemplate } from "@/generators/nodeCodeGenerator/templates/indexTemplates/envTemplate";
import { tsConfigTemplate } from "../../templates/indexTemplates/tsConfigTemplate";
import { dockerfileTemplate } from "../../templates/indexTemplates/dockerfileTemplate";
import { logM } from '@/managers/LogManager';
import { nodeReadmeTemplate } from "../../templates/indexTemplates/readmeTemplate";
import { prismaErrorHandlerTemplate } from "../../templates/utilsTemplates/prismaErrorHandlerTemplate";

class IndexCodeFactory extends CodeFactory {
  private externalDependencies: Record<string, string> = {};

  /**
   * Set external dependencies (e.g., from AI-generated code)
   * @param deps - External dependencies to merge
   */
  public setExternalDependencies(deps: Record<string, string>): void {
    this.externalDependencies = deps;
    logM.log(`📦 [IndexCodeFactory] Received ${Object.keys(deps).length} external dependencies:`);
    Object.entries(deps).forEach(([pkg, version]) => {
      logM.log(`   - ${pkg}: ${version}`);
    });
  }

  generateCode(): CodeDataInterface[] {
    logM.log(`\n🔧 [IndexCodeFactory] Generating root files...`);
    const files = [
      {
        fileName: "package.json",
        code: this.generatePackageJson(),
        filePath: "" // Root directory - use empty string instead of "/"
      },
      {
        fileName: "README.md",
        code: this.generateReadme(),
        filePath: "" // Root directory - use empty string instead of "/"
      },
      {
        fileName: "index.ts",
        code: this.generateIndexFileWithAuth(this.models, this.metaData),
        filePath: "" // Root directory - use empty string instead of "/"
      },
      {
        fileName: "services.routes.ts",
        code: this.generateServicesRoutesBase(),
        filePath: "src/routes"
      },
      {
        fileName: "index.ts",
        code: this.generateInterfacesIndex(),
        filePath: "src/interfaces"
      },
      {
        fileName: "logger.ts",
        code: loggerTemplate,
        filePath: "src/utils"
      },
      {
        fileName: "prismaErrorHandler.ts",
        code: prismaErrorHandlerTemplate,
        filePath: "src/utils"
      },
      {
        fileName: ".env",
        code: getTemplate(this.metaData),
        filePath: "" // Root directory - use empty string instead of "/"
      },
      {
        fileName: "tsconfig.json",
        code: this.generateTsConfigFile(),
        filePath: "" // Root directory - use empty string instead of "/"
      },
      {
        fileName: "Dockerfile",
        code: this.generateDockerfile(),
        filePath: "" // Root directory - use empty string instead of "/"
      },
      {
        fileName: ".dockerignore",
        code: this.generateDockerignore(),
        filePath: "" // Root directory - use empty string instead of "/"
      },
    ];
    
    // Debug: Log generated files (separate root files from subfolder files)
    logM.log(`   ✅ Generated ${files.length} files from IndexCodeFactory:`);
    const rootFiles = files.filter(f => f.filePath === '');
    const subfolderFiles = files.filter(f => f.filePath !== '');
    if (rootFiles.length > 0) {
      logM.log(`   📂 Root files (${rootFiles.length}):`);
      rootFiles.forEach((file) => {
        logM.log(`      - ${file.fileName} (filePath: "${file.filePath}")`);
      });
    }
    if (subfolderFiles.length > 0) {
      logM.log(`   📁 Subfolder files (${subfolderFiles.length}):`);
      subfolderFiles.forEach((file) => {
        logM.log(`      - ${file.filePath}/${file.fileName}`);
      });
    }
    
    return files;
  }

  private generatePackageJson(): string {
    // Generate package.json template based on metadata (auth dependencies only when enabled)
    const basePackage = JSON.parse(generatePackageTemplate(this.metaData));

    // Replace basic placeholders
    basePackage.name = "no-code-node";
    basePackage.description = "A no-code node project";

    // Add conditional dependencies based on metadata (file storage providers)
    const conditionalDependencies = this.getConditionalDependencies();

    const authEnabled = Boolean(this.metaData?.authentication);
    logM.log(`\n📦 [IndexCodeFactory] Generating package.json:`);
    logM.log(`   - Authentication enabled: ${authEnabled}`);
    logM.log(`   - Base dependencies: ${Object.keys(basePackage.dependencies || {}).length}`);
    logM.log(`   - Conditional dependencies: ${Object.keys(conditionalDependencies).length}`);
    logM.log(`   - External (AI) dependencies: ${Object.keys(this.externalDependencies).length}`);

    // Merge conditional dependencies with existing and external dependencies
    basePackage.dependencies = {
      ...basePackage.dependencies,
      ...conditionalDependencies,
      ...this.externalDependencies
    };

    // Remove the placeholder dependencies key if it exists
    delete basePackage.dependencies.dependencies;

    const totalDeps = Object.keys(basePackage.dependencies).length;
    logM.log(`   - Total dependencies in package.json: ${totalDeps}`);

    if (Object.keys(this.externalDependencies).length > 0) {
      logM.log(`   ✅ AI dependencies successfully merged into package.json`);
    }

    // Return the formatted JSON string
    return JSON.stringify(basePackage, null, 2);
  }

  private getConditionalDependencies(): Record<string, string> {
    const dependencies: Record<string, string> = {};
    const metaData = this.metaData;

    // File storage dependencies
    if (metaData?.fileStorage) {
      switch (metaData.storageType) {
        case StorageType.AWS_S3:
          dependencies["@aws-sdk/client-s3"] = "^3.0.0";
          break;
        case StorageType.GOOGLE_CLOUD:
          dependencies["@google-cloud/storage"] = "^7.0.0";
          break;
        case StorageType.AZURE_FILE_STORAGE:
          dependencies["@azure/storage-blob"] = "^12.0.0";
          break;
      }
    }

    // Add other conditional dependencies here as needed
    // Example: Database dependencies, authentication providers, etc.

    return dependencies;
  }

  private generateIndexFileWithAuth = (
    Models: ModelInterface[],
    metaData?: MetaDataInterface
  ): string => {
    const authEnabled = Boolean(metaData?.authentication);

    const routeImports = [
      ...Models.map((model) => `import ${model.name}Routes from "@/src/routes/${model.name}.routes";`),
      `import servicesRoutes from "@/src/routes/services.routes";`,
      // Only import authMiddleware if authentication is enabled
      ...(authEnabled ? [`import { authMiddleware } from "@/src/middlewares/authMiddleware";`] : [])
    ].join("\n");

    // Only use authMiddleware in routes if authentication is enabled
    const routeUsage = [
      ...Models.map((model) =>
        authEnabled
          ? `app.use("/${model.name}", authMiddleware, ${model.name}Routes);`
          : `app.use("/${model.name}", ${model.name}Routes);`
      ),
      `app.use("/services", servicesRoutes);`
    ].join("\n");

    const replacedText = replaceText(indexTemplate(Models, metaData as MetaDataInterface), "{{routeImports}}", routeImports);
    const replacedText2 = replaceText(replacedText, "{{routeUsage}}", routeUsage);
    return replacedText2;
  };

  private generateServicesRoutesBase(): string {
    return `import { Router } from 'express';

const router = Router();

// Business services endpoints will be injected here by the post-processor
// Do not remove the following marker line.
// __AI_SERVICES_ROUTES_INJECTION__

export default router;
`;
  }

  private generateInterfacesIndex(): string {
    return `export * from './interfaces';
`;
  }


  private generateTsConfigFile = (): string => {
    const str = JSON.parse(tsConfigTemplate);
    return JSON.stringify(str, null, 2);
  };

  private generateDockerfile = (): string => {
    return dockerfileTemplate(this.metaData);
  };

  private generateReadme = (): string => {
    return nodeReadmeTemplate();
  };

  private generateDockerignore = (): string => {
    return `# Dependencies
node_modules
npm-debug.log
yarn-error.log

# Build outputs
dist
build
*.tsbuildinfo

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode
.idea
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
logs
*.log

# Testing
coverage
.nyc_output

# Temporary files
tmp
temp

# Prisma
*.db
*.db-journal

# Docker
Dockerfile*
docker-compose*.yml
.dockerignore

# Git
.git
.gitignore
README.md
`;
  };
}

export default IndexCodeFactory;
