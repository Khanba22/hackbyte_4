/**
 * Edit Operations Interface
 * Defines deterministic edit actions for the AI code editor
 * 
 * These operations replace raw code blobs with structured, auditable edits.
 */

// ==========================================
// Edit Action Types
// ==========================================

export type EditAction = 
  | 'replace_lines'       // Replace a specific range of lines
  | 'insert_at_line'      // Insert at a specific line number
  | 'insert_after_match'  // Insert after a regex pattern (PREFERRED - safer)
  | 'insert_before_match' // Insert before a regex pattern
  | 'delete_lines'        // Delete a range of lines
  | 'append_to_file'      // Add at end of file (use sparingly)
  | 'prepend_to_file';    // Add at beginning of file

// ==========================================
// Core Edit Operation
// ==========================================

export interface EditOperation {
  /** The edit action to perform */
  action: EditAction;
  
  /** Full file path (e.g., 'src/controllers/airport_controller.py') */
  filePath: string;
  
  /** File name only (e.g., 'airport_controller.py') */
  fileName: string;
  
  // --- Line-based targeting (for replace_lines, insert_at_line, delete_lines) ---
  
  /** Starting line number (1-indexed) */
  fromLine?: number;
  
  /** Ending line number (1-indexed, inclusive) */
  toLine?: number;
  
  // --- Pattern-based targeting (PREFERRED - for insert_after_match, insert_before_match) ---
  
  /** Regex pattern to match against file content */
  pattern?: string;
  
  /** Which occurrence to target (1-indexed, default: 1) */
  occurrence?: number;
  
  /** Number of lines after pattern to skip before inserting */
  offsetLines?: number;
  
  // --- The code content ---
  
  /** The code to insert or replace with */
  code: string;
  
  // --- Safeguards ---
  
  /** Only apply if the code is not already present (idempotency) */
  onlyIfNotPresent?: boolean;
  
  /** Expected file hash before edit (integrity check) */
  expectedHash?: string;
  
  /** Description of what this edit does */
  description?: string;
}

// ==========================================
// Edit Batch (Multiple Edits)
// ==========================================

export interface EditBatch {
  /** Unique identifier for this batch */
  batchId: string;
  
  /** Task that triggered this batch */
  taskId: string;
  
  /** All edits in this batch (applied in order) */
  edits: EditOperation[];
  
  /** Validation rules to apply after edits */
  validationRules: ValidationRule[];
  
  /** Whether to rollback all edits if any fails */
  atomicTransaction: boolean;
}

// ==========================================
// Validation Rules
// ==========================================

export type ValidationType = 
  | 'syntax_valid'         // File remains syntactically valid
  | 'no_duplicate_imports' // No duplicate import statements
  | 'symbols_exist'        // All referenced symbols exist
  | 'no_circular_deps'     // No circular dependencies introduced
  | 'lint_passes'          // Linter passes (if available)
  | 'custom';              // Custom validation function

export interface ValidationRule {
  /** Type of validation */
  type: ValidationType;
  
  /** Target file (or 'all' for all modified files) */
  targetFile: string | 'all';
  
  /** Custom validation expression (for type === 'custom') */
  customCheck?: string;
  
  /** Whether failure should block the edit */
  blocking: boolean;
}

// ==========================================
// Edit Results
// ==========================================

export interface EditResult {
  /** Whether the edit was successful */
  success: boolean;
  
  /** The edit that was attempted */
  edit: EditOperation;
  
  /** Lines affected (for auditing) */
  linesAffected?: {
    before: { start: number; end: number };
    after: { start: number; end: number };
  };
  
  /** Error message if failed */
  error?: string;
  
  /** Warning messages (non-blocking issues) */
  warnings?: string[];
}

export interface BatchExecutionResult {
  /** Whether all edits succeeded */
  success: boolean;
  
  /** The batch that was executed */
  batchId: string;
  
  /** Results for each edit */
  editResults: EditResult[];
  
  /** Validation results */
  validationResults: ValidationResult[];
  
  /** Overall error if batch failed */
  error?: string;
}

export interface ValidationResult {
  /** The rule that was checked */
  rule: ValidationRule;
  
  /** Whether validation passed */
  passed: boolean;
  
  /** Error details if failed */
  error?: string;
  
  /** File that was validated */
  file: string;
}

// ==========================================
// Factory Functions
// ==========================================

/**
 * Create a replace_lines edit operation
 */
export function createReplaceEdit(
  filePath: string,
  fileName: string,
  fromLine: number,
  toLine: number,
  code: string,
  description?: string
): EditOperation {
  return {
    action: 'replace_lines',
    filePath,
    fileName,
    fromLine,
    toLine,
    code,
    description
  };
}

/**
 * Create an insert_after_match edit operation (PREFERRED)
 */
export function createInsertAfterMatchEdit(
  filePath: string,
  fileName: string,
  pattern: string,
  code: string,
  occurrence: number = 1,
  description?: string
): EditOperation {
  return {
    action: 'insert_after_match',
    filePath,
    fileName,
    pattern,
    occurrence,
    code,
    description
  };
}

/**
 * Create an insert_at_line edit operation
 */
export function createInsertAtLineEdit(
  filePath: string,
  fileName: string,
  line: number,
  code: string,
  description?: string
): EditOperation {
  return {
    action: 'insert_at_line',
    filePath,
    fileName,
    fromLine: line,
    code,
    description
  };
}

/**
 * Create a delete_lines edit operation
 */
export function createDeleteEdit(
  filePath: string,
  fileName: string,
  fromLine: number,
  toLine: number,
  description?: string
): EditOperation {
  return {
    action: 'delete_lines',
    filePath,
    fileName,
    fromLine,
    toLine,
    code: '', // No code for delete
    description
  };
}
