/**
 * Task Interfaces for Code Editing Service
 * Defines task structure and status tracking for the agent pipeline
 */

import type { EntityCategory, AgentEntity } from './EntityInterfaces';
import type { FileOperation } from '@/interfaces/codeeditingservice/OperationInterfaces';

// ==========================================
// Task Status Types
// ==========================================

export type TaskStatus = 
  | 'pending' 
  | 'in_progress' 
  | 'completed' 
  | 'failed' 
  | 'skipped';

// ==========================================
// Task Definition
// ==========================================

export interface TaskDefinition {
  /** Unique task identifier */
  taskId: string;
  /** Type of entity being implemented */
  category: EntityCategory;
  /** Entity data from input_payload */
  entityData: AgentEntity;
  /** Priority (lower = higher priority) */
  priority: number;
  /** Dependencies on other tasks */
  dependsOnTasks: string[];
  /** Status tracking */
  status: TaskStatus;
  /** Retry count */
  retryCount: number;
  /** Associated file operations */
  fileOperations: FileOperation[];
  /** Error message if failed */
  errorMessage?: string;
  /** Timestamp when task started processing */
  startedAt?: Date;
  /** Timestamp when task completed */
  completedAt?: Date;
}

// ==========================================
// Task Factory Functions
// ==========================================

/**
 * Create a new task definition with default values
 */
export function createTaskDefinition(
  taskId: string,
  category: EntityCategory,
  entityData: AgentEntity,
  priority: number = 10
): TaskDefinition {
  return {
    taskId,
    category,
    entityData,
    priority,
    dependsOnTasks: [],
    status: 'pending',
    retryCount: 0,
    fileOperations: []
  };
}

/**
 * Generate a task ID from entity data
 * @param category - Entity category (endpoint, service, middleware, function)
 * @param entityId - Internal entity ID
 * @param displayName - Optional human-readable name (e.g., functionName, serviceName)
 */
export function generateTaskId(
  category: EntityCategory, 
  entityId: string, 
  displayName?: string
): string {
  // Use displayName if provided for more readable task IDs
  const name = displayName || entityId;
  // Sanitize name to be URL/ID-safe
  const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `task-${category}-${safeName}`;
}

// ==========================================
// Task Batch Interface
// ==========================================

export interface TaskBatch {
  /** Batch identifier */
  batchId: string;
  /** Tasks in this batch (can be processed in parallel) */
  tasks: TaskDefinition[];
  /** Overall batch status */
  status: TaskStatus;
  /** Number of completed tasks in batch */
  completedCount: number;
  /** Number of failed tasks in batch */
  failedCount: number;
}

// ==========================================
// Task Progress Interface
// ==========================================

export interface TaskProgress {
  /** Total number of tasks */
  total: number;
  /** Number of completed tasks */
  completed: number;
  /** Number of failed tasks */
  failed: number;
  /** Number of skipped tasks */
  skipped: number;
  /** Number of pending tasks */
  pending: number;
  /** Number of in-progress tasks */
  inProgress: number;
  /** Progress percentage (0-100) */
  percentage: number;
  /** Current task being processed */
  currentTaskId?: string;
  /** Estimated time remaining in milliseconds */
  estimatedTimeRemaining?: number;
}

/**
 * Calculate progress from task list
 */
export function calculateTaskProgress(tasks: TaskDefinition[]): TaskProgress {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const failed = tasks.filter(t => t.status === 'failed').length;
  const skipped = tasks.filter(t => t.status === 'skipped').length;
  const pending = tasks.filter(t => t.status === 'pending').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  const currentTask = tasks.find(t => t.status === 'in_progress');

  return {
    total,
    completed,
    failed,
    skipped,
    pending,
    inProgress,
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    currentTaskId: currentTask?.taskId
  };
}
