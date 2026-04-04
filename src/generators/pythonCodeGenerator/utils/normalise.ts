/**
 * Name Normalization Utilities for Python Code Generator
 * 
 * Re-exports common utilities from the shared nameUtils module,
 * providing backward compatibility for existing imports.
 */

export {
  toSnakeCase,
  toPascalCase,
  toEnumClassName,
  toEnumValue,
  toEnumCase,
  sanitizeName,
  sanitizeModelName,
  sanitizeRouteName,
} from '@/generators/coreGenerator/utils/nameUtils';
