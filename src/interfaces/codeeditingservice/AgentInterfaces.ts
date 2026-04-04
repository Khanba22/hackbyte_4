/**
 * Agent Core Interfaces
 * Core data structures for the Code Editing Agent Pipeline
 */

import { CodeDataInterface } from '../codeGeneratorInterfaces/CodeDataInterface';
import { Runtime } from '../entities/entity_blueprints/MetaDataInterface';

// ==========================================
// File Identification & Indexing
// ==========================================

export interface CodeFileIdentifier {
  fileName: string;
  filePath: string;
}

export interface IndexedCodeFile extends CodeDataInterface {
  /** Unique ID for fast lookup: `${filePath}/${fileName}` */
  id: string;
  /** Line count for context windowing */
  lineCount: number;
  /** Detected file type */
  fileType: CodeFileType;
  /** Entity names found in this file */
  entities: string[];
  /** Import dependencies */
  imports: string[];
  /** Export names */
  exports: string[];
}

export type CodeFileType = 
  | 'controller' 
  | 'service' 
  | 'middleware' 
  | 'schema' 
  | 'route' 
  | 'interface' 
  | 'model' 
  | 'util' 
  | 'config' 
  | 'other';

// ==========================================
// Agent State
// ==========================================

export type AgentPhase = 
  | 'initializing' 
  | 'indexing' 
  | 'extracting_tasks' 
  | 'processing' 
  | 'resolving_conflicts' 
  | 'finalizing' 
  | 'completed' 
  | 'error';

export interface AgentState {
  /** Current workflow phase */
  phase: AgentPhase;
  /** All code files (current state) */
  codeFiles: CodeDataInterface[];
  /** Indexed view of code files */
  fileIndex: FileIndex;
  /** All tasks to process */
  tasks: TaskDefinition[];
  /** Tasks completed */
  completedTasks: string[];
  /** Current task being processed */
  currentTaskId?: string;
  /** Pending file operations awaiting conflict resolution */
  pendingOperations: FileOperation[];
  /** Runtime environment */
  runtime: Runtime;
  /** Progress percentage */
  progress: number;
  /** Accumulated errors */
  errors: AgentError[];
  /** Workflow start timestamp */
  startedAt: Date;
  /** Completion timestamp */
  completedAt?: Date;
}

export interface AgentError {
  timestamp: Date;
  taskId?: string;
  phase: string;
  message: string;
  stack?: string;
  recoverable: boolean;
}

// ==========================================
// Indexing Structures
// ==========================================

export interface FileIndex {
  files: Map<string, IndexedCodeFile>;
  byType: Map<string, string[]>;
  byEntity: Map<string, string[]>;
}

export interface DependencyGraph {
  /** file → files it imports from */
  imports: Map<string, Set<string>>;
  /** file → files that import it */
  importedBy: Map<string, Set<string>>;
}

// ==========================================
// Runtime & Configuration
// ==========================================

// Forward declare types from other interface files
import type { TaskDefinition } from '@/interfaces/codeeditingservice/TaskInterfaces';
import type { FileOperation } from '@/interfaces/codeeditingservice/OperationInterfaces';
