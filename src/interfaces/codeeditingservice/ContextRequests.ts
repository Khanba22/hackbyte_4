/**
 * Context Request Interfaces
 * Defines how the AI can request additional context before making edits
 * 
 * The AI must be able to request:
 * - Line ranges
 * - Regex matches with surrounding context
 * - Symbol definitions
 * - Import blocks
 * - File/class outlines
 */

// ==========================================
// Context Request Types
// ==========================================

export type ContextRequestType =
  | 'folder_structure' // Get folder/file structure (USE FIRST!)
  | 'file_exists'     // Check if a file exists
  | 'line_range'     // Get specific lines from a file
  | 'regex'          // Search with regex and get context
  | 'symbol'         // Get symbol definition (class, function, etc.)
  | 'import_block'   // Get all imports in a file
  | 'class_outline'  // Get class structure (methods, properties)
  | 'file_outline'   // Get full file structure
  | 'dependency'     // Get what this file imports/depends on
  | 'entity_lookup'; // Find entities by name/type across codebase

// ==========================================
// Context Request
// ==========================================

export interface ContextRequest {
  /** Unique ID for tracking this request */
  requestId?: string;

  /** Type of context being requested */
  type: ContextRequestType;

  /** Target file path (for file-specific requests) */
  filePath?: string;

  /** Target directory (for folder_structure requests) */
  directory?: string;

  // --- For line_range requests ---

  /** Starting line (1-indexed) */
  startLine?: number;

  /** Ending line (1-indexed) */
  endLine?: number;

  // --- For regex requests ---

  /** Regex pattern to search for */
  pattern?: string;

  /** Number of lines to include before/after match */
  contextLines?: number;

  /** Maximum number of matches to return */
  maxMatches?: number;

  // --- For symbol requests ---

  /** Name of the symbol to find */
  symbolName?: string;

  /** Include method bodies (not just signatures) */
  includeBody?: boolean;

  /** Include methods of a class */
  includeMethods?: boolean;

  // --- For entity_lookup requests ---

  /** Type of entity to look for (service, model, etc.) */
  entityType?: string;

  /** Name of the entity */
  entityName?: string;

  /** Keywords or regex to refine search */
  searchCode?: string;
}

// ==========================================
// Context Response
// ==========================================

export interface ContextResponse {
  /** ID matching the request */
  requestId: string;

  /** Type of context returned */
  type: ContextRequestType;

  /** File path this context is from */
  filePath: string;

  /** Whether the request was successful */
  success: boolean;

  /** Error message if failed */
  error?: string;

  /** Raw content (for line_range) */
  content?: string;

  /** Line numbers of returned content */
  lineNumbers?: {
    start: number;
    end: number;
  };

  /** Regex matches (for regex requests) */
  matches?: RegexMatch[];

  /** Symbol information (for symbol/outline requests) */
  symbols?: SymbolInfo[];

  /** Import information (for import_block requests) */
  imports?: ImportInfo[];

  /** File outline (for file_outline requests) */
  outline?: FileOutline;

  /** Found entities (for entity_lookup) */
  entities?: any[]; // Using any[] to avoid circular dependency with CodeDataInterface, or import it if possible

  /** Pagination info */
  pagination?: {
    total: number;
    page: number;
    pageSize: number;
  };
}

// ==========================================
// Supporting Types
// ==========================================

export interface RegexMatch {
  /** Line number where match was found */
  line: number;

  /** The full line content */
  content: string;

  /** The matched substring */
  match: string;

  /** Surrounding context */
  context: {
    before: LineWithNumber[];
    after: LineWithNumber[];
  };
}

export interface LineWithNumber {
  lineNumber: number;
  content: string;
}

export interface SymbolInfo {
  /** Symbol name */
  name: string;

  /** Symbol type */
  type: 'class' | 'function' | 'method' | 'variable' | 'constant' | 'import';

  /** Starting line */
  startLine: number;

  /** Ending line */
  endLine: number;

  /** Full signature (for functions/methods) */
  signature?: string;

  /** Parent symbol (for nested items, e.g., method inside class) */
  parent?: string;

  /** Decorators applied (for Python) */
  decorators?: string[];

  /** Method/property children (for classes) */
  children?: SymbolInfo[];
}

export interface ImportInfo {
  /** Line number of the import */
  line: number;

  /** Full import statement */
  statement: string;

  /** What is being imported */
  imports: string[];

  /** Where it's imported from */
  from?: string;

  /** Is it a relative import */
  isRelative?: boolean;
}

export interface FileOutline {
  /** File path */
  filePath: string;

  /** Total lines in file */
  totalLines: number;

  /** Import section */
  imports: {
    startLine: number;
    endLine: number;
    items: ImportInfo[];
  };

  /** Top-level symbols (classes, functions, constants) */
  symbols: SymbolInfo[];

  /** File-level comments/docstrings */
  docstring?: {
    startLine: number;
    endLine: number;
    content: string;
  };
}

// ==========================================
// Factory Functions
// ==========================================

/**
 * Create a line range context request
 */
export function createLineRangeRequest(
  filePath: string,
  startLine: number,
  endLine: number
): ContextRequest {
  return {
    type: 'line_range',
    filePath,
    startLine,
    endLine
  };
}

/**
 * Create a regex context request
 */
export function createRegexRequest(
  filePath: string,
  pattern: string,
  contextLines: number = 10
): ContextRequest {
  return {
    type: 'regex',
    filePath,
    pattern,
    contextLines
  };
}

/**
 * Create a symbol lookup request
 */
export function createSymbolRequest(
  filePath: string,
  symbolName: string,
  includeBody: boolean = true
): ContextRequest {
  return {
    type: 'symbol',
    filePath,
    symbolName,
    includeBody
  };
}

/**
 * Create an import block request
 */
export function createImportBlockRequest(filePath: string): ContextRequest {
  return {
    type: 'import_block',
    filePath
  };
}

/**
 * Create a file outline request
 */
export function createFileOutlineRequest(filePath: string): ContextRequest {
  return {
    type: 'file_outline',
    filePath
  };
}

/**
 * Create a class outline request
 */
export function createClassOutlineRequest(
  filePath: string,
  className: string
): ContextRequest {
  return {
    type: 'class_outline',
    filePath,
    symbolName: className,
    includeMethods: true
  };
}
