import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { logM } from "@/managers/LogManager";
import PathStandardizer from "@/generators/coreGenerator/utils/PathStandardizer";

/**
 * Tree node for file structure
 */
interface FileTreeNode {
  name: string;
  type: 'file' | 'directory';
  path: string;
  children?: Map<string, FileTreeNode>;
  fileContent?: FileContent;
}

/**
 * Code Managing Tool
 * Single source of truth for all code management and editing operations
 * 
 * Features:
 * - Line-based and pattern-based edits
 * - Regex search and replacement
 * - File creation and deletion
 * - Content validation and deduplication
 * - Batch operations
 * - Tree-based file structure that updates dynamically
 */
export default class CodeManagingTool {
  private codeFiles: Map<string, FileContent> = new Map();
  private fileTree: FileTreeNode = { name: '', type: 'directory', path: '', children: new Map() };
  public readonly isFirstGeneration: boolean;
  private originalFiles: Map<string, string> = new Map(); // fullPath -> original code content
  private changedFiles: Set<string> = new Set(); // fullPath of files that were added or updated

  constructor(codeFiles: CodeDataInterface[] = [], isFirstGeneration: boolean = true) {
    this.isFirstGeneration = isFirstGeneration;
    this.loadFiles(codeFiles);
    this.buildFileTree();
  }


  /**
   * Load files into memory with line-based storage
   */
  private loadFiles(files: CodeDataInterface[]): void {
    files.forEach((codeFile) => {
      const fullPath = this.getFullPath(codeFile.filePath, codeFile.fileName);
      const codeContent = codeFile.code;
      this.codeFiles.set(fullPath, {
        filePath: codeFile.filePath,
        fileName: codeFile.fileName,
        lines: codeContent.split('\n'),
        original: codeContent
      });
      // Store original content for change tracking
      this.originalFiles.set(fullPath, codeContent);
    });
    logM.info(`[CodeManagingTool] Loaded ${this.codeFiles.size} files`);
  }

  /**
   * Mark a file as changed (added or updated)
   * This is called internally when files are modified
   */
  private markFileAsChanged(fullPath: string): void {
    this.changedFiles.add(fullPath);
  }

  /**
   * Check if a file has been modified from its original state
   */
  private isFileModified(fullPath: string): boolean {
    const file = this.codeFiles.get(fullPath);
    if (!file) return false;

    const currentCode = file.lines.join('\n');
    const originalCode = this.originalFiles.get(fullPath);

    // If file doesn't exist in original, it's new (added)
    if (!originalCode) return true;

    // If content changed, it's modified
    return currentCode !== originalCode;
  }

  /**
   * Build tree structure from loaded files
   */
  private buildFileTree(): void {
    this.fileTree = { name: '', type: 'directory', path: '', children: new Map() };

    for (const [fullPath, fileContent] of this.codeFiles) {
      this.addFileToTree(fullPath, fileContent);
    }
  }

  /**
   * Add a file to the tree structure
   */
  private addFileToTree(fullPath: string, fileContent: FileContent): void {
    const parts = fullPath.split('/').filter(p => p);
    let current = this.fileTree;

    // Create directory nodes
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current.children) {
        current.children = new Map();
      }
      if (!current.children.has(part)) {
        const dirPath = parts.slice(0, i + 1).join('/');
        current.children.set(part, {
          name: part,
          type: 'directory',
          path: dirPath,
          children: new Map()
        });
      }
      current = current.children.get(part)!;
    }

    // Add file node
    const fileName = parts[parts.length - 1];
    if (!current.children) {
      current.children = new Map();
    }
    current.children.set(fileName, {
      name: fileName,
      type: 'file',
      path: fullPath,
      fileContent: fileContent
    });
  }

  /**
   * Remove a file from the tree structure
   */
  private removeFileFromTree(fullPath: string): void {
    const parts = fullPath.split('/').filter(p => p);
    let current = this.fileTree;

    // Navigate to parent directory
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current.children || !current.children.has(part)) {
        return; // Path doesn't exist
      }
      current = current.children.get(part)!;
    }

    // Remove file node
    const fileName = parts[parts.length - 1];
    if (current.children) {
      current.children.delete(fileName);

      // Clean up empty directories
      this.cleanupEmptyDirectories(this.fileTree);
    }
  }

  /**
   * Clean up empty directories recursively
   */
  private cleanupEmptyDirectories(node: FileTreeNode): void {
    if (!node.children || node.type === 'file') {
      return;
    }

    const toDelete: string[] = [];
    for (const [name, child] of node.children) {
      if (child.type === 'directory') {
        this.cleanupEmptyDirectories(child);
        if (!child.children || child.children.size === 0) {
          toDelete.push(name);
        }
      }
    }

    toDelete.forEach(name => node.children!.delete(name));
  }

  /**
   * Get file structure tree
   */
  getFileTree(): FileTreeNode {
    return this.fileTree;
  }

  /**
   * Get file structure as a formatted string (tree view)
   */
  getFileTreeString(): string {
    const lines: string[] = [];

    const traverse = (node: FileTreeNode, prefix: string, isLast: boolean) => {
      if (node.name) {
        const connector = isLast ? '└── ' : '├── ';
        const icon = node.type === 'directory' ? '📁' : '📄';
        lines.push(`${prefix}${connector}${icon} ${node.name}`);
      }

      if (node.children && node.children.size > 0) {
        const children = Array.from(node.children.values());
        const newPrefix = node.name ? (isLast ? prefix + '    ' : prefix + '│   ') : prefix;

        children.forEach((child, index) => {
          const isLastChild = index === children.length - 1;
          traverse(child, newPrefix, isLastChild);
        });
      }
    };

    traverse(this.fileTree, '', true);
    return lines.join('\n');
  }

  /**
   * Get all files in a directory
   */
  getFilesInDirectory(dirPath: string): CodeDataInterface[] {
    const result: CodeDataInterface[] = [];
    const normalizedPath = dirPath.replace(/\\/g, '/').replace(/\/$/, '');

    for (const [fullPath, fileContent] of this.codeFiles) {
      const fileDir = fullPath.substring(0, fullPath.lastIndexOf('/')) || '';
      if (fileDir === normalizedPath || (normalizedPath === '' && !fullPath.includes('/'))) {
        result.push({
          filePath: fileContent.filePath,
          fileName: fileContent.fileName,
          code: fileContent.lines.join('\n')
        });
      }
    }

    return result;
  }

  /**
   * Check if a directory exists
   */
  directoryExists(dirPath: string): boolean {
    const normalizedPath = dirPath.replace(/\\/g, '/').replace(/\/$/, '');
    const parts = normalizedPath.split('/').filter(p => p);
    let current = this.fileTree;

    for (const part of parts) {
      if (!current.children || !current.children.has(part)) {
        return false;
      }
      current = current.children.get(part)!;
      if (current.type === 'file') {
        return false;
      }
    }

    return true;
  }

  /**
   * Get full path from filePath and fileName
   */
  private getFullPath(filePath: string, fileName: string): string {
    // Normalize paths
    let dirPath = filePath.replace(/\\/g, '/');
    const normalizedFileName = fileName.replace(/\\/g, '/');

    // If filePath ends with fileName, strip it to get directory
    if (dirPath.endsWith(`/${normalizedFileName}`)) {
      dirPath = dirPath.substring(0, dirPath.lastIndexOf(`/${normalizedFileName}`));
    } else if (dirPath === normalizedFileName) {
      dirPath = '';
    }

    // Remove trailing separator
    if (dirPath.endsWith('/')) {
      dirPath = dirPath.slice(0, -1);
    }

    return dirPath ? `${dirPath}/${normalizedFileName}` : normalizedFileName;
  }

  // ==========================================
  // File Operations
  // ==========================================

  /**
   * Get a code file by path
   */
  getCodeFile(filePath: string, fileName?: string): CodeDataInterface | undefined {
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    const file = this.codeFiles.get(fullPath);
    if (!file) return undefined;

    return {
      filePath: file.filePath,
      fileName: file.fileName,
      code: file.lines.join('\n')
    };
  }

  /**
   * Get all code files
   */
  getAllCodeFiles(): CodeDataInterface[] {
    const result: CodeDataInterface[] = [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const [_, file] of this.codeFiles) {

      result.push({
        filePath: file.filePath,
        fileName: file.fileName,
        code: file.lines.join('\n')
      });
    }

    // Debug: Log directory tree from codeManagingTool
    // logM.log(`\n🗂️  [CodeManagingTool] getAllCodeFiles() returning ${result.length} files:`);
    const tree: { [key: string]: string[] } = {};
    result.forEach((file) => {
      const folder = file.filePath === '' ? '(root)' : file.filePath;
      if (!tree[folder]) {
        tree[folder] = [];
      }
      tree[folder].push(file.fileName);
    });
    Object.keys(tree).sort().forEach((folder) => {
      logM.log(`   📂 ${folder}/ (${tree[folder].length} files)`);
      tree[folder].forEach((fileName) => {
        logM.log(`      📄 ${fileName}`);
      });
    });

    return result;
  }

  /**
   * Get modified files only
   */
  getModifiedFiles(): CodeDataInterface[] {
    const result: CodeDataInterface[] = [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const [_, file] of this.codeFiles) {
      const currentCode = file.lines.join('\n');
      if (currentCode !== file.original) {
        result.push({
          filePath: file.filePath,
          fileName: file.fileName,
          code: currentCode
        });
      }
    }
    return result;
  }

  /**
   * Add or update multiple files in bulk
   * This is useful for merging AI-generated files with existing files
   */
  addOrUpdateFiles(files: CodeDataInterface[]): void {
    // Debug: Log files being added
    const rootFiles = files.filter(f => {
      const standardized = PathStandardizer.standardizeCRUDFile(f);
      return standardized.filePath === '';
    });
    if (rootFiles.length > 0) {
      logM.log(`\n➕ [CodeManagingTool] addOrUpdateFiles() - Adding ${rootFiles.length} root files:`);
      rootFiles.forEach(f => {
        const standardized = PathStandardizer.standardizeCRUDFile(f);
        logM.log(`   - ${standardized.fileName} (filePath: "${standardized.filePath}")`);
      });
    }

    files.forEach((codeFile) => {
      // Standardize file paths (normalizes "/" to "" for root files)
      const standardizedFile = PathStandardizer.standardizeCRUDFile(codeFile);
      const fullPath = this.getFullPath(standardizedFile.filePath, standardizedFile.fileName);

      // Debug: Log fullPath for root files
      if (standardizedFile.filePath === '') {
        logM.log(`   🔍 Root file "${standardizedFile.fileName}" -> fullPath: "${fullPath}"`);
      }

      const existingFile = this.codeFiles.get(fullPath);

      if (existingFile) {
        // Update existing file
        existingFile.lines = standardizedFile.code.split('\n');
        existingFile.filePath = standardizedFile.filePath;
        existingFile.fileName = standardizedFile.fileName;
        // Keep original if it was empty, otherwise preserve it
        if (!existingFile.original) {
          existingFile.original = standardizedFile.code;
        }
        // Mark as changed
        this.markFileAsChanged(fullPath);
      } else {
        // Create new file
        const fileContent: FileContent = {
          filePath: standardizedFile.filePath,
          fileName: standardizedFile.fileName,
          lines: standardizedFile.code.split('\n'),
          original: standardizedFile.code
        };
        this.codeFiles.set(fullPath, fileContent);
        this.addFileToTree(fullPath, fileContent);
        // Mark as changed (new file)
        this.markFileAsChanged(fullPath);
      }
    });
    logM.info(`[CodeManagingTool] Added/updated ${files.length} files`);
  }

  /**
   * Create a new code file
   */
  createCodeFile(filePath: string, fileName?: string): void {
    let fullPath: string;
    let dirPath: string;
    let file: string;

    if (fileName) {
      fullPath = this.getFullPath(filePath, fileName);
      dirPath = filePath;
      file = fileName;
    } else {
      // Assume filePath contains full path
      const parts = filePath.split('/');
      file = parts.pop() || '';
      dirPath = parts.join('/');
      fullPath = filePath;
    }

    if (!this.codeFiles.has(fullPath)) {
      const fileContent: FileContent = {
        filePath: dirPath,
        fileName: file,
        lines: [],
        original: ''
      };
      this.codeFiles.set(fullPath, fileContent);
      this.addFileToTree(fullPath, fileContent);
      this.markFileAsChanged(fullPath);
      logM.info(`[CodeManagingTool] Created file: ${fullPath}`);
    }
  }

  /**
   * Delete a code file
   */
  deleteCodeFile(filePath: string, fileName?: string): boolean {
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    const deleted = this.codeFiles.delete(fullPath);
    if (deleted) {
      this.removeFileFromTree(fullPath);
      logM.info(`[CodeManagingTool] Deleted file: ${fullPath}`);
    }
    return deleted;
  }

  /**
   * Check if a file exists
   */
  fileExists(filePath: string, fileName?: string): boolean {
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    return this.codeFiles.has(fullPath);
  }

  // ==========================================
  // Line-based Operations
  // ==========================================

  /**
   * Get code in a specific line range (1-indexed)
   */
  getCodeInRange(filePath: string, startLine: number, endLine: number, fileName?: string): string {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    if (startLine < 1 || endLine > file.lines.length || startLine > endLine) {
      throw new Error(`Invalid line range: ${startLine}-${endLine} (file has ${file.lines.length} lines)`);
    }

    return file.lines.slice(startLine - 1, endLine).join('\n');
  }

  /**
   * Insert code at a specific line (1-indexed)
   */
  insertCodeAtLine(filePath: string, line: number, content: string, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    if (line < 1 || line > file.lines.length + 1) {
      throw new Error(`Invalid line: ${line} (file has ${file.lines.length} lines)`);
    }

    const newLines = content.split('\n');
    file.lines.splice(line - 1, 0, ...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Inserted ${newLines.length} lines at line ${line}`);
  }

  /**
   * Replace code at a specific line (1-indexed)
   */
  replaceCodeAtLine(filePath: string, line: number, content: string, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    if (line < 1 || line > file.lines.length) {
      throw new Error(`Invalid line: ${line} (file has ${file.lines.length} lines)`);
    }

    const newLines = content.split('\n');
    file.lines.splice(line - 1, 1, ...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Replaced line ${line} with ${newLines.length} lines`);
  }

  /**
   * Delete code at a specific line (1-indexed)
   */
  deleteCodeAtLine(filePath: string, line: number, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    if (line < 1 || line > file.lines.length) {
      throw new Error(`Invalid line: ${line} (file has ${file.lines.length} lines)`);
    }

    file.lines.splice(line - 1, 1);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Deleted line ${line}`);
  }

  /**
   * Replace code in a range of lines (1-indexed)
   */
  replaceLines(filePath: string, fromLine: number, toLine: number, content: string, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    const isNewFile = file.lines.length === 0;
    if (fromLine < 1 || (!isNewFile && toLine > file.lines.length) || fromLine > toLine) {
      throw new Error(`Invalid line range: ${fromLine}-${toLine} (file has ${file.lines.length} lines)`);
    }

    const newLines = this.stripPlaceholderMarkers(content).split('\n');
    file.lines.splice(fromLine - 1, toLine - fromLine + 1, ...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Replaced lines ${fromLine}-${toLine} with ${newLines.length} lines`);
  }

  /**
   * Edit code in a range (1-indexed)
   */
  editCodeInRange(
    filePath: string,
    startLine: number,
    endLine: number,
    content: string,
    fileName?: string
  ): void {
    this.replaceLines(filePath, startLine, endLine, content, fileName);
  }

  /**
   * Delete code in a range (1-indexed)
   */
  deleteCodeInRange(
    filePath: string,
    startLine: number,
    endLine: number,
    fileName?: string
  ): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    if (startLine < 1 || endLine > file.lines.length || startLine > endLine) {
      throw new Error(`Invalid line range: ${startLine}-${endLine} (file has ${file.lines.length} lines)`);
    }

    file.lines.splice(startLine - 1, endLine - startLine + 1);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Deleted lines ${startLine}-${endLine}`);
  }

  /**
   * Append code to end of file
   */
  appendToFile(filePath: string, content: string, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    const newLines = content.split('\n');
    file.lines.push(...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Appended ${newLines.length} lines to file`);
  }

  /**
   * Prepend code to beginning of file
   */
  prependToFile(filePath: string, content: string, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    const newLines = content.split('\n');
    file.lines.unshift(...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Prepended ${newLines.length} lines to file`);
  }

  // ==========================================
  // Pattern-based Operations (Regex)
  // ==========================================

  /**
   * Find all lines matching a regex pattern
   */
  findPattern(filePath: string, pattern: string, fileName?: string): Array<{ line: number; content: string; match: RegExpMatchArray }> {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    const regex = new RegExp(pattern);
    const results: Array<{ line: number; content: string; match: RegExpMatchArray }> = [];

    for (let i = 0; i < file.lines.length; i++) {
      const match = file.lines[i].match(regex);
      if (match) {
        results.push({
          line: i + 1, // 1-indexed
          content: file.lines[i],
          match: match
        });
      }
    }

    return results;
  }

  /**
   * Find first occurrence of a pattern
   */
  findFirstMatch(filePath: string, pattern: string, fileName?: string): { line: number; content: string; match: RegExpMatchArray } | null {
    const matches = this.findPattern(filePath, pattern, fileName);
    return matches.length > 0 ? matches[0] : null;
  }

  /**
   * Insert code after a pattern match
   */
  insertAfterMatch(
    filePath: string,
    pattern: string,
    content: string,
    occurrence: number = 1,
    offsetLines: number = 0,
    fileName?: string
  ): { success: boolean; line?: number; error?: string } {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      return { success: false, error: `Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}` };
    }

    const regex = new RegExp(pattern);
    let matchCount = 0;
    let matchLine = -1;

    for (let i = 0; i < file.lines.length; i++) {
      if (regex.test(file.lines[i])) {
        matchCount++;
        if (matchCount === occurrence) {
          matchLine = i;
          break;
        }
      }
    }

    if (matchLine === -1) {
      return { success: false, error: `Pattern not found: ${pattern} (occurrence ${occurrence})` };
    }

    const insertLine = matchLine + 1 + offsetLines;
    const newLines = content.split('\n');
    file.lines.splice(insertLine, 0, ...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);

    logM.debug(`[CodeManagingTool] Inserted ${newLines.length} lines after pattern match at line ${matchLine + 1}`);
    return { success: true, line: insertLine + 1 };
  }

  /**
   * Insert code before a pattern match
   */
  insertBeforeMatch(
    filePath: string,
    pattern: string,
    content: string,
    occurrence: number = 1,
    fileName?: string
  ): { success: boolean; line?: number; error?: string } {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      return { success: false, error: `Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}` };
    }

    const regex = new RegExp(pattern);
    let matchCount = 0;
    let matchLine = -1;

    for (let i = 0; i < file.lines.length; i++) {
      if (regex.test(file.lines[i])) {
        matchCount++;
        if (matchCount === occurrence) {
          matchLine = i;
          break;
        }
      }
    }

    if (matchLine === -1) {
      return { success: false, error: `Pattern not found: ${pattern} (occurrence ${occurrence})` };
    }

    const newLines = content.split('\n');
    file.lines.splice(matchLine, 0, ...newLines);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);

    logM.debug(`[CodeManagingTool] Inserted ${newLines.length} lines before pattern match at line ${matchLine + 1}`);
    return { success: true, line: matchLine + 1 };
  }

  /**
   * Replace all occurrences of a pattern in a file
   */
  replacePattern(
    filePath: string,
    pattern: string,
    replacement: string | ((match: RegExpMatchArray, line: number) => string),
    fileName?: string
  ): number {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    const regex = new RegExp(pattern, 'g');
    let replaceCount = 0;

    for (let i = 0; i < file.lines.length; i++) {
      const line = file.lines[i];
      if (regex.test(line)) {
        // Reset regex for next iteration
        regex.lastIndex = 0;

        if (typeof replacement === 'string') {
          file.lines[i] = line.replace(regex, replacement);
        } else {
          const match = line.match(regex);
          if (match) {
            file.lines[i] = line.replace(regex, () => {
              const fullMatch = line.match(new RegExp(pattern))!;
              return replacement(fullMatch, i + 1);
            });
          }
        }
        replaceCount++;
      }
    }

    if (replaceCount > 0) {
      const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
      this.markFileAsChanged(fullPath);
    }
    logM.debug(`[CodeManagingTool] Replaced ${replaceCount} occurrences of pattern`);
    return replaceCount;
  }

  /**
   * Replace a specific occurrence of a pattern
   */
  replacePatternOccurrence(
    filePath: string,
    pattern: string,
    replacement: string,
    occurrence: number = 1,
    fileName?: string
  ): { success: boolean; line?: number; error?: string } {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      return { success: false, error: `Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}` };
    }

    const regex = new RegExp(pattern);
    let matchCount = 0;
    let matchLine = -1;

    for (let i = 0; i < file.lines.length; i++) {
      if (regex.test(file.lines[i])) {
        matchCount++;
        if (matchCount === occurrence) {
          matchLine = i;
          break;
        }
      }
    }

    if (matchLine === -1) {
      return { success: false, error: `Pattern not found: ${pattern} (occurrence ${occurrence})` };
    }

    file.lines[matchLine] = file.lines[matchLine].replace(regex, replacement);
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Replaced pattern at line ${matchLine + 1}`);
    return { success: true, line: matchLine + 1 };
  }

  // ==========================================
  // Content Operations
  // ==========================================

  /**
   * Check if content exists in file
   */
  contentExists(filePath: string, content: string, fileName?: string): boolean {
    const file = this.getFileContent(filePath, fileName);
    if (!file) return false;

    const fileContent = file.lines.join('\n');
    const normalizedContent = content.trim();
    return fileContent.includes(normalizedContent);
  }

  /**
   * Get full file content as string
   */
  getFileContentString(filePath: string, fileName?: string): string {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }
    return file.lines.join('\n');
  }

  /**
   * Set full file content
   */
  setFileContent(filePath: string, content: string, fileName?: string): void {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }
    file.lines = content.split('\n');
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    this.markFileAsChanged(fullPath);
    logM.debug(`[CodeManagingTool] Set file content (${file.lines.length} lines)`);
  }

  /**
   * Get line count
   */
  getLineCount(filePath: string, fileName?: string): number {
    const file = this.getFileContent(filePath, fileName);
    if (!file) return 0;
    return file.lines.length;
  }

  // ==========================================
  // Import Management
  // ==========================================

  /**
   * Deduplicate imports in a file
   */
  deduplicateImports(filePath: string, fileName?: string): number {
    const file = this.getFileContent(filePath, fileName);
    if (!file) {
      throw new Error(`Code file not found: ${filePath}${fileName ? `/${fileName}` : ''}`);
    }

    const seen = new Set<string>();
    const importLines: string[] = [];
    const otherLines: string[] = [];
    let inImportBlock = false;
    let removedCount = 0;

    for (const line of file.lines) {
      const trimmed = line.trim();
      const isImport = trimmed.startsWith('import ') || trimmed.startsWith('from ');

      if (isImport) {
        inImportBlock = true;
        const normalized = trimmed.replace(/\s+/g, ' ');
        if (!seen.has(normalized)) {
          seen.add(normalized);
          importLines.push(line);
        } else {
          removedCount++;
        }
      } else {
        if (inImportBlock && trimmed === '') {
          // Keep empty line after imports
          importLines.push(line);
        } else {
          inImportBlock = false;
          otherLines.push(line);
        }
      }
    }

    file.lines = [...importLines, ...otherLines];
    logM.debug(`[CodeManagingTool] Removed ${removedCount} duplicate imports`);
    return removedCount;
  }

  // ==========================================
  // Internal Helpers
  // ==========================================

  /**
   * Get file content object (internal)
   */
  getFileContent(filePath: string, fileName?: string): FileContent | undefined {
    const fullPath = fileName ? this.getFullPath(filePath, fileName) : filePath;
    return this.codeFiles.get(fullPath);
  }

  /**
   * Strip placeholder markers from code
   * Removes placeholder comments but preserves actual implementation
   */
  private stripPlaceholderMarkers(code: string): string {
    const lines = code.split('\n');

    // Check if this is a skeleton (only placeholders, pass, and method signatures)
    const hasActualImplementation = lines.some(line => {
      const trimmed = line.trim();
      if (trimmed === '') return false;
      if (trimmed.match(/^(\/\/|#)\s*__PLACEHOLDER_(START|END)_\w+__\s*$/)) return false;
      if (trimmed.match(/^(\/\/|#)\s*Implementation goes here\s*$/i)) return false;
      if (trimmed === 'pass') return false;
      if (trimmed.startsWith('class ') || trimmed.startsWith('def ') || trimmed.startsWith('async def ')) return false;
      if (trimmed.endsWith(':')) return false;
      if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) return false;
      if (trimmed.match(/^self\.\w+\s*=\s*\w+$/)) return false;
      if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) return false;
      if (trimmed.startsWith('->')) return false;
      return true;
    });

    // If no actual implementation, preserve placeholders
    if (!hasActualImplementation) {
      return code;
    }

    // Strip placeholders
    const filteredLines: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmedLine = line.trim();

      if (trimmedLine.match(/^(\/\/|#)\s*__PLACEHOLDER_(START|END)_\w+__\s*$/)) {
        continue;
      }

      if (trimmedLine.match(/^(\/\/|#)\s*Implementation goes here\s*$/i)) {
        continue;
      }

      if (trimmedLine === 'pass') {
        const hasCodeBefore = filteredLines.some(l => l.trim() !== '' && !l.trim().startsWith('#') && !l.trim().startsWith('//'));
        const hasCodeAfter = lines.slice(i + 1).some(l => {
          const t = l.trim();
          return t !== '' && !t.startsWith('#') && !t.startsWith('//') && t !== 'pass';
        });

        if (hasCodeBefore || hasCodeAfter) {
          continue;
        }
      }

      filteredLines.push(line);
    }

    // Remove trailing empty lines
    while (filteredLines.length > 0 && filteredLines[filteredLines.length - 1].trim() === '') {
      filteredLines.pop();
    }

    return filteredLines.join('\n');
  }
}

// ==========================================
// Internal Types
// ==========================================

interface FileContent {
  filePath: string;
  fileName: string;
  lines: string[];
  original: string;
}
