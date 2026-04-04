/**
 * ContextIndexer - Pre-indexes both context sources at initialization
 * Provides a unified interface for accessing payload and code context
 */

import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import { BackendState } from '@/interfaces/codeeditingservice/ConfigInterfaces';
import { MetaDataInterface, Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { PayloadIndex, EntitySummary, PayloadSearchResult } from './PayloadIndex';
import { CodeIndex, FileMetadata, SymbolLocation, CodeSearchResult } from './CodeIndex';
import { logM } from '@/managers/LogManager';

/**
 * Combined search result from both indices
 */
export interface UnifiedSearchResult {
  type: 'entity' | 'code';
  entityResult?: PayloadSearchResult;
  codeResult?: CodeSearchResult;
  relevanceScore: number;
}

/**
 * Context summary for a specific task
 */
export interface TaskContext {
  // Entity information
  entity: EntitySummary;
  entityDetails: unknown;
  
  // Related entities
  dependencies: EntitySummary[];
  dependents: EntitySummary[];
  
  // Related code files
  relatedFiles: FileMetadata[];
  existingImplementation?: {
    fileId: string;
    content: string;
    symbols: SymbolLocation[];
  };
}

/**
 * ContextIndexer - Main class for managing dual context sources
 */
export class ContextIndexer {
  private payloadIndex: PayloadIndex;
  private codeIndex: CodeIndex;
  private metadata: MetaDataInterface | undefined;
  private models: unknown[] | undefined;
  private initialized: boolean = false;

  constructor() {
    this.payloadIndex = new PayloadIndex();
    this.codeIndex = new CodeIndex();
  }

  /**
   * Initialize both indices from source data
   */
  initialize(backendState: BackendState | undefined, codeFiles: CodeDataInterface[], metadata?: MetaDataInterface, models?: unknown[]): void {
    const startTime = Date.now();
    logM.info('[ContextIndexer] Initializing context indices...');

    // Store metadata and models
    this.metadata = metadata;
    this.models = models;

    if (metadata) {
      logM.info(`[ContextIndexer] Metadata stored: runtime=${metadata.runtime}, database=${metadata.databaseType}`);
    }

    // Index payload
    if (backendState) {
      this.payloadIndex.indexBackendState(backendState);
      const payloadStats = this.payloadIndex.getStats();
      logM.info(`[ContextIndexer] Payload indexed: ${payloadStats.totalEntities} entities`);
    } else {
      logM.warn('[ContextIndexer] No backendState provided, payload index will be empty');
    }

    // Index code files
    this.codeIndex.indexCodeFiles(codeFiles);
    const codeStats = this.codeIndex.getStats();
    logM.info(`[ContextIndexer] Code indexed: ${codeStats.totalFiles} files, ${codeStats.totalLines} lines, ${codeStats.totalSymbols} symbols`);

    this.initialized = true;
    const duration = Date.now() - startTime;
    logM.success(`[ContextIndexer] Initialization complete in ${duration}ms`);
  }

  /**
   * Check if indexer is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  // ==========================================
  // Project Metadata Accessors
  // ==========================================

  /**
   * Get project metadata
   */
  getMetadata(): MetaDataInterface | undefined {
    return this.metadata;
  }

  /**
   * Get runtime environment from metadata
   */
  getRuntime(): Runtime {
    return this.metadata?.runtime || Runtime.NODEJS;
  }

  /**
   * Get model definitions
   */
  getModels(): unknown[] {
    return this.models || [];
  }

  /**
   * Get project metadata summary for AI context
   */
  getProjectMetadataSummary(): string {
    if (!this.metadata) {
      return 'No project metadata available.';
    }

    const lines: string[] = ['=== Project Metadata ==='];
    lines.push(`Runtime: ${this.metadata.runtime || 'nodejs'}`);
    lines.push(`Database: ${this.metadata.databaseType}`);
    lines.push(`Authentication: ${this.metadata.authentication ? 'Enabled' : 'Disabled'}`);
    
    if (this.metadata.authentication && this.metadata.authenticationMethods) {
      const methods: string[] = [];
      if (this.metadata.authenticationMethods.emailPassword) methods.push('Email/Password');
      if (this.metadata.authenticationMethods.googleAuth) methods.push('Google Auth');
      lines.push(`Auth Methods: ${methods.join(', ') || 'None configured'}`);
    }
    
    lines.push(`File Storage: ${this.metadata.fileStorage ? `Enabled (${this.metadata.storageType})` : 'Disabled'}`);
    lines.push(`CORS: ${this.metadata.corsEnabled ? 'Enabled' : 'Disabled'}`);
    lines.push(`Rate Limiter: ${this.metadata.rateLimiterEnabled ? 'Enabled' : 'Disabled'}`);
    lines.push(`WebSocket: ${this.metadata.websocketEnabled ? 'Enabled' : 'Disabled'}`);

    if (this.models && this.models.length > 0) {
      lines.push('');
      lines.push(`Models: ${this.models.length} defined`);
    }

    return lines.join('\n');
  }

  // ==========================================
  // Payload Index Accessors
  // ==========================================

  /**
   * Get payload index for direct access
   */
  getPayloadIndex(): PayloadIndex {
    return this.payloadIndex;
  }

  /**
   * Get entity summary by ID
   */
  getEntitySummary(entityId: string): EntitySummary | undefined {
    return this.payloadIndex.getEntitySummary(entityId);
  }

  /**
   * Get full entity details
   */
  getEntityDetails(entityId: string): unknown {
    return this.payloadIndex.getFullEntity(entityId);
  }

  /**
   * Get all entities needing implementation
   */
  getEntitiesNeedingImplementation(): EntitySummary[] {
    return this.payloadIndex.getEntitiesNeedingImplementation();
  }

  // ==========================================
  // Code Index Accessors
  // ==========================================

  /**
   * Get code index for direct access
   */
  getCodeIndex(): CodeIndex {
    return this.codeIndex;
  }

  /**
   * Get file metadata
   */
  getFileMetadata(fileId: string): FileMetadata | undefined {
    return this.codeIndex.getFileMetadata(fileId);
  }

  /**
   * Get file content (full)
   */
  getFileContent(fileId: string): string | undefined {
    const lines = this.codeIndex.getFileLines(fileId);
    return lines?.join('\n');
  }

  /**
   * Get file content in range
   */
  getFileContentRange(fileId: string, startLine: number, endLine: number): string | undefined {
    return this.codeIndex.getFileContentRange(fileId, startLine, endLine);
  }

  /**
   * Get file outline
   */
  getFileOutline(fileId: string): string | undefined {
    return this.codeIndex.getFileOutline(fileId);
  }

  /**
   * Search code with pattern
   */
  searchCode(pattern: string, options?: { fileId?: string; contextLines?: number; maxResults?: number }): CodeSearchResult[] {
    return this.codeIndex.searchCode(pattern, options);
  }

  /**
   * Find symbol by name
   */
  findSymbol(name: string): SymbolLocation[] {
    return this.codeIndex.findSymbol(name);
  }

  // ==========================================
  // Unified Search and Context Building
  // ==========================================

  /**
   * Search both indices
   */
  unifiedSearch(query: string): UnifiedSearchResult[] {
    const results: UnifiedSearchResult[] = [];

    // Search payload
    const entityResults = this.payloadIndex.searchByName(query);
    entityResults.forEach(er => {
      results.push({
        type: 'entity',
        entityResult: er,
        relevanceScore: er.relevanceScore,
      });
    });

    // Search code
    const codeResults = this.codeIndex.searchCode(query, { maxResults: 20 });
    codeResults.forEach(cr => {
      results.push({
        type: 'code',
        codeResult: cr,
        relevanceScore: 0.5, // Base score for code matches
      });
    });

    // Sort by relevance
    return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  /**
   * Build context for a specific task/entity
   */
  buildTaskContext(entityId: string): TaskContext | undefined {
    const entity = this.payloadIndex.getEntitySummary(entityId);
    if (!entity) return undefined;

    const entityDetails = this.payloadIndex.getFullEntity(entityId);

    // Get dependencies
    const dependencies: EntitySummary[] = [];
    entity.dependencies.forEach(depId => {
      const dep = this.payloadIndex.getEntitySummary(depId);
      if (dep) dependencies.push(dep);
    });

    // Get dependents
    const dependents = this.payloadIndex.getDependents(entityId);

    // Find related files
    const relatedFiles: FileMetadata[] = [];
    
    // Check if there's an existing file for this entity
    if (entity.filePath) {
      const meta = this.codeIndex.getFileMetadata(entity.filePath);
      if (meta) relatedFiles.push(meta);
    }

    // Search for files containing entity name
    const symbolLocations = this.codeIndex.findSymbol(entity.name);
    symbolLocations.forEach(loc => {
      const meta = this.codeIndex.getFileMetadata(loc.fileId);
      if (meta && !relatedFiles.some(f => f.id === meta.id)) {
        relatedFiles.push(meta);
      }
    });

    // Get existing implementation if file exists
    let existingImplementation: TaskContext['existingImplementation'] | undefined;
    if (entity.filePath) {
      const content = this.getFileContent(entity.filePath);
      if (content) {
        existingImplementation = {
          fileId: entity.filePath,
          content,
          symbols: symbolLocations.filter(loc => loc.fileId === entity.filePath),
        };
      }
    }

    return {
      entity,
      entityDetails,
      dependencies,
      dependents,
      relatedFiles,
      existingImplementation,
    };
  }

  /**
   * Get folder structure as a tree
   */
  getFolderStructure(basePath?: string): string {
    const allFiles = this.codeIndex.getAllFileIds();
    const tree = new Map<string, Set<string>>();

    // Build tree structure
    allFiles.forEach(fileId => {
      if (basePath && !fileId.startsWith(basePath)) return;

      const parts = fileId.split('/');
      let currentPath = '';
      
      for (let i = 0; i < parts.length - 1; i++) {
        const parent = currentPath;
        currentPath = currentPath ? `${currentPath}/${parts[i]}` : parts[i];
        
        if (!tree.has(parent)) tree.set(parent, new Set());
        tree.get(parent)!.add(currentPath);
      }

      // Add file to its directory
      const dir = parts.slice(0, -1).join('/');
      if (!tree.has(dir)) tree.set(dir, new Set());
      tree.get(dir)!.add(fileId);
    });

    // Build output string
    const lines: string[] = ['=== Folder Structure ==='];
    
    const printTree = (path: string, indent: string = ''): void => {
      const children = tree.get(path);
      if (!children) return;

      const sortedChildren = Array.from(children).sort();
      sortedChildren.forEach((child, index) => {
        const isLast = index === sortedChildren.length - 1;
        const prefix = isLast ? '└── ' : '├── ';
        const name = child.split('/').pop() || child;
        const isFile = child.includes('.') && !tree.has(child);
        
        lines.push(`${indent}${prefix}${name}${isFile ? '' : '/'}`);
        
        if (!isFile) {
          printTree(child, indent + (isLast ? '    ' : '│   '));
        }
      });
    };

    printTree('');
    return lines.join('\n');
  }

  /**
   * Get combined statistics
   */
  getStats(): {
    payload: ReturnType<PayloadIndex['getStats']>;
    code: ReturnType<CodeIndex['getStats']>;
    initialized: boolean;
  } {
    return {
      payload: this.payloadIndex.getStats(),
      code: this.codeIndex.getStats(),
      initialized: this.initialized,
    };
  }

  /**
   * Get compact summary of both indices
   */
  getCompactSummary(): string {
    const lines: string[] = [];
    lines.push(this.payloadIndex.getCompactSummary());
    lines.push('');
    lines.push(this.codeIndex.getCompactSummary());
    return lines.join('\n');
  }
}

export default ContextIndexer;

