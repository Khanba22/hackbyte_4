/**
 * CodeIndex - Searchable index for code files
 * Provides fast lookup of files, symbols, and code patterns
 */

import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import { CodeFileType } from '@/interfaces/codeeditingservice/AgentInterfaces';

/**
 * Metadata about a file (lightweight, no content)
 */
export interface FileMetadata {
  id: string; // Full path: `${filePath}/${fileName}`
  fileName: string;
  filePath: string;
  lineCount: number;
  fileType: CodeFileType;
  hasContent: boolean;
  symbols: SymbolInfo[];
  imports: ImportInfo[];
  exports: string[];
}

/**
 * Information about a symbol (class, function, variable)
 */
export interface SymbolInfo {
  name: string;
  type: 'class' | 'function' | 'method' | 'variable' | 'constant' | 'interface' | 'type';
  startLine: number;
  endLine: number;
  signature?: string;
  parent?: string;
}

/**
 * Information about an import statement
 */
export interface ImportInfo {
  line: number;
  statement: string;
  imports: string[];
  from?: string;
  isRelative: boolean;
}

/**
 * Location of a symbol across files
 */
export interface SymbolLocation {
  fileId: string;
  symbol: SymbolInfo;
}

/**
 * Search result from code index
 */
export interface CodeSearchResult {
  fileId: string;
  line: number;
  content: string;
  match: string;
  context: {
    before: string[];
    after: string[];
  };
}

/**
 * CodeIndex - Indexes and provides fast access to code files
 */
export class CodeIndex {
  private byPath: Map<string, FileMetadata> = new Map();
  private byType: Map<CodeFileType, string[]> = new Map();
  private bySymbol: Map<string, SymbolLocation[]> = new Map();
  private fileContents: Map<string, string[]> = new Map(); // Line arrays for searching

  // Statistics
  private stats = {
    totalFiles: 0,
    totalLines: 0,
    totalSymbols: 0,
    indexedAt: new Date(),
  };

  constructor() {
    // Initialize type maps
    const types: CodeFileType[] = ['controller', 'service', 'middleware', 'schema', 'route', 'interface', 'model', 'util', 'config', 'other'];
    types.forEach(t => this.byType.set(t, []));
  }

  /**
   * Index all code files
   */
  indexCodeFiles(codeFiles: CodeDataInterface[]): void {
    this.clear();

    codeFiles.forEach(file => {
      const fileId = this.getFileId(file.filePath, file.fileName);
      const lines = file.code.split('\n');
      const fileType = this.detectFileType(file.fileName, file.filePath, lines);

      // Extract symbols and imports
      const symbols = this.extractSymbols(lines);
      const imports = this.extractImports(lines);
      const exports = this.extractExports(lines);

      // Create metadata
      const metadata: FileMetadata = {
        id: fileId,
        fileName: file.fileName,
        filePath: file.filePath,
        lineCount: lines.length,
        fileType,
        hasContent: lines.length > 0 && file.code.trim().length > 0,
        symbols,
        imports,
        exports,
      };

      // Store metadata
      this.byPath.set(fileId, metadata);

      // Store content for searching
      this.fileContents.set(fileId, lines);

      // Index by type
      const typeList = this.byType.get(fileType) || [];
      typeList.push(fileId);
      this.byType.set(fileType, typeList);

      // Index symbols
      symbols.forEach(symbol => {
        const symbolName = symbol.name.toLowerCase();
        const locations = this.bySymbol.get(symbolName) || [];
        locations.push({ fileId, symbol });
        this.bySymbol.set(symbolName, locations);
        this.stats.totalSymbols++;
      });

      this.stats.totalFiles++;
      this.stats.totalLines += lines.length;
    });

    this.stats.indexedAt = new Date();
  }

  /**
   * Get file ID from path and name
   */
  private getFileId(filePath: string, fileName: string): string {
    const normalizedPath = filePath.replace(/\\/g, '/').replace(/\/$/, '');
    return normalizedPath ? `${normalizedPath}/${fileName}` : fileName;
  }

  /**
   * Clear all indices
   */
  private clear(): void {
    this.byPath.clear();
    this.bySymbol.clear();
    this.fileContents.clear();
    
    const types: CodeFileType[] = ['controller', 'service', 'middleware', 'schema', 'route', 'interface', 'model', 'util', 'config', 'other'];
    types.forEach(t => this.byType.set(t, []));

    this.stats = {
      totalFiles: 0,
      totalLines: 0,
      totalSymbols: 0,
      indexedAt: new Date(),
    };
  }

  /**
   * Detect file type from filename and content
   */
  private detectFileType(fileName: string, filePath: string, lines: string[]): CodeFileType {
    const lowerName = fileName.toLowerCase();
    const lowerPath = filePath.toLowerCase();

    // Check filename patterns
    if (lowerName.includes('controller') || lowerPath.includes('controller')) return 'controller';
    if (lowerName.includes('service') || lowerPath.includes('service')) return 'service';
    if (lowerName.includes('middleware') || lowerPath.includes('middleware')) return 'middleware';
    if (lowerName.includes('route') || lowerPath.includes('route')) return 'route';
    if (lowerName.includes('schema') || lowerPath.includes('schema')) return 'schema';
    if (lowerName.includes('model') || lowerPath.includes('model')) return 'model';
    if (lowerName.includes('interface') || lowerPath.includes('interface')) return 'interface';
    if (lowerName.includes('util') || lowerPath.includes('util')) return 'util';
    if (lowerName.includes('config') || lowerPath.includes('config')) return 'config';

    // Check content patterns
    const content = lines.join('\n');
    if (content.includes('express.Router') || content.includes('@router')) return 'route';
    if (content.includes('extends Service') || content.includes('class') && content.includes('Service')) return 'service';

    return 'other';
  }

  /**
   * Extract symbols from code lines
   */
  private extractSymbols(lines: string[]): SymbolInfo[] {
    const symbols: SymbolInfo[] = [];
    let currentClass: string | undefined;
    let braceDepth = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Track brace depth for class scope
      braceDepth += (line.match(/{/g) || []).length;
      braceDepth -= (line.match(/}/g) || []).length;

      // TypeScript/JavaScript class
      const classMatch = trimmed.match(/^(?:export\s+)?(?:abstract\s+)?class\s+(\w+)/);
      if (classMatch) {
        currentClass = classMatch[1];
        const endLine = this.findBlockEnd(lines, i);
        symbols.push({
          name: classMatch[1],
          type: 'class',
          startLine: i + 1,
          endLine: endLine + 1,
          signature: trimmed.split('{')[0].trim(),
        });
      }

      // TypeScript/JavaScript interface
      const interfaceMatch = trimmed.match(/^(?:export\s+)?interface\s+(\w+)/);
      if (interfaceMatch) {
        const endLine = this.findBlockEnd(lines, i);
        symbols.push({
          name: interfaceMatch[1],
          type: 'interface',
          startLine: i + 1,
          endLine: endLine + 1,
          signature: trimmed.split('{')[0].trim(),
        });
      }

      // TypeScript type alias
      const typeMatch = trimmed.match(/^(?:export\s+)?type\s+(\w+)/);
      if (typeMatch) {
        symbols.push({
          name: typeMatch[1],
          type: 'type',
          startLine: i + 1,
          endLine: i + 1,
          signature: trimmed,
        });
      }

      // Function/Method detection
      const funcMatch = trimmed.match(/^(?:export\s+)?(?:async\s+)?(?:function\s+)?(\w+)\s*(?:<[^>]*>)?\s*\([^)]*\)\s*(?::\s*[^{]+)?\s*{?/);
      if (funcMatch && !classMatch && !interfaceMatch && !trimmed.startsWith('if') && !trimmed.startsWith('for') && !trimmed.startsWith('while')) {
        const endLine = this.findBlockEnd(lines, i);
        symbols.push({
          name: funcMatch[1],
          type: currentClass && braceDepth > 0 ? 'method' : 'function',
          startLine: i + 1,
          endLine: endLine + 1,
          signature: trimmed.split('{')[0].trim(),
          parent: currentClass && braceDepth > 0 ? currentClass : undefined,
        });
      }

      // Arrow function (top-level export)
      const arrowMatch = trimmed.match(/^(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::\s*[^=]+)?\s*=>/);
      if (arrowMatch) {
        const endLine = this.findBlockEnd(lines, i);
        symbols.push({
          name: arrowMatch[1],
          type: 'function',
          startLine: i + 1,
          endLine: endLine + 1,
          signature: trimmed.split('=>')[0].trim() + ' =>',
        });
      }

      // Python class
      const pyClassMatch = trimmed.match(/^class\s+(\w+)/);
      if (pyClassMatch) {
        currentClass = pyClassMatch[1];
        const endLine = this.findPythonBlockEnd(lines, i);
        symbols.push({
          name: pyClassMatch[1],
          type: 'class',
          startLine: i + 1,
          endLine: endLine + 1,
          signature: trimmed.replace(':', ''),
        });
      }

      // Python function/method
      const pyFuncMatch = trimmed.match(/^(?:async\s+)?def\s+(\w+)\s*\(/);
      if (pyFuncMatch) {
        const endLine = this.findPythonBlockEnd(lines, i);
        symbols.push({
          name: pyFuncMatch[1],
          type: currentClass ? 'method' : 'function',
          startLine: i + 1,
          endLine: endLine + 1,
          signature: trimmed.replace(':', ''),
          parent: currentClass,
        });
      }

      // Constants
      const constMatch = trimmed.match(/^(?:export\s+)?const\s+([A-Z][A-Z0-9_]+)\s*=/);
      if (constMatch) {
        symbols.push({
          name: constMatch[1],
          type: 'constant',
          startLine: i + 1,
          endLine: i + 1,
          signature: trimmed,
        });
      }

      // Reset class context when we exit the class block
      if (currentClass && braceDepth === 0) {
        currentClass = undefined;
      }
    }

    return symbols;
  }

  /**
   * Find end of a block (brace-based)
   */
  private findBlockEnd(lines: string[], startLine: number): number {
    let braceCount = 0;
    let started = false;

    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i];
      for (const char of line) {
        if (char === '{') {
          braceCount++;
          started = true;
        } else if (char === '}') {
          braceCount--;
          if (started && braceCount === 0) {
            return i;
          }
        }
      }
    }

    return startLine;
  }

  /**
   * Find end of a Python block (indentation-based)
   */
  private findPythonBlockEnd(lines: string[], startLine: number): number {
    const startIndent = lines[startLine].search(/\S/);
    
    for (let i = startLine + 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim() === '') continue;
      
      const indent = line.search(/\S/);
      if (indent <= startIndent) {
        return i - 1;
      }
    }

    return lines.length - 1;
  }

  /**
   * Extract imports from code lines
   */
  private extractImports(lines: string[]): ImportInfo[] {
    const imports: ImportInfo[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // TypeScript/JavaScript imports
      const tsImportMatch = trimmed.match(/^import\s+(?:{([^}]+)}|(\w+))\s+from\s+['"]([^'"]+)['"]/);
      if (tsImportMatch) {
        const importedNames = tsImportMatch[1] 
          ? tsImportMatch[1].split(',').map(s => s.trim().split(' as ')[0].trim())
          : [tsImportMatch[2]];
        imports.push({
          line: i + 1,
          statement: trimmed,
          imports: importedNames.filter(Boolean),
          from: tsImportMatch[3],
          isRelative: tsImportMatch[3].startsWith('.') || tsImportMatch[3].startsWith('@/'),
        });
      }

      // Python imports
      const pyFromImportMatch = trimmed.match(/^from\s+(\S+)\s+import\s+(.+)/);
      if (pyFromImportMatch) {
        imports.push({
          line: i + 1,
          statement: trimmed,
          imports: pyFromImportMatch[2].split(',').map(s => s.trim().split(' as ')[0].trim()),
          from: pyFromImportMatch[1],
          isRelative: pyFromImportMatch[1].startsWith('.'),
        });
      }

      const pyImportMatch = trimmed.match(/^import\s+(.+)/);
      if (pyImportMatch && !pyFromImportMatch) {
        imports.push({
          line: i + 1,
          statement: trimmed,
          imports: pyImportMatch[1].split(',').map(s => s.trim().split(' as ')[0].trim()),
          isRelative: false,
        });
      }
    }

    return imports;
  }

  /**
   * Extract exports from code lines
   */
  private extractExports(lines: string[]): string[] {
    const exports: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      // TypeScript/JavaScript exports
      const exportMatch = trimmed.match(/^export\s+(?:default\s+)?(?:class|function|const|let|interface|type)\s+(\w+)/);
      if (exportMatch) {
        exports.push(exportMatch[1]);
      }

      const namedExportMatch = trimmed.match(/^export\s+{([^}]+)}/);
      if (namedExportMatch) {
        namedExportMatch[1].split(',').forEach(name => {
          exports.push(name.trim().split(' as ')[0].trim());
        });
      }
    }

    return exports;
  }

  // ==========================================
  // Query Methods
  // ==========================================

  /**
   * Get file metadata by path
   */
  getFileMetadata(fileId: string): FileMetadata | undefined {
    return this.byPath.get(fileId);
  }

  /**
   * Get all file IDs
   */
  getAllFileIds(): string[] {
    return Array.from(this.byPath.keys());
  }

  /**
   * Get files by type
   */
  getFilesByType(type: CodeFileType): string[] {
    return this.byType.get(type) || [];
  }

  /**
   * Find symbol locations by name
   */
  findSymbol(name: string): SymbolLocation[] {
    return this.bySymbol.get(name.toLowerCase()) || [];
  }

  /**
   * Get file content lines
   */
  getFileLines(fileId: string): string[] | undefined {
    return this.fileContents.get(fileId);
  }

  /**
   * Get file content in a line range (1-indexed)
   */
  getFileContentRange(fileId: string, startLine: number, endLine: number): string | undefined {
    const lines = this.fileContents.get(fileId);
    if (!lines) return undefined;

    const start = Math.max(0, startLine - 1);
    const end = Math.min(lines.length, endLine);
    return lines.slice(start, end).join('\n');
  }

  /**
   * Search code with regex
   */
  searchCode(pattern: string, options?: { fileId?: string; contextLines?: number; maxResults?: number }): CodeSearchResult[] {
    const results: CodeSearchResult[] = [];
    const regex = new RegExp(pattern, 'gi');
    const contextLines = options?.contextLines ?? 3;
    const maxResults = options?.maxResults ?? 50;

    const filesToSearch = options?.fileId 
      ? [options.fileId]
      : Array.from(this.fileContents.keys());

    for (const fileId of filesToSearch) {
      if (results.length >= maxResults) break;

      const lines = this.fileContents.get(fileId);
      if (!lines) continue;

      for (let i = 0; i < lines.length; i++) {
        if (results.length >= maxResults) break;

        const line = lines[i];
        const match = line.match(regex);
        if (match) {
          results.push({
            fileId,
            line: i + 1,
            content: line,
            match: match[0],
            context: {
              before: lines.slice(Math.max(0, i - contextLines), i),
              after: lines.slice(i + 1, Math.min(lines.length, i + 1 + contextLines)),
            },
          });
        }
      }
    }

    return results;
  }

  /**
   * Get index statistics
   */
  getStats(): {
    totalFiles: number;
    totalLines: number;
    totalSymbols: number;
    indexedAt: Date;
  } {
    return { ...this.stats };
  }

  /**
   * Get a compact summary of all files (for system prompt context)
   */
  getCompactSummary(): string {
    const lines: string[] = ['=== Code Index Summary ==='];
    lines.push(`Total Files: ${this.stats.totalFiles}`);
    lines.push(`Total Lines: ${this.stats.totalLines}`);
    lines.push(`Total Symbols: ${this.stats.totalSymbols}`);
    lines.push('');

    // Group by file type
    const types: CodeFileType[] = ['controller', 'service', 'middleware', 'route', 'model', 'schema', 'interface', 'util', 'config', 'other'];
    types.forEach(type => {
      const files = this.byType.get(type) || [];
      if (files.length > 0) {
        lines.push(`[${type.toUpperCase()}] (${files.length} files):`);
        files.slice(0, 10).forEach(fileId => {
          const meta = this.byPath.get(fileId);
          if (meta) {
            lines.push(`  - ${fileId} (${meta.lineCount} lines, ${meta.symbols.length} symbols)`);
          }
        });
        if (files.length > 10) {
          lines.push(`  ... and ${files.length - 10} more`);
        }
      }
    });

    return lines.join('\n');
  }

  /**
   * Get file outline (structure without full content)
   */
  getFileOutline(fileId: string): string | undefined {
    const metadata = this.byPath.get(fileId);
    if (!metadata) return undefined;

    const lines: string[] = [`=== File: ${fileId} ===`];
    lines.push(`Lines: ${metadata.lineCount}`);
    lines.push(`Type: ${metadata.fileType}`);
    lines.push('');

    if (metadata.imports.length > 0) {
      lines.push('Imports:');
      metadata.imports.forEach(imp => {
        lines.push(`  L${imp.line}: ${imp.statement}`);
      });
      lines.push('');
    }

    if (metadata.symbols.length > 0) {
      lines.push('Symbols:');
      metadata.symbols.forEach(sym => {
        const parent = sym.parent ? ` (in ${sym.parent})` : '';
        lines.push(`  L${sym.startLine}-${sym.endLine}: ${sym.type} ${sym.name}${parent}`);
        if (sym.signature) {
          lines.push(`    ${sym.signature}`);
        }
      });
      lines.push('');
    }

    if (metadata.exports.length > 0) {
      lines.push(`Exports: ${metadata.exports.join(', ')}`);
    }

    return lines.join('\n');
  }
}

export default CodeIndex;

