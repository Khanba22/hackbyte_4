/**
 * Configuration Interface for Code Editing Service
 * Defines agent configuration and pipeline options
 */

import type { ModelConfig } from '../codeGeneratorInterfaces/ModelConfig';
import type { MetaDataInterface, Runtime } from '../entities/entity_blueprints/MetaDataInterface';
import type CodeManagingTool from '@/tools/codeManagingTool';

// ==========================================
// Agent Configuration
// ==========================================

export interface AgentConfig {
  /** AI Model configuration (using existing ModelConfig) */
  modelConfig?: ModelConfig;
  
  /** Rate limiting - max requests per minute */
  maxRequestsPerMinute: number;
  
  /** Delay between requests in milliseconds */
  requestDelayMs: number;
  
  /** Maximum retry attempts for failed tasks */
  maxRetries: number;
  
  /** Delay between retries in milliseconds */
  retryDelayMs: number;
  
  /** Maximum context tokens to send to AI */
  maxContextTokens: number;
  
  /** Maximum lines per code snippet in context */
  maxCodeSnippetLines: number;
  
  /** Maximum parallel tasks (for batch processing) */
  maxParallelTasks: number;
  
  /** Logging level */
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  
  /** Enable structured log output */
  enableStructuredLogs: boolean;
}

/**
 * Default agent configuration
 */
export const DEFAULT_AGENT_CONFIG: AgentConfig = {
  maxRequestsPerMinute: 15,
  requestDelayMs: 1000,
  maxRetries: 3,
  retryDelayMs: 2000,
  maxContextTokens: 4096,
  maxCodeSnippetLines: 50,
  maxParallelTasks: 1, // Sequential by default for reliability
  logLevel: 'info',
  enableStructuredLogs: true
};

/**
 * Create agent config with overrides
 */
export function createAgentConfig(overrides: Partial<AgentConfig> = {}): AgentConfig {
  return {
    ...DEFAULT_AGENT_CONFIG,
    ...overrides
  };
}

// ==========================================
// Pipeline Input/Output Interfaces
// ==========================================

export interface CodeEditingPipelineInput {
  /** Input payload from input_payload.json */
  inputPayload: InputPayload;
  /** The single CodeManagingTool instance — AI edits are applied directly to this */
  codeManager: CodeManagingTool;
  /** Runtime environment */
  runtime: Runtime;
  /** Optional agent configuration overrides */
  config?: Partial<AgentConfig>;
}

export interface CodeEditingPipelineOutput {
  /** Whether the pipeline completed successfully */
  success: boolean;
  /** Paths of files that were modified by the AI pipeline */
  modifiedFiles: string[];
  /** Summary of pipeline execution */
  summary: PipelineSummary;
  /** Full pipeline logs */
  logs: string;
}

export interface PipelineSummary {
  /** Number of tasks processed */
  tasksProcessed: number;
  /** Number of tasks completed successfully */
  tasksCompleted: number;
  /** Number of tasks that failed */
  tasksFailed: number;
  /** Number of files created */
  filesCreated: number;
  /** Number of files modified */
  filesModified: number;
  /** List of error messages */
  errors: string[];
  /** Total execution time in milliseconds */
  executionTimeMs: number;
}

// ==========================================
// Input Payload Structure
// ==========================================

export interface InputPayload {
  /** Model/entity definitions */
  models?: unknown[];
  /** Project metadata (runtime, database, auth settings, etc.) */
  metadata?: MetaDataInterface;
  /** Backend state with all entity definitions */
  backendState?: BackendState;
}

export interface BackendState {
  /** User-defined endpoints */
  endpoints?: import('../entities/entity_blueprints/EndPointInterface').EndPointInterface[];
  /** User-defined services */
  services?: import('../entities/entity_blueprints/ServiceInterface').ServiceInterface[];
  /** User-defined middlewares */
  middlewares?: import('../entities/entity_blueprints/MiddlewareInterface').MiddlewareInterface[];
  /** Standalone functions */
  functions?: import('../entities/entity_blueprints/FunctionInterface').FunctionInterface[];
}
