/**
 * Sanitizes a name by removing spaces and special characters, then converts to camelCase
 * @param name - The name to sanitize
 * @returns The sanitized camelCase name
 */
export const sanitizeName = (name: string): string => {
  return name
    .replace(/\s+/g, "") // Remove all spaces
    .replace(/[^a-zA-Z0-9_]/g, "") // Remove special characters except underscore
    .replace(/^[0-9]/, "_$&") // Ensure it doesn't start with a number
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()) // Convert snake_case to camelCase
    .replace(/^[A-Z]/, (letter) => letter.toLowerCase());
};

/**
 * Sanitizes a name for Prisma model names (PascalCase - first letter capital, rest camelCase)
 * @param name - The name to sanitize
 * @returns The sanitized PascalCase name
 */
export const sanitizePrismaModelName = (name: string): string => {
  return name
    .replace(/\s+/g, "") // Remove all spaces
    .replace(/[^a-zA-Z0-9_]/g, "") // Remove special characters except underscore
    .replace(/^[0-9]/, "_$&") // Ensure it doesn't start with a number
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()) // Convert snake_case to camelCase
    .replace(/^[a-z]/, (letter) => letter.toUpperCase()); // Ensure first letter is uppercase
};

export const getCamelCase = (name: string): string => {
  return name
    .replace(/\s+/g, "") // Remove all spaces
    .replace(/[^a-zA-Z0-9_]/g, "") // Remove special characters except underscore
    .replace(/^[0-9]/, "_$&") // Ensure it doesn't start with a number
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()); // Convert snake_case to camelCase
};

/**
 * Sanitizes a name for CRUD database references (camelCase)
 * @param name - The name to sanitize
 * @returns The sanitized camelCase name
 */
export const sanitizeCrudName = (name: string): string => {
  return sanitizeName(name); // Same as regular sanitizeName for camelCase
};
