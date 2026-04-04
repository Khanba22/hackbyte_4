import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import { GeneratedCodeFile } from '@/interfaces/codeGeneratorInterfaces/AIPipelineInterface';

/**
 * Utility class for standardizing path handling across the code generation pipeline
 */
export class PathStandardizer {
  
  /**
   * Convert AI-generated file with full path to standardized CodeDataInterface
   */
  static standardizeAIFile(aiFile: GeneratedCodeFile): CodeDataInterface {
    let fullPath = aiFile.path || '';
    
    // Normalize the path
    fullPath = fullPath.replace(/\\/g, '/');
    
    // Remove leading slash if present (we'll add it back for root files)
    fullPath = fullPath.replace(/^\/+/, '');
    
    const pathParts = fullPath.split('/').filter(p => p !== '');
    const fileName = pathParts.pop() || 'unknown';
    const folderPath = pathParts.length > 0 ? pathParts.join('/') : '';
    
    return {
      code: aiFile.code,
      fileName: fileName,
      filePath: folderPath
    };
  }

  /**
   * Convert CRUD file to standardized CodeDataInterface
   */
  static standardizeCRUDFile(crudFile: CodeDataInterface): CodeDataInterface {
    // Ensure filePath is just the directory path, not including filename
    let filePath = crudFile.filePath || '';
    const fileName = crudFile.fileName;
    
    // Normalize root folder paths: empty string, ".", "/" all become ""
    if (filePath === '.' || filePath === '/' || filePath === './' || filePath === '/.') {
      filePath = '';
    }
    
    // Remove trailing slashes
    filePath = filePath.replace(/\/+$/, '');
    
    // If filePath includes the filename, extract just the directory
    const pathParts = filePath.split('/').filter(p => p !== '');
    if (pathParts.length > 0 && pathParts[pathParts.length - 1] === fileName) {
      pathParts.pop();
    }
    
    const folderPath = pathParts.length > 0 ? pathParts.join('/') : '';
    
    return {
      code: crudFile.code,
      fileName: fileName,
      filePath: folderPath
    };
  }

  /**
   * Create HashMap key for conflict detection
   * Root folder files use format: /filename
   * Other files use format: path/to/filename
   */
  static createHashMapKey(file: CodeDataInterface): string {
    const normalizedPath = this.normalizePath(file.filePath || '');
    // Root folder files should have leading slash: /requirements.txt
    // Subfolder files: src/routes/index.ts
    return normalizedPath ? `${normalizedPath}/${file.fileName}` : `/${file.fileName}`;
  }

  /**
   * Normalize file path for consistent comparison
   * - Empty, ".", "/" all become "" (root)
   * - Removes trailing slashes
   * - Normalizes path separators
   */
  private static normalizePath(filePath: string): string {
    if (!filePath || filePath === '.' || filePath === '/' || filePath === './' || filePath === '/.') {
      return '';
    }
    // Remove trailing slashes and normalize
    return filePath.replace(/\/+$/, '').replace(/\\/g, '/');
  }

  /**
   * Extract directory path from HashMap key
   * Root folder files (e.g., "/requirements.txt") return empty string
   */
  static extractDirectoryPath(hashMapKey: string): string {
    const pathParts = hashMapKey.split('/').filter(p => p !== '');
    if (pathParts.length <= 1) {
      // Root folder file (e.g., "/requirements.txt" -> [requirements.txt])
      return '';
    }
    pathParts.pop(); // Remove filename
    return pathParts.join('/');
  }

  /**
   * Extract filename from HashMap key
   */
  static extractFileName(hashMapKey: string): string {
    const pathParts = hashMapKey.split('/');
    return pathParts[pathParts.length - 1];
  }

  /**
   * Validate and fix CodeDataInterface structure
   */
  static validateCodeDataInterface(file: CodeDataInterface): CodeDataInterface {
    return {
      code: file.code || '',
      fileName: file.fileName || 'unknown',
      filePath: file.filePath || ''
    };
  }
}

export default PathStandardizer;
