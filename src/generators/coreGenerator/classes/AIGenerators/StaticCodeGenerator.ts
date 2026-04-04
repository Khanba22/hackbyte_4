import {
  RouteRegisterInfo,
  SwaggerDocFragment,
} from "@/interfaces/codeGeneratorInterfaces/AIPipelineInterface";
import {
  IntegratedGeneratorConfig,
} from "@/interfaces/codeGeneratorInterfaces/CodeGeneratorInterfaces";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { FactoryProviderInterface } from "../../interfaces/FactoryProviderInterface";
import { logM } from "@/managers/LogManager";

class StaticCodeGenerator {
  private config: IntegratedGeneratorConfig;
  private factoryProvider: FactoryProviderInterface;
  private aiRouteMetadata: RouteRegisterInfo[] = [];
  private aiSwaggerDocs: SwaggerDocFragment = { paths: {}, components: {} };
  private aiDependencies: Map<string, string> = new Map();

  constructor(
    config: IntegratedGeneratorConfig,
    factoryProvider: FactoryProviderInterface,
  ) {
    this.config = config;
    this.factoryProvider = factoryProvider;
  }

  // Generate complete codebase with integrated AI pipeline and CRUD operations
  // Returns only CodeDataInterface[] - ZIP generation is handled by orchestrator
  async generateCompleteCodebase(
    models: ModelInterface[],
    metadata: MetaDataInterface
  ): Promise<CodeDataInterface[]> {
    const startTime = Date.now();
    let crudGeneratedFiles: CodeDataInterface[] = [];

    try {
      // Step 1: Generate CRUD operations with AI metadata
      if (this.config.enableCRUDGeneration) {
        logM.log(
          "\n🔧 Generating CRUD operations (with AI metadata)..."
        );
        crudGeneratedFiles = await this.generateCRUDOperations(
          models,
          metadata
        );
        logM.success(
          `✅ CRUD operations generated: ${crudGeneratedFiles.length} files`
        );
      }

      const totalFiles = crudGeneratedFiles.length;
      this.logCompletionSummary(startTime, totalFiles);

      return crudGeneratedFiles;
    } catch (error) {
      logM.error("❌ Code generation failed:", error);
      throw error;
    }
  }




  // Generate all CRUD operations using factory pattern
  private async generateCRUDOperations(
    models: ModelInterface[],
    metadata: MetaDataInterface
  ): Promise<CodeDataInterface[]> {
    // Get all CRUD factories (IndexCodeFactory is already included)
    const crudFactories = this.factoryProvider.createCRUDFactories(models, metadata);

    // Debug: Log all factory names
    logM.log(`\n🏭 [StaticCodeGenerator] Found ${crudFactories.length} CRUD factories:`);
    crudFactories.forEach((factory, idx) => {
      logM.log(`   ${idx + 1}. ${factory.constructor.name}`);
    });

    const factories = crudFactories;

    // Generate files from all factories EXCEPT RouteFactory (we'll handle it separately)
    const crudFiles = factories.flatMap((factory) => {
      const files = factory.generateCode();
      const factoryName = factory.constructor.name;
      logM.log(`\n📁 [${factoryName}] Generated ${files.length} files:`);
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
    });

    // Generate routes with AI metadata integration
    const routeFactory = this.factoryProvider.createRouteFactory(models, metadata);
    const routeFiles = routeFactory.generateCode();

    // If we have AI routes, replace the routes/index file with integrated version (Node.js specific)
    if (routeFactory.generateRoutesIndexWithAIRoutes) {
      const validAIRoutes = this.aiRouteMetadata.filter(
        (route) => route && route.route && route.importName && route.importPath
      );

      if (validAIRoutes.length > 0) {
        logM.log(
          `   🔗 Integrating ${validAIRoutes.length} AI route(s) into routes/index...`
        );
        validAIRoutes.forEach((route, idx) => {
          logM.log(
            `      ${idx + 1}. ${route.route} → ${route.importName} from ${
              route.importPath
            }`
          );
        });

        const integratedRoutesIndex =
          routeFactory.generateRoutesIndexWithAIRoutes(validAIRoutes);

        // Find and replace the routes/index file
        const indexFileIdx = routeFiles.findIndex(
          (f) => f.fileName === "index.ts" && f.filePath === "src/routes"
        );

        if (indexFileIdx !== -1) {
          routeFiles[indexFileIdx].code = integratedRoutesIndex;
          logM.log(`   ✅ Routes index updated with AI routes`);
        } else {
          logM.warn(`   ⚠️  Could not find routes/index.ts file to update!`);
        }
      } else {
        if (this.aiRouteMetadata.length > 0) {
          logM.warn(
            `   ⚠️  ${this.aiRouteMetadata.length} AI routes found but all invalid/empty (skipped)`
          );
        } else {
          logM.log(`   ℹ️  No AI routes to integrate`);
        }
      }
    }

    // If we have AI swagger docs, merge them with CRUD swagger (Node.js specific)
    if (routeFactory.generateSwaggerDocumentationWithAIDocs) {
      const hasAISwaggerPaths =
        Object.keys(this.aiSwaggerDocs.paths || {}).length > 0;
      const hasAISwaggerComponents =
        Object.keys(this.aiSwaggerDocs.components || {}).length > 0;

      if (hasAISwaggerPaths || hasAISwaggerComponents) {
        const pathCount = Object.keys(this.aiSwaggerDocs.paths || {}).length;
        const componentKeys = Object.keys(this.aiSwaggerDocs.components || {});

        logM.log(`   📚 Integrating AI Swagger:`);
        logM.log(`      - Paths: ${pathCount} endpoint(s)`);
        if (componentKeys.length > 0) {
          logM.log(`      - Components: ${componentKeys.join(", ")}`);
        }

        const integratedSwagger =
          routeFactory.generateSwaggerDocumentationWithAIDocs(this.aiSwaggerDocs);

        // Find and replace the swagger.json file
        const swaggerFileIdx = routeFiles.findIndex(
          (f) => f.fileName === "swagger.json" && f.filePath === "src/docs"
        );

        if (swaggerFileIdx !== -1) {
          routeFiles[swaggerFileIdx].code = integratedSwagger;
          logM.log(`   ✅ Swagger documentation updated with AI paths`);
        }
      } else {
        logM.log(
          `   ℹ️  No AI swagger documentation to integrate (empty or missing)`
        );
      }
    }

    const allFiles = [...crudFiles, ...routeFiles];

    // Debug: Log directory tree structure
    logM.log(`\n🌳 [StaticCodeGenerator] Directory Tree Structure (${allFiles.length} total files):`);
    const tree: { [key: string]: string[] } = {};
    allFiles.forEach((file) => {
      const folder = file.filePath === '' ? '(root)' : file.filePath;
      if (!tree[folder]) {
        tree[folder] = [];
      }
      tree[folder].push(file.fileName);
    });
    Object.keys(tree).sort().forEach((folder) => {
      logM.log(`   📂 ${folder}/`);
      tree[folder].forEach((fileName) => {
        logM.log(`      📄 ${fileName}`);
      });
    });

    // If we have AI dependencies, merge them into package.json/requirements.txt
    if (this.aiDependencies.size > 0) {
      logM.log(
        `   📦 Merging ${this.aiDependencies.size} AI dependencies into ${this.factoryProvider.getPackageFileName()}...`
      );
      this.mergeAIDependenciesIntoPackageJson(allFiles);
    }

    return allFiles;
  }

  /**
   * Merges AI dependencies into the generated package.json/requirements.txt
   * @param files - Array of generated files
   */
  private mergeAIDependenciesIntoPackageJson(files: CodeDataInterface[]): void {
    const packageFileName = this.factoryProvider.getPackageFileName();
    const packageFilePath = this.factoryProvider.getPackageFilePath();
    
    const packageJsonIdx = files.findIndex(
      (f) =>
        f.fileName === packageFileName &&
        (f.filePath === packageFilePath || f.filePath === "")
    );

    if (packageJsonIdx === -1) {
      logM.warn(`   ⚠️  ${packageFileName} not found, skipping dependency merge`);
      return;
    }

    try {
      if (packageFileName === "package.json") {
        // Node.js package.json
        const packageJson = JSON.parse(files[packageJsonIdx].code);

        // Merge AI dependencies
        this.aiDependencies.forEach((version, pkg) => {
          if (!packageJson.dependencies) {
            packageJson.dependencies = {};
          }

          // Add or update dependency
          if (
            packageJson.dependencies[pkg] &&
            packageJson.dependencies[pkg] !== version
          ) {
            logM.log(
              `   🔄 Updating ${pkg}: ${packageJson.dependencies[pkg]} → ${version}`
            );
          } else if (!packageJson.dependencies[pkg]) {
            logM.log(`   ➕ Adding ${pkg}: ${version}`);
          }

          packageJson.dependencies[pkg] = version;
        });

        // Update the package.json code
        files[packageJsonIdx].code = JSON.stringify(packageJson, null, 2);
        logM.log(`   ✅ Package.json updated with AI dependencies`);
      } else if (packageFileName === "requirements.txt") {
        // Python requirements.txt
        const requirements = files[packageJsonIdx].code.split('\n');
        const existingPackages = new Set<string>();
        
        // Track existing packages
        requirements.forEach(line => {
          const match = line.match(/^([^=<>!]+)/);
          if (match) {
            existingPackages.add(match[1].trim().toLowerCase());
          }
        });

        // Add new dependencies
        this.aiDependencies.forEach((version, pkg) => {
          const pkgLower = pkg.toLowerCase();
          if (!existingPackages.has(pkgLower)) {
            requirements.push(`${pkg}==${version}`);
            logM.log(`   ➕ Adding ${pkg}==${version}`);
          } else {
            logM.log(`   ℹ️  ${pkg} already exists in requirements.txt`);
          }
        });

        files[packageJsonIdx].code = requirements.join('\n');
        logM.log(`   ✅ Requirements.txt updated with AI dependencies`);
      }
    } catch (error) {
      logM.error(
        `   ❌ Error merging AI dependencies into ${packageFileName}:`,
        error
      );
    }
  }



  // Log completion summary with timing and file count
  private logCompletionSummary(startTime: number, totalFiles: number): void {
    const totalTime = Date.now() - startTime;
    logM.log("🎉 Processing completed successfully!");
    logM.log(`⏱️  Total Time: ${totalTime}ms`);
    logM.log(`📁 Total Files: ${totalFiles}`);
  }

}

export default StaticCodeGenerator;

