/**
 * Core Generator Module
 * 
 * Provides shared classes, utilities, and configurations for all code generators.
 * This module serves as the foundation for Python, Node.js, and other language generators.
 */

// Classes
export * from './classes';

// Utilities
export * from './utils';

// Configuration
export { DEFAULT_META_DATA_CONFIG } from './config/DEFAULT_META_DATA_CONFIG';

// Interfaces
export type { FactoryProviderInterface } from './interfaces/FactoryProviderInterface';

// Prompts
export * from './prompts';

