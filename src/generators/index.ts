/**
 * Code Generators Module
 * 
 * Central export point for all code generation functionality.
 * Supports multiple target languages: Python, Node.js, etc.
 */

// Core Generator (shared base classes and utilities)
export * from './coreGenerator';

// Language-specific generators
export * as PythonGenerator from './pythonCodeGenerator';
export * as NodeGenerator from './nodeCodeGenerator';
export * as JavaGenerator from './javaCodeGenerator';

// AI Services
export {
  AIService,
  AIServiceFactory,
  ClaudeAIService,
  GeminiAIService,
  GroqAIService,
} from './AiService';

// SQL/NoSQL utilities
export { DatabaseClassifier } from './SqlAndNoSql/DatabaseClassifier';
export { SchemaAdapter } from './SqlAndNoSql/SchemaAdapter';

