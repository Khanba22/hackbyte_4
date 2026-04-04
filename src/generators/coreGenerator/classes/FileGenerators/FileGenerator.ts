import * as fs from "fs";
import * as pathModule from "path";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { CODE_GEN_CONFIG } from "@/constants/codeGenConfig";

class FileGenerator {
  private static allGeneratedFiles: CodeDataInterface[] = [];

  /**
   * Check if we're in development environment
   * Only checks ENVIRONMENT variable, not NODE_ENV (which Next.js sets automatically)
   */
  private static isDevEnvironment(): boolean {
    return process.env.ENVIRONMENT === 'DEV';
  }

  generateFiles(codeData: CodeDataInterface[], path: string) {
    // Always accumulate files for payload.json (regardless of DEV environment)
    FileGenerator.allGeneratedFiles.push(...codeData);

    // Only write files to disk in DEV environment
    if (!FileGenerator.isDevEnvironment()) {
      return;
    }

    codeData.forEach((code) => {
      // The `path` argument already includes the correct directory
      // (orchestrator passes outputDir for root files, or outputDir/folderPath for subfolder files)
      // So we only need to join path + fileName — NOT path + filePath + fileName
      // (adding filePath again would cause duplication like output/src/controllers/src/controllers/file.ts)
      let fullPath: string = pathModule.join(path, code.fileName);

      const dir = pathModule.dirname(fullPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(fullPath, code.code);
    });
  }

  // Write complete payload.json with all generated files (DEV ONLY)
  // Note: This method now accepts files parameter to write from codeManagingTool (single source of truth)
  static writeCompletePayload(outputDir?: string, files?: CodeDataInterface[]) {
    // Only write payload.json in DEV environment
    if (!FileGenerator.isDevEnvironment()) {
      return;
    }

    const targetDir = outputDir || CODE_GEN_CONFIG.outputDir;
    // Use provided files (from codeManagingTool) if available, otherwise use accumulated files
    const filesToWrite = files && files.length > 0 ? files : FileGenerator.allGeneratedFiles;

    // Debug: Log files being written to payload.json
    console.log(`\n📝 [FileGenerator] Writing payload.json with ${filesToWrite.length} files:`);
    const rootFiles = filesToWrite.filter(f => f.filePath === '');
    const subfolderFiles = filesToWrite.filter(f => f.filePath !== '');
    if (rootFiles.length > 0) {
      console.log(`   📂 Root files (${rootFiles.length}):`);
      rootFiles.forEach(f => console.log(`      - ${f.fileName}`));
    } else {
      console.log(`   ⚠️  No root files found!`);
    }
    if (subfolderFiles.length > 0) {
      console.log(`   📂 Subfolder files (${subfolderFiles.length}):`);
      const byFolder: { [key: string]: string[] } = {};
      subfolderFiles.forEach(f => {
        if (!byFolder[f.filePath]) byFolder[f.filePath] = [];
        byFolder[f.filePath].push(f.fileName);
      });
      Object.keys(byFolder).sort().forEach(folder => {
        console.log(`      📁 ${folder}/ (${byFolder[folder].length} files)`);
      });
    }

    if (targetDir && filesToWrite.length > 0) {
      try {
        fs.writeFileSync(
          pathModule.join(targetDir, "payload.json"),
          JSON.stringify(filesToWrite, null, 2)
        );
        console.log(`   ✅ payload.json written successfully to ${targetDir}`);
        // Clear the accumulated files after writing
        FileGenerator.allGeneratedFiles = [];
      } catch (error) {
        console.error("Failed to write complete payload.json:", error);
      }
    } else {
      console.warn(`   ⚠️  Cannot write payload.json: targetDir=${targetDir}, filesToWrite.length=${filesToWrite.length}`);
    }
  }

  // Reset accumulated files (useful for testing or multiple generations)
  static reset() {
    FileGenerator.allGeneratedFiles = [];
  }
}

export default FileGenerator;
