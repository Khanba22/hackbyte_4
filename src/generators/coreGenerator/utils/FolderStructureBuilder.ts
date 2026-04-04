/**
 * Folder Structure Builder
 * Provides standardized folder structure definitions for code generation
 * Uses preprocessed folder structure for better performance
 */

import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import {
  PreprocessedFolderStructure,
  preprocessFolderStructure,
  renderTreeToString
} from './FolderStructurePreprocessor';

/**
 * Note: Hardcoded folder structures removed.
 * Folder structure is now completely derived from existing CodeDataInterface files.
 * This ensures flexibility and adapts to any project structure.
 */

/**
 * Cache for preprocessed folder structures
 * Key: hash of file paths, Value: preprocessed structure
 */
const structureCache = new Map<string, PreprocessedFolderStructure>();

/**
 * Generate cache key from files
 */
function generateCacheKey(files: CodeDataInterface[]): string {
  // Simple hash based on file paths
  const paths = files.map(f => `${f.filePath || ''}/${f.fileName}`).sort().join('|');
  return Buffer.from(paths).toString('base64').substring(0, 32);
}

/**
 * Build folder structure tree dynamically from existing files
 * Uses preprocessed structure for better performance
 * Completely flexible - derives structure from actual CodeDataInterface files
 */
export function buildFolderStructureTree(
  runtime: Runtime,
  existingFiles?: CodeDataInterface[]
): string {
  const lines: string[] = [];
  lines.push('## CURRENT FOLDER STRUCTURE');
  lines.push('');
  
  if (!existingFiles || existingFiles.length === 0) {
    lines.push('No files exist yet. Create files following a logical folder structure.');
    lines.push('The structure you create will become the standard for this project.');
  } else {
    // Check cache first
    const cacheKey = generateCacheKey(existingFiles);
    let structure: PreprocessedFolderStructure;
    
    if (structureCache.has(cacheKey)) {
      structure = structureCache.get(cacheKey)!;
    } else {
      // Preprocess structure
      structure = preprocessFolderStructure(existingFiles);
      structureCache.set(cacheKey, structure);
    }

    // Render tree
    lines.push('The following folder structure is derived from existing files:');
    lines.push('');
    lines.push('```');
    lines.push(renderTreeToString(structure));
    lines.push('```');
    
    lines.push('');
    lines.push('## STRUCTURE GUIDELINES:');
    lines.push('1. Follow the existing folder structure shown above');
    lines.push('2. Maintain consistency with existing file naming patterns');
    lines.push('3. Place new files in directories that match the structure above');
    lines.push('4. Use the same naming conventions as existing files');
  }
  
  return lines.join('\n');
}

/**
 * Clear the structure cache (useful for testing or when files change significantly)
 */
export function clearStructureCache(): void {
  structureCache.clear();
}

/**
 * Get preprocessed structure (for advanced usage)
 */
export function getPreprocessedStructure(
  files: CodeDataInterface[]
): PreprocessedFolderStructure {
  const cacheKey = generateCacheKey(files);
  
  if (structureCache.has(cacheKey)) {
    return structureCache.get(cacheKey)!;
  }
  
  const structure = preprocessFolderStructure(files);
  structureCache.set(cacheKey, structure);
  return structure;
}

/**
 * Note: buildTreeFromFiles and renderTreeRecursive removed.
 * Now using preprocessed folder structure for better performance.
 * See FolderStructurePreprocessor.ts for the new implementation.
 */

/**
 * Note: buildTreeRecursive removed - no longer using hardcoded structures.
 * All structure is derived from actual files via buildTreeFromFiles.
 */

/**
 * Get available files list for context (derived from actual files)
 */
export function buildAvailableFilesList(
  existingFiles: CodeDataInterface[]
): string {
  if (existingFiles.length === 0) {
    return '## AVAILABLE FILES\n\nNo files exist yet. You will be creating new files following the folder structure.';
  }
  
  const lines: string[] = [];
  lines.push('## AVAILABLE FILES');
  lines.push('');
  lines.push(`The following ${existingFiles.length} file(s) already exist in the codebase:`);
  lines.push('');
  
  // Group by directory
  const filesByDir = new Map<string, CodeDataInterface[]>();
  
  for (const file of existingFiles) {
    const dir = file.filePath || '';
    if (!filesByDir.has(dir)) {
      filesByDir.set(dir, []);
    }
    filesByDir.get(dir)!.push(file);
  }
  
  // Sort directories (root first, then alphabetically)
  const sortedDirs = Array.from(filesByDir.keys()).sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
  
  for (const dir of sortedDirs) {
    const files = filesByDir.get(dir)!;
    const dirLabel = dir || '(root)';
    lines.push(`### ${dirLabel}/`);
    
    for (const file of files.sort((a, b) => a.fileName.localeCompare(b.fileName))) {
      const fullPath = dir ? `${dir}/${file.fileName}` : file.fileName;
      lines.push(`- \`${fullPath}\``);
    }
    lines.push('');
  }
  
  lines.push('## FILE CONTENT ACCESS');
  lines.push('');
  lines.push('**IMPORTANT**: Before implementing code, you can request the contents of any existing file to understand:');
  lines.push('1. Existing patterns and conventions');
  lines.push('2. Import statements and dependencies');
  lines.push('3. Code structure and organization');
  lines.push('4. Naming conventions used');
  lines.push('');
  lines.push('To request a file, include a request in your explanation like:');
  lines.push('"Please provide the contents of src/routes/user_routes.py to understand the routing pattern"');
  lines.push('');
  lines.push('**ENCOURAGED**: Gather as much context as possible before coding. Review similar files to maintain consistency.');
  
  return lines.join('\n');
}

/**
 * Validate file path against existing structure
 * Checks if path matches existing patterns from actual files
 */
export function validateFilePath(
  filePath: string,
  fileName: string,
  existingFiles?: CodeDataInterface[]
): { valid: boolean; error?: string; suggestedPath?: string } {
  if (!existingFiles || existingFiles.length === 0) {
    // No existing files - any structure is valid
    return { valid: true };
  }
  
  // Check if similar directory structure exists
  const normalizedPath = filePath.replace(/\\/g, '/').replace(/\/+$/, '');
  const existingDirs = new Set(
    existingFiles.map(f => (f.filePath || '').replace(/\\/g, '/').replace(/\/+$/, ''))
  );
  
  // Check if directory exists or is similar to existing ones
  if (existingDirs.has(normalizedPath)) {
    return { valid: true };
  }
  
  // Find closest matching directory
  const pathParts = normalizedPath.split('/');
  for (let i = pathParts.length - 1; i >= 0; i--) {
    const partialPath = pathParts.slice(0, i).join('/');
    if (existingDirs.has(partialPath)) {
      return {
        valid: true,
        suggestedPath: `${partialPath}/${pathParts.slice(i).join('/')}`
      };
    }
  }
  
  // No match found, but still valid (new directory)
  return { valid: true };
}

/**
 * Get folder structure summary for prompts
 * Completely derived from existing files - no hardcoded structures
 */
export function getFolderStructureSummary(
  existingFiles?: CodeDataInterface[]
): string {
  if (!existingFiles || existingFiles.length === 0) {
    return `
## Folder Structure

No files exist yet. Create a logical folder structure based on your project needs.
The structure you create will be used as the standard for this project.`;
  }
  
  // Derive structure from actual files
  const dirs = new Set<string>();
  const filesByDir = new Map<string, string[]>();
  
  for (const file of existingFiles) {
    const dir = file.filePath || '';
    dirs.add(dir);
    
    if (!filesByDir.has(dir)) {
      filesByDir.set(dir, []);
    }
    filesByDir.get(dir)!.push(file.fileName);
  }
  
  const lines: string[] = [];
  lines.push('## Folder Structure (Derived from Existing Files)');
  lines.push('');
  
  const sortedDirs = Array.from(dirs).sort((a, b) => {
    if (a === '') return -1;
    if (b === '') return 1;
    return a.localeCompare(b);
  });
  
  for (const dir of sortedDirs) {
    const label = dir || '(root)';
    const files = filesByDir.get(dir) || [];
    lines.push(`- ${label}/ (${files.length} file(s))`);
  }
  
  return lines.join('\n');
}

