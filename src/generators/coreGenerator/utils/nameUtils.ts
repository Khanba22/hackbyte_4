/**
 * Consolidated Name Utilities for Code Generators
 * 
 * This module provides all name formatting and normalization functions
 * used across Python, Node.js, and other code generators.
 * 
 * IMPORTANT: Use these functions consistently across all generators
 * to ensure proper naming conventions.
 */

// =============================================================================
// CASE CONVERSION UTILITIES
// =============================================================================

/**
 * Convert string to snake_case
 * @example "UserPost" -> "user_post", "userPost" -> "user_post"
 */
export const toSnakeCase = (name: string): string => {
  if (!name) return '';
  // Insert underscore before uppercase letters
  const s1 = name.replace(/(.)([A-Z][a-z]+)/g, '$1_$2');
  // Insert underscore before remaining uppercase letters
  const s2 = s1.replace(/([a-z0-9])([A-Z])/g, '$1_$2');
  return s2.toLowerCase().replace(/^_/, '').replace(/__+/g, '_');
};

/**
 * Convert string to PascalCase
 * @example "user_post" -> "UserPost", "userPost" -> "UserPost"
 */
export const toPascalCase = (name: string): string => {
  if (!name) return '';
  return name
    .split(/[_\s-]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
};

/**
 * Convert string to camelCase
 * @example "UserPost" -> "userPost", "user_post" -> "userPost"
 */
export const toCamelCase = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/([A-Z])/g, '_$1')
    .split(/[_\s-]+/)
    .map((word, index) => {
      if (index === 0) {
        return word.toLowerCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join('')
    .replace(/^[A-Z]/, (match) => match.toLowerCase());
};

/**
 * Convert string to kebab-case
 * @example "UserPost" -> "user-post", "user_post" -> "user-post"
 */
export const toKebabCase = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '')
    .replace(/--+/g, '-');
};

// =============================================================================
// ENUM UTILITIES
// =============================================================================

/**
 * Convert to enum case (UPPER_SNAKE_CASE)
 * @example "active" -> "ACTIVE", "pending_review" -> "PENDING_REVIEW"
 */
export const toEnumCase = (value: string): string => {
  if (!value) return '';
  return toSnakeCase(value).toUpperCase().replace(/[^A-Z0-9_]/g, '_');
};

export const toPascalCaseFromKebabCase = (value: string): string => {
  if (!value) return '';
  return value
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
};

/**
 * Generate enum name from model and field (for Node.js/Prisma)
 * @example ("User", "status") -> "USER_STATUS"
 */
export const toEnumName = (modelName: string, fieldName: string): string => {
  const modelUpper = toEnumCase(modelName);
  const fieldUpper = toEnumCase(fieldName);
  if (fieldUpper.includes(modelUpper)) {
    return fieldUpper;
  }
  return `${modelUpper}_${fieldUpper}`;
};

/**
 * Generate enum class name (for Python)
 * @example ("User", "status") -> "UserStatusEnum"
 */
export const toEnumClassName = (modelName: string, fieldName: string): string => {
  return `${toPascalCase(modelName)}${toPascalCase(fieldName)}Enum`;
};

/**
 * Convert enum value to Python enum value format (UPPER_SNAKE_CASE)
 * @example "active" -> "ACTIVE", "pending_review" -> "PENDING_REVIEW"
 */
export const toEnumValue = (value: string): string => {
  if (!value) return '';
  return toSnakeCase(value).toUpperCase().replace(/[^A-Z0-9_]/g, '_');
};

// =============================================================================
// SANITIZATION UTILITIES
// =============================================================================

/**
 * Sanitizes a name by removing spaces and special characters, then converts to camelCase
 */
export const sanitizeName = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/\s+/g, '') // Remove all spaces
    .replace(/[^a-zA-Z0-9_]/g, '') // Remove special characters except underscore
    .replace(/^[0-9]/, '_$&') // Ensure it doesn't start with a number
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()) // Convert snake_case to camelCase
    .replace(/^[A-Z]/, (letter) => letter.toLowerCase());
};

/**
 * Gets camelCase version of a name
 */
export const getCamelCase = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .replace(/^[0-9]/, '_$&')
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
};

/**
 * Sanitizes model names to PascalCase format
 * @example "cafe_tables" -> "CafeTables", "cafeTables" -> "CafeTables"
 */
export const sanitizeModelName = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase())
    .replace(/^[a-z]/, char => char.toUpperCase());
};

/**
 * Sanitizes a name for Prisma model names (PascalCase)
 */
export const sanitizePrismaModelName = (name: string): string => {
  return toPascalCase(sanitizeName(name));
};

/**
 * Convert to Prisma model name (PascalCase)
 * Preserves the original model name exactly as provided - no conversion
 * @example "user" -> "User", "userPost" -> "UserPost", "ConversationParticipant" -> "ConversationParticipant"
 */
export const toPrismaModelName = (name: string): string => {
  if (!name) return '';
  // Always preserve the original name as-is - no conversion
  // This ensures "ConversationParticipant" stays "ConversationParticipant"
  // and doesn't get converted to "Conversationparticipant"
  return name;
};

/**
 * Sanitizes a name for CRUD database references (camelCase)
 */
export const sanitizeCrudName = (name: string): string => {
  return sanitizeName(name);
};

/**
 * Sanitizes route names to kebab-case format
 * @example "cafe_tables" -> "cafe-tables", "CafeTables" -> "cafe-tables"
 */
export const sanitizeRouteName = (name: string): string => {
  if (!name) return '';
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase()
    .replace(/^-+|-+$/g, '');
};

/**
 * Sanitizes a service name to PascalCase format
 * @example "contact-management-service" -> "ContactManagementService"
 */
export const sanitizeServiceName = (input: string): string => {
  if (!input || input.trim().length === 0) {
    return '';
  }

  const sanitized = input
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 0)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');

  if (sanitized.length === 0 || !/^[a-zA-Z]/.test(sanitized)) {
    return '';
  }

  return sanitized;
};

