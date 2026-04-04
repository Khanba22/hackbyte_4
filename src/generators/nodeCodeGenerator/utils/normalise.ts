/**
 * Name Normalization Utilities for Node.js Code Generator
 * 
 * Re-exports common utilities from the shared nameUtils module,
 * providing backward compatibility for existing imports.
 */

export {
  toCamelCase,
  toPascalCase,
  toSnakeCase,
  toKebabCase,
  toPrismaModelName,
  toEnumCase,
  toEnumName,
  sanitizeName,
  sanitizePrismaModelName,
  sanitizeCrudName,
  sanitizeModelName,
  sanitizeRouteName,
} from '@/generators/coreGenerator/utils/nameUtils';
