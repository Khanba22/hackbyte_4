import { GeneratedCodeFile } from '@/interfaces/codeGeneratorInterfaces/AIPipelineInterface';
import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import { ModelConfig } from '@/interfaces/codeGeneratorInterfaces/ModelConfig';
import MergeAI, { MergeAIConfig } from './MergeAI';
import { logM } from '@/managers/LogManager';

interface FileConflict {
  path: string;
  crudFiles: CodeDataInterface[];
  aiFiles: GeneratedCodeFile[];
}

class FileMerger {
  private mergeAI: MergeAI;

  constructor(
    config: MergeAIConfig,
    apiKey?: string,
    modelConfig?: ModelConfig
  ) {
    this.mergeAI = new MergeAI(config, apiKey, modelConfig);
  }

  /**
   * Convert GeneratedCodeFile to CodeDataInterface format
   */
  private convertToCodeDataInterface(file: GeneratedCodeFile): CodeDataInterface {
    const fileName = file.path.split('/').pop() || file.path; // Extract filename from path
    return {
      code: file.code,
      fileName: fileName,
      filePath: file.path
    };
  }

  /**
   * Convert CodeDataInterface to GeneratedCodeFile format
   */
  private convertToGeneratedCodeFile(file: CodeDataInterface): GeneratedCodeFile {
    return {
      path: file.filePath || file.fileName,
      type: 'service', // Default type, will be updated during merge
      code: file.code,
      dependencies: []
    };
  }

  /**
   * Identify file conflicts between CRUD and AI generated files
   */
  identifyConflicts(
    crudFiles: CodeDataInterface[],
    aiFiles: GeneratedCodeFile[]
  ): FileConflict[] {
    const conflicts: FileConflict[] = [];
    const pathMap = new Map<string, { crud: CodeDataInterface[], ai: GeneratedCodeFile[] }>();

    // Group CRUD files by path
    crudFiles.forEach(file => {
      const path = file.filePath || file.fileName;
      if (!pathMap.has(path)) {
        pathMap.set(path, { crud: [], ai: [] });
      }
      pathMap.get(path)!.crud.push(file);
    });

    // Group AI files by path
    aiFiles.forEach(file => {
      const path = file.path;
      if (!pathMap.has(path)) {
        pathMap.set(path, { crud: [], ai: [] });
      }
      pathMap.get(path)!.ai.push(file);
    });

    // Identify conflicts (paths with both CRUD and AI files)
    pathMap.forEach((files, path) => {
      if (files.crud.length > 0 && files.ai.length > 0) {
        conflicts.push({
          path,
          crudFiles: files.crud,
          aiFiles: files.ai
        });
      }
    });

    logM.log(`🔍 Identified ${conflicts.length} file conflicts`);
    return conflicts;
  }

  /**
   * Merge conflicting files using AI
   */
  async mergeConflicts(conflicts: FileConflict[]): Promise<Map<string, CodeDataInterface>> {
    const mergedFiles = new Map<string, CodeDataInterface>();

    if (conflicts.length === 0) {
      logM.success('✅ No file conflicts to merge');
      return mergedFiles;
    }

    logM.log(`🔄 Processing ${conflicts.length} file conflicts...`);

    // Prepare merge requests
    const mergeRequests = conflicts.map(conflict => ({
      path: conflict.path,
      files: [
        ...conflict.crudFiles,
        ...conflict.aiFiles.map(file => this.convertToGeneratedCodeFile(this.convertToCodeDataInterface(file)))
      ]
    }));

    try {
      // Process merge requests
      const mergeResults = await this.mergeAI.processMergeRequests(mergeRequests);

      // Convert merge results back to CodeDataInterface format
      mergeResults.forEach((result, path) => {
        const fileName = path.split('/').pop() || path; // Extract filename from path
        const mergedFile: CodeDataInterface = {
          code: result.code,
          fileName: fileName,
          filePath: path
        };
        mergedFiles.set(path, mergedFile);
      });

      logM.success(`✅ Successfully merged ${mergedFiles.size} file conflicts`);
    } catch (error) {
      logM.error('❌ Error during file merging:', error);
      throw error;
    }

    return mergedFiles;
  }

  /**
   * Process all files and return the final set without conflicts
   */
  async processFiles(
    crudFiles: CodeDataInterface[],
    aiFiles: GeneratedCodeFile[]
  ): Promise<{
    finalFiles: CodeDataInterface[];
    mergedCount: number;
    conflicts: FileConflict[];
  }> {
    logM.log(`📊 Processing files: ${crudFiles.length} CRUD files, ${aiFiles.length} AI files`);

    // Identify conflicts
    const conflicts = this.identifyConflicts(crudFiles, aiFiles);

    // Merge conflicts
    const mergedFiles = await this.mergeConflicts(conflicts);

    // Create final file list
    const finalFiles: CodeDataInterface[] = [];
    const processedPaths = new Set<string>();

    // Add merged files
    mergedFiles.forEach((file, path) => {
      finalFiles.push(file);
      processedPaths.add(path);
    });

    // Add non-conflicting CRUD files
    crudFiles.forEach(file => {
      const path = file.filePath || file.fileName;
      if (!processedPaths.has(path)) {
        finalFiles.push(file);
        processedPaths.add(path);
      }
    });

    // Add non-conflicting AI files
    aiFiles.forEach(file => {
      const path = file.path;
      if (!processedPaths.has(path)) {
        finalFiles.push(this.convertToCodeDataInterface(file));
        processedPaths.add(path);
      }
    });

    logM.log(`📈 Final result: ${finalFiles.length} files (${mergedFiles.size} merged, ${conflicts.length} conflicts resolved)`);

    return {
      finalFiles,
      mergedCount: mergedFiles.size,
      conflicts
    };
  }

  /**
   * Test the merge AI connection
   */
  async testConnection(): Promise<boolean> {
    return await this.mergeAI.testConnection();
  }
}

export default FileMerger;

