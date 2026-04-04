import { SystemState } from "@/interfaces/stateManagement";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { MetaDataInterface, Runtime } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { TaskInterface } from "@/interfaces/entities/schema_blueprints/TaskInterface";
import { connectToDatabase } from "@/lib/db";
import { Project } from "@/models";
import { ProjectInterface } from "@/interfaces/entities/schema_blueprints/ProjectInterface";
import { logM } from "@/managers/LogManager";
import StaticCodeGenerator from "@/generators/coreGenerator/classes/AIGenerators/StaticCodeGenerator";
import NodeFactoryProvider from "@/generators/nodeCodeGenerator/classes/Factory/NodeFactoryProvider";
import PythonFactoryProvider from "@/generators/pythonCodeGenerator/classes/Factory/PythonFactoryProvider";
import JavaFactoryProvider from "@/generators/javaCodeGenerator/classes/Factory/JavaFactoryProvider";
import { CODE_GEN_CONFIG } from "@/constants/codeGenConfig";
import { IntegratedGeneratorConfig } from "@/interfaces/codeGeneratorInterfaces/CodeGeneratorInterfaces";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import ZipGenerator from "@/generators/coreGenerator/classes/FileGenerators/ZipGenerator";
import FileGenerator from "@/generators/coreGenerator/classes/FileGenerators/FileGenerator";
import PathStandardizer from "@/generators/coreGenerator/utils/PathStandardizer";
import {
    runCodeEditingPipeline,
    projectToInputPayload
} from "@/generators/codeEditingService";
import CodeManagingTool from "@/tools/codeManagingTool";
// Node.js Skeleton Builders
import ServiceSkeletonBuilder from "@/generators/nodeCodeGenerator/classes/skeletonBuilder/serviceSkeletonBuilder";
import FunctionSkeletonBuilder from "@/generators/nodeCodeGenerator/classes/skeletonBuilder/functionSkeletonBuilder";
import EndpointSkeletonBuilder from "@/generators/nodeCodeGenerator/classes/skeletonBuilder/endpointSkeletonBuilder";
import MiddlewareSkeletonBuilder from "@/generators/nodeCodeGenerator/classes/skeletonBuilder/middlwareSkeletonBuilder";
// Python Skeleton Builders
import PythonServiceSkeletonBuilder from "@/generators/pythonCodeGenerator/classes/skeletonBuilder/serviceSkeletonBuilder";
import PythonFunctionSkeletonBuilder from "@/generators/pythonCodeGenerator/classes/skeletonBuilder/functionSkeletonBuilder";
import PythonEndpointSkeletonBuilder from "@/generators/pythonCodeGenerator/classes/skeletonBuilder/endpointSkeletonBuilder";
import PythonMiddlewareSkeletonBuilder from "@/generators/pythonCodeGenerator/classes/skeletonBuilder/middlewareSkeletonBuilder";
// Java Skeleton Builders
import JavaServiceSkeletonBuilder from "@/generators/javaCodeGenerator/classes/skeletonBuilder/serviceSkeletonBuilder";
import JavaFunctionSkeletonBuilder from "@/generators/javaCodeGenerator/classes/skeletonBuilder/functionSkeletonBuilder";
import JavaEndpointSkeletonBuilder from "@/generators/javaCodeGenerator/classes/skeletonBuilder/endpointSkeletonBuilder";
import JavaMiddlewareSkeletonBuilder from "@/generators/javaCodeGenerator/classes/skeletonBuilder/middlewareSkeletonBuilder";
import path from "path";
import fs from "fs/promises";
import fsSync from "fs";

class CodeOrchestrator {
    private projectId: string;
    private codeState: SystemState;
    private models: ModelInterface[];
    private metadata: MetaDataInterface;
    private tasks: TaskInterface[];
    private modelConfig?: ModelConfig;
    private enableAIPipeline: boolean = false;

    private project: ProjectInterface | null = null;
    private codeManagingTool!: CodeManagingTool; // Will be initialized in initialize() method

    constructor(projectId: string) {
        this.projectId = projectId;
        this.models = [];
        this.metadata = {} as MetaDataInterface;
        this.codeState = {} as SystemState;
        this.tasks = [];
        // codeManagingTool will be initialized in initialize() method after database connection
    }

    /**
     * Enable or disable the AI pipeline for dynamic entity generation
     */
    setEnableAIPipeline(enable: boolean): void {
        this.enableAIPipeline = enable;
    }

    // This will generate the complete codebase and save the files to the codeManagingTool
    async generateCompleteCodebase(): Promise<void> {
        // Step 1: Generate static code (base framework files)
        await this.generateStaticCode();

        // Step 2: Setup the Static Skeleton on top of static code (entity stubs)
        await this.setupStaticSkeleton();

        // Step 3: Run AI pipeline to add "skin over skeleton" (implementations)
        // The AI pipeline edits the SAME CodeManagingTool instance in-place
        if (this.enableAIPipeline && this.hasNonStaticEntities()) {
            logM.log("[Orchestrator] Running AI pipeline for dynamic entities...");
            await this.runAIPipeline();
        } else if (this.enableAIPipeline) {
            logM.info("[Orchestrator] AI pipeline enabled but no non-static entities found, skipping...");
        } else {
            logM.info("[Orchestrator] AI pipeline disabled in config");
        }

        // Step 4: Write files to disk in DEV environment
        if (this.isDevEnvironment()) {
            logM.log("[Orchestrator] Writing generated files to disk...");
            await this.writeGeneratedFilesToDisk();
            logM.success("[Orchestrator] Files written successfully to disk");
        } else {
            logM.log("[Orchestrator] Not writing generated files to disk in production environment");
        }
    }

    /**
     * Setup static skeleton files for all entities (services, functions, endpoints, middlewares)
     * This creates the initial file structure that AI can then complete
     */
    private async setupStaticSkeleton(): Promise<void> {
        if (!this.project?.backendState) {
            logM.info("[Orchestrator] No backendState found, skipping skeleton generation");
            return;
        }

        // Normalize runtime to handle both enum and string values from database
        const rawRuntime = this.metadata.runtime || Runtime.NODEJS;
        let runtime: Runtime;
        if (rawRuntime === Runtime.NODEJS) {
            runtime = Runtime.NODEJS;
        } else if (rawRuntime === Runtime.PYTHON) {
            runtime = Runtime.PYTHON;
        } else if (rawRuntime === Runtime.JAVA) {
            runtime = Runtime.JAVA;
        } else {
            runtime = Runtime.NODEJS; // Default to NODEJS if unknown
        }

        logM.log(`[Orchestrator] setupStaticSkeleton - Raw runtime: ${rawRuntime}, Normalized: ${runtime}`);

        const backendState = {
            services: this.project.backendState.services.filter(service => !service.isStaticGenerated || service.updated),
            functions: this.project.backendState.functions.filter(func => !func.isStaticGenerated || func.updated),
            endpoints: this.project.backendState.endpoints.filter(endpoint => !endpoint.isStaticGenerated || endpoint.updated),
            middlewares: this.project.backendState.middlewares.filter(middleware => !middleware.isStaticGenerated || middleware.updated)
        };

        logM.log(`[Orchestrator] Setting up static skeleton for ${runtime}...`);

        // codeManagingTool is already initialized with files from generateStaticCode
        // It serves as the single source of truth for all code operations

        try {
            if (runtime === Runtime.NODEJS) {
                // Node.js Skeleton Builders
                if (backendState.services && backendState.services.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.services.length} service skeletons...`);
                    const serviceBuilder = new ServiceSkeletonBuilder(this.codeManagingTool, backendState);
                    serviceBuilder.buildSkeleton();
                }

                if (backendState.functions && backendState.functions.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.functions.length} function skeletons...`);
                    const functionBuilder = new FunctionSkeletonBuilder(this.codeManagingTool, backendState);
                    functionBuilder.buildSkeleton();
                }

                if (backendState.endpoints && backendState.endpoints.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.endpoints.length} endpoint skeletons...`);
                    const endpointBuilder = new EndpointSkeletonBuilder(this.codeManagingTool, backendState);
                    endpointBuilder.buildSkeleton();
                }

                if (backendState.middlewares && backendState.middlewares.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.middlewares.length} middleware skeletons...`);
                    const middlewareBuilder = new MiddlewareSkeletonBuilder(this.codeManagingTool, backendState);
                    middlewareBuilder.buildSkeleton();
                }
            } else if (runtime === Runtime.PYTHON) {
                // Python Skeleton Builders
                if (backendState.services && backendState.services.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.services.length} Python service skeletons...`);
                    const serviceBuilder = new PythonServiceSkeletonBuilder(this.codeManagingTool, backendState);
                    serviceBuilder.buildSkeleton();
                }

                if (backendState.functions && backendState.functions.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.functions.length} Python function skeletons...`);
                    const functionBuilder = new PythonFunctionSkeletonBuilder(this.codeManagingTool, backendState);
                    functionBuilder.buildSkeleton();
                }

                if (backendState.endpoints && backendState.endpoints.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.endpoints.length} Python endpoint skeletons...`);
                    const endpointBuilder = new PythonEndpointSkeletonBuilder(this.codeManagingTool, backendState);
                    endpointBuilder.buildSkeleton();
                }

                if (backendState.middlewares && backendState.middlewares.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.middlewares.length} Python middleware skeletons...`);
                    const middlewareBuilder = new PythonMiddlewareSkeletonBuilder(this.codeManagingTool, backendState);
                    middlewareBuilder.buildSkeleton();
                }
            } else if (runtime === Runtime.JAVA) {
                // Java Skeleton Builders
                if (backendState.services && backendState.services.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.services.length} Java service skeletons...`);
                    const serviceBuilder = new JavaServiceSkeletonBuilder(this.codeManagingTool, backendState);
                    serviceBuilder.buildSkeleton();
                }

                if (backendState.functions && backendState.functions.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.functions.length} Java function skeletons...`);
                    const functionBuilder = new JavaFunctionSkeletonBuilder(this.codeManagingTool, backendState);
                    functionBuilder.buildSkeleton();
                }

                if (backendState.endpoints && backendState.endpoints.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.endpoints.length} Java endpoint skeletons...`);
                    const endpointBuilder = new JavaEndpointSkeletonBuilder(this.codeManagingTool, backendState);
                    endpointBuilder.buildSkeleton();
                }

                if (backendState.middlewares && backendState.middlewares.length > 0) {
                    logM.log(`[Orchestrator] Generating ${backendState.middlewares.length} Java middleware skeletons...`);
                    const middlewareBuilder = new JavaMiddlewareSkeletonBuilder(this.codeManagingTool, backendState);
                    middlewareBuilder.buildSkeleton();
                }
            }

            // CodeManagingTool is the single source of truth
            // It was initialized with existing files and applied skeleton updates/creations.
            const totalFiles = this.codeManagingTool.getAllCodeFiles().length;
            logM.success(`[Orchestrator] Static skeleton setup completed: ${totalFiles} total files`);
        } catch (error) {
            logM.error("[Orchestrator] Failed to setup static skeleton:", error);
            // Don't fail the entire generation, continue with static code
        }
    }


    /**
     * Check if there are non-static entities that need AI generation
     */
    private hasNonStaticEntities(): boolean {
        const endpoints = this.codeState?.endpoints || [];
        const services = this.codeState?.services || [];
        const middlewares = this.codeState?.middlewares || [];
        const functions = this.codeState?.functions || [];

        // Check if any entity needs AI generation (updated=true OR not statically generated)
        const hasNonStaticEndpoints = endpoints.some(e => e.updated || !e.isStaticGenerated);
        const hasNonStaticServices = services.some(s => s.updated || !s.isStaticGenerated);
        const hasNonStaticMiddlewares = middlewares.some(m => m.updated || !m.isStaticGenerated);
        const hasNonStaticFunctions = functions.some(f => f.updated || !f.isStaticGenerated);

        return hasNonStaticEndpoints || hasNonStaticServices || hasNonStaticMiddlewares || hasNonStaticFunctions;
    }

    /**
     * Run the AI pipeline to generate code for non-static entities
     * The AI pipeline directly edits files in this.codeManagingTool (skin over skeleton)
     * No merge step needed — same instance throughout the entire pipeline
     */
    private async runAIPipeline(): Promise<void> {
        if (!this.project) {
            logM.warn("[Orchestrator] No project loaded, skipping AI pipeline");
            return;
        }

        try {
            const inputPayload = projectToInputPayload(this.project);
            const runtime = inputPayload.metadata?.runtime || Runtime.NODEJS;

            const totalFiles = this.codeManagingTool.getAllCodeFiles().length;
            logM.info(`[Orchestrator] AI Pipeline starting with runtime: ${runtime}`);
            logM.info(`[Orchestrator] CodeManagingTool has ${totalFiles} files (single instance, shared with pipeline)`);

            // Pass the SAME CodeManagingTool instance — AI edits go directly into it
            const result = await runCodeEditingPipeline({
                inputPayload,
                codeManager: this.codeManagingTool,
                runtime,
                config: this.modelConfig ? { modelConfig: this.modelConfig } : undefined
            });

            if (result.success) {
                logM.success(`[Orchestrator] AI Pipeline completed: ${result.summary.tasksCompleted} tasks, ${result.summary.filesModified} files modified`);
                if (result.modifiedFiles.length > 0) {
                    logM.info(`[Orchestrator] Modified files: ${result.modifiedFiles.join(', ')}`);
                }
            } else {
                logM.warn(`[Orchestrator] AI Pipeline completed with errors: ${result.summary.errors.join(', ')}`);
                if (result.modifiedFiles.length > 0) {
                    logM.info(`[Orchestrator] Files modified before failure: ${result.modifiedFiles.join(', ')}`);
                }
            }
            // No merge step needed — edits are already in this.codeManagingTool
        } catch (error) {
            logM.error("[Orchestrator] AI Pipeline failed:", error);
            // Don't fail the entire generation, continue with static code
        }
    }


    /**
     * Initialize the orchestrator by loading project data from database
     */
    async initialize(): Promise<void> {
        try {
            await connectToDatabase();
            const projectDoc = await Project.findOne({ _id: this.projectId }) as ProjectInterface;

            if (!projectDoc) {
                throw new Error(`Project not found for ID: ${this.projectId}`);
            }

            // Convert MongoDB document to ProjectInterface
            this.project = {
                name: projectDoc.name,
                description: projectDoc.description || '',
                ownerId: projectDoc.ownerId,
                members: projectDoc.members || [],
                models: projectDoc.models || [],
                metadata: projectDoc.metadata,
                tasks: projectDoc.tasks || [],
                code: projectDoc.code || '',
                srs: projectDoc.srs || '',
                createdAt: projectDoc.createdAt ? new Date(projectDoc.createdAt) : new Date(),
                updatedAt: projectDoc.updatedAt ? new Date(projectDoc.updatedAt) : new Date(),
                backendState: projectDoc.backendState as SystemState
            };

            this.models = this.project.models || [];
            this.metadata = this.project.metadata || {} as MetaDataInterface;
            this.codeState = (this.project.backendState as SystemState) || {} as SystemState;
            this.tasks = this.project.tasks || [];

            // Initialize codeManagingTool as empty (first generation)
            // Static code and skeleton will be generated in generateCompleteCodebase
            this.codeManagingTool = new CodeManagingTool([], true);

            logM.success(`[Orchestrator] Project loaded: ${this.project.name}`);
            logM.info(`[Orchestrator] CodeManagingTool initialized (empty) — static code and skeleton will be generated next`);
        } catch (error) {
            logM.error(`[Orchestrator] Failed to load project:`, error);
            throw new Error(`Failed to load project: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
    }

    /**
     * Check if we're in development environment
     * Only checks ENVIRONMENT variable, not NODE_ENV (which Next.js sets automatically)
     */
    private isDevEnvironment(): boolean {
        return process.env.ENVIRONMENT === 'DEV';
    }

    /**
     * Write input_payload.json in DEV environment only
     */
    private async writeInputPayload(): Promise<void> {
        // Only write in DEV environment
        if (!this.isDevEnvironment()) {
            logM.debug(`[Orchestrator] Skipping input_payload.json write - not in DEV environment (ENVIRONMENT=${process.env.ENVIRONMENT}, NODE_ENV=${process.env.NODE_ENV})`);
            return;
        }

        const outputDir = process.env.OUTPUT_DIR || path.resolve(process.cwd(), "output");
        const inputPayloadPath = path.join(outputDir, "input_payload.json");

        try {
            await fs.mkdir(outputDir, { recursive: true });

            if (this.project) {
                // Convert project to JSON-serializable format
                const projectData: ProjectInterface = {
                    ...this.project,
                    backendState: this.project.backendState as SystemState
                };

                await fs.writeFile(
                    inputPayloadPath,
                    JSON.stringify(projectData, null, 2),
                    "utf-8"
                );
                logM.log(`[Orchestrator] Saved input_payload.json to ${inputPayloadPath}`);
            }
        } catch (error) {
            logM.warn(`[Orchestrator] Failed to save input_payload.json:`, error);
            // Don't fail the generation if file write fails
        }
    }

    /**
     * Generate static code files
     * Returns CodeDataInterface[] array of generated files
     */
    async generateStaticCode(): Promise<void> {
        // Normalize runtime to handle both enum and string values from database
        const rawRuntime = this.metadata.runtime || Runtime.NODEJS;
        let runtime: Runtime;
        if (rawRuntime === Runtime.NODEJS) {
            runtime = Runtime.NODEJS;
        } else if (rawRuntime === Runtime.PYTHON) {
            runtime = Runtime.PYTHON;
        } else if (rawRuntime === Runtime.JAVA) {
            runtime = Runtime.JAVA;
        } else {
            runtime = Runtime.NODEJS; // Default to NODEJS if unknown
        }

        logM.log(`[Orchestrator] generateStaticCode - Raw runtime: ${rawRuntime}, Normalized: ${runtime}`);

        const outputDir = process.env.OUTPUT_DIR || path.resolve(process.cwd(), "output");
        const geminiApiKey = process.env.GEMINI_KEY || "dummy-key";

        const config: IntegratedGeneratorConfig = {
            ...CODE_GEN_CONFIG,
            geminiApiKey,
            outputDir,
            enableAIPipeline: CODE_GEN_CONFIG.enableAIPipeline || this.tasks.length > 0,
            modelConfig: this.modelConfig,
        };

        // Enable AI pipeline based on config
        this.enableAIPipeline = config.enableAIPipeline;

        let factoryProvider;

        if (runtime === Runtime.NODEJS) {
            logM.log(`[Orchestrator] Using NodeFactoryProvider for Node.js code generation`);
            factoryProvider = new NodeFactoryProvider();
        } else if (runtime === Runtime.PYTHON) {
            logM.log(`[Orchestrator] Using PythonFactoryProvider for Python code generation`);
            factoryProvider = new PythonFactoryProvider();
        } else if (runtime === Runtime.JAVA) {
            logM.log(`[Orchestrator] Using JavaFactoryProvider for Java/Spring Boot code generation`);
            factoryProvider = new JavaFactoryProvider();
        } else {
            throw new Error(`Unsupported runtime: ${runtime}`);
        }

        logM.log(`[Orchestrator] Starting static code generation for ${runtime}`, {
            modelsCount: this.models.length,
            tasksCount: this.tasks.length,
            db: this.metadata.databaseType
        });

        const staticCodeGenerator = new StaticCodeGenerator(config, factoryProvider);
        const generatedFiles = await staticCodeGenerator.generateCompleteCodebase(this.models, this.metadata);

        // Standardize all files before adding to codeManagingTool (normalizes "/" to "" for root files)
        const standardizedFiles = generatedFiles.map(file => PathStandardizer.standardizeCRUDFile(file));

        // Debug: Log files being added to codeManagingTool
        logM.log(`\n🔍 [Orchestrator] Adding ${standardizedFiles.length} files to codeManagingTool:`);
        const rootFiles = standardizedFiles.filter(f => f.filePath === '');
        const subfolderFiles = standardizedFiles.filter(f => f.filePath !== '');
        if (rootFiles.length > 0) {
            logM.log(`   📂 Root files (${rootFiles.length}):`);
            rootFiles.forEach(f => logM.log(`      - ${f.fileName}`));
        }
        if (subfolderFiles.length > 0) {
            logM.log(`   📂 Subfolder files (${subfolderFiles.length}):`);
            const byFolder: { [key: string]: string[] } = {};
            subfolderFiles.forEach(f => {
                if (!byFolder[f.filePath]) byFolder[f.filePath] = [];
                byFolder[f.filePath].push(f.fileName);
            });
            Object.keys(byFolder).sort().forEach(folder => {
                logM.log(`      📁 ${folder}/`);
                byFolder[folder].forEach(fileName => {
                    logM.log(`         - ${fileName}`);
                });
            });
        }

        // Load generated files into codeManagingTool (single source of truth)
        this.codeManagingTool.addOrUpdateFiles(standardizedFiles);
        logM.success(`[Orchestrator] Static code generation completed: ${standardizedFiles.length} files`);
    }

    /**
     * Generate ZIP code archive and return as stream
     */
    async getZipCodeFile(): Promise<NodeJS.ReadableStream> {
        logM.log("[Orchestrator] Preparing ZIP from in-memory code files...");

        // Step 2: Write input_payload.json in DEV mode
        await this.writeInputPayload();

        // Step 3: Prepare all files including input_payload.json for ZIP
        const allFilesForZip = [...this.codeManagingTool.getAllCodeFiles()];

        // Add input_payload.json to ZIP if project is available
        if (this.project) {
            const projectData: ProjectInterface = {
                ...this.project,
                backendState: this.project.backendState as SystemState
            };

            allFilesForZip.push({
                fileName: 'input_payload.json',
                filePath: '',
                code: JSON.stringify(projectData, null, 2)
            });
        }

        // Step 4: Generate ZIP stream from all files
        const zipStream = await this.generateZipArchiveStream(allFilesForZip);

        logM.success(`[Orchestrator] ZIP stream generated successfully with ${allFilesForZip.length} files`);
        return zipStream;
    }

    /**
     * Generate ZIP archive as a readable stream for memory-efficient streaming
     */
    private async generateZipArchiveStream(
        files: CodeDataInterface[]
    ): Promise<NodeJS.ReadableStream> {
        logM.log("[Orchestrator] Generating ZIP archive stream...");

        const zipGenerator = new ZipGenerator();
        const allFiles = this.convertToZipFormat(files);
        return zipGenerator.generateZipStreamWithFolders(allFiles);
    }

    /**
     * Write generated files to disk (DEV environment only)
     */
    private async writeGeneratedFilesToDisk(): Promise<void> {
        const outputDir = process.env.OUTPUT_DIR || path.resolve(process.cwd(), "output");

        logM.log("[Orchestrator] Writing generated files to disk...");

        // Reset FileGenerator to clear any previous accumulated files
        FileGenerator.reset();

        const fileGenerator = new FileGenerator();

        if (!fsSync.existsSync(outputDir)) {
            fsSync.mkdirSync(outputDir, { recursive: true });
        }

        // Group files by their directory path
        const filesByPath = this.groupFilesByPath(this.codeManagingTool.getAllCodeFiles());

        // Write files grouped by directory
        for (const [folderPath, groupedFiles] of Object.entries(filesByPath)) {
            // For root files (empty folderPath), write directly to outputDir
            // For other files, join outputDir with folderPath
            const fullPath = folderPath === '' ? outputDir : path.join(outputDir, folderPath);
            fileGenerator.generateFiles(groupedFiles, fullPath);
        }

        // Write complete payload.json with all generated files from codeManagingTool (single source of truth)
        FileGenerator.writeCompletePayload(outputDir, this.codeManagingTool.getAllCodeFiles());

        const totalFiles = this.codeManagingTool.getAllCodeFiles().length;
        logM.success(`[Orchestrator] Files written successfully to: ${outputDir}`);
        logM.success(
            `[Orchestrator] Complete payload.json written with ${totalFiles} files`
        );
    }

    /**
     * Group files by their folder path for organized structure
     */
    private groupFilesByPath(files: CodeDataInterface[]): {
        [folderPath: string]: CodeDataInterface[];
    } {
        const folderStructure: { [folderPath: string]: CodeDataInterface[] } = {};

        files.forEach((file) => {
            // Use PathStandardizer to ensure consistent path handling
            const standardizedFile = PathStandardizer.validateCodeDataInterface(file);
            const folderPath = standardizedFile.filePath;

            if (!folderStructure[folderPath]) {
                folderStructure[folderPath] = [];
            }
            folderStructure[folderPath].push(standardizedFile);
        });

        return folderStructure;
    }

    /**
     * Convert processed files to ZIP format
     */
    private convertToZipFormat(files: CodeDataInterface[]): {
        [key: string]: CodeDataInterface[];
    } {
        const allFiles: { [key: string]: CodeDataInterface[] } = {};

        files.forEach((file) => {
            // Use the file's filePath directly as the folder key
            // filePath already represents the folder path (e.g., "src/models")
            const folderKey = file.filePath || '';

            if (!allFiles[folderKey]) {
                allFiles[folderKey] = [];
            }
            allFiles[folderKey].push(file);
        });

        return allFiles;
    }

    /**
     * Set model config (optional, for AI pipeline)
     */
    setModelConfig(modelConfig: ModelConfig): void {
        this.modelConfig = modelConfig;
    }

    /**
     * Get generated code files
     */
    getCodeFiles(): CodeDataInterface[] {
        return this.codeManagingTool.getAllCodeFiles();
    }

    /**
     * Get project data
     */
    getProject(): ProjectInterface | null {
        return this.project;
    }
}

export default CodeOrchestrator;
