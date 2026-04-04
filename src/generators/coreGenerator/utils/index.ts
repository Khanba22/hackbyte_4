/**
 * Core Generator Utilities
 * 
 * Central export point for all utility functions used by code generators.
 */

// Name formatting and sanitization utilities
export * from './nameUtils';

// Legacy re-exports for backward compatibility
export * from './sanitizeNames';

// File path utilities
export {
  normalizeFileIdentifier,
  normalizeCodeDataInterface,
  createFileId,
  parseFileId,
  validateFileIdentifier,
} from './FilePathNormalizer';

export { PathStandardizer } from './PathStandardizer';

// AI processing utilities
export {
  AIPostProcessor,
  type MergedDependencies,
  type AIPostProcessingResult,
} from './AIPostProcessor';

// File pattern utilities
export {
  extractFilePatterns,
  findFileByModel,
  getFilePathPattern,
  type FilePatterns,
} from './FilePatternExtractor';

// Folder structure utilities
export {
  buildFolderStructureTree,
  clearStructureCache,
  getPreprocessedStructure,
  buildAvailableFilesList,
  validateFilePath,
  getFolderStructureSummary,
} from './FolderStructureBuilder';

export {
  preprocessFolderStructure,
  renderTreeToString,
  convertPayloadToCodeData,
  quickPreprocess,
  preprocessAndRender,
  type FolderTreeNode,
  type PreprocessedFolderStructure,
} from './FolderStructurePreprocessor';

// Text manipulation utilities
export { replaceText } from './textReplacer';

// Relation finding utilities
export { findRelations } from './findRelations';
