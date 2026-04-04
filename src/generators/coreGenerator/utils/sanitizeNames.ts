/**
 * Re-export all sanitize functions from the shared nameUtils module.
 * This maintains backward compatibility for existing imports.
 */

export {
  sanitizeName,
  sanitizePrismaModelName,
  getCamelCase,
  sanitizeCrudName,
  sanitizeModelName,
  sanitizeRouteName,
} from './nameUtils';
