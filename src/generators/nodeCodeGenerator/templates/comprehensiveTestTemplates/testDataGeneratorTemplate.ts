/**
 * Test Data Generator Template
 * Generates faker.js based data generation utilities
 */

export interface DataGeneratorTemplateOptions {
  models: Array<{
    name: string;
    route: string;
    properties: Array<{
      name: string;
      type: string;
      required: boolean;
      isArray?: boolean;
      reference?: string;
      enumValues?: unknown[];
      min?: number;
      max?: number;
      minLength?: number;
      maxLength?: number;
      match?: string;
      unique?: boolean;
    }>;
  }>;
}

export function testDataGeneratorTemplate({ models }: DataGeneratorTemplateOptions): string {
  const modelsJson = JSON.stringify(models, null, 2);

  return `// =============================================================
// Test Data Generator Module
// =============================================================
// Uses faker.js to generate realistic test data based on property types
// =============================================================

import { faker } from "@faker-js/faker";
import {
  PropertyTestConfig,
  ModelTestConfig,
  DataGeneratorOptions,
  TestContext,
  PropertyKind,
} from "./test.types";

// Model configurations
const models: ModelTestConfig[] = ${modelsJson};

// Export models for other modules
export { models };

/**
 * Initialize faker with a seed for reproducible tests
 */
export function initializeFaker(seed?: number): void {
  if (seed !== undefined) {
    faker.seed(seed);
  }
}

/**
 * Generate a unique identifier suffix
 * @param maxLength - Optional maximum length for the suffix
 */
function generateUniqueSuffix(maxLength?: number): string {
  const timestamp = Date.now().toString();
  const randomPart = faker.string.alphanumeric(6);
  
  if (maxLength) {
    // Calculate how much space we have
    // Format: timestamp_randomPart (timestamp + 1 underscore + randomPart)
    const timestampLength = timestamp.length;
    const underscoreLength = 1;
    const availableForRandom = Math.max(1, maxLength - timestampLength - underscoreLength);
    
    // If we don't have enough space for timestamp + underscore + at least 1 random char
    if (availableForRandom <= 0) {
      // Just use random part, truncated to maxLength
      return randomPart.slice(0, maxLength);
    }
    
    // Use timestamp + underscore + random part (truncated if needed)
    const truncatedRandom = randomPart.slice(0, availableForRandom);
    return \`\${timestamp}_\${truncatedRandom}\`;
  }
  
  // No maxLength constraint, return full suffix
  return \`\${timestamp}_\${randomPart}\`;
}

/**
 * Generate valid test data for a property based on its type and constraints
 */
export function generatePropertyValue(options: DataGeneratorOptions): unknown {
  const { property, modelName, iteration, isUpdate, context } = options;

  // Skip optional fields during updates sometimes
  if (isUpdate && !property.required && faker.datatype.boolean()) {
    return undefined;
  }

  const generator = getPropertyGenerator(property);
  let value = generator(options);

  // Handle array constraints (minItems/maxItems)
  if (property.isArray) {
    if (!Array.isArray(value)) {
      value = [value];
    }
    
    // Apply array length constraints
    if (Array.isArray(value)) {
      const minItems = property.minItems ?? (property.required ? 1 : 0);
      const maxItems = property.maxItems;
      
      // Ensure minimum items
      while (value.length < minItems) {
        const newValue = generator(options);
        if (newValue !== undefined) {
          value.push(newValue);
        } else {
          break; // Avoid infinite loop
        }
      }
      
      // Limit to maximum items
      if (maxItems !== undefined && value.length > maxItems) {
        value = value.slice(0, maxItems);
      }
    }
  }

  return value;
}

/**
 * Get the appropriate generator function for a property type
 */
function getPropertyGenerator(
  property: PropertyTestConfig
): (options: DataGeneratorOptions) => unknown {
  switch (property.type as PropertyKind) {
    case "String":
      return generateStringValue;
    case "Number":
      return generateNumberValue;
    case "Boolean":
      return generateBooleanValue;
    case "Date":
      return generateDateValue;
    case "File":
      return generateFileValue;
    case "Reference":
      return generateReferenceValue;
    default:
      return () => null;
  }
}

/**
 * Generate a string value based on property constraints
 */
function generateStringValue(options: DataGeneratorOptions): string {
  const { property, iteration } = options;

  // Handle enum values - always use the first value for consistency
  if (property.enumValues && property.enumValues.length > 0) {
    const value = property.enumValues[0];
    if (typeof value === "string") {
      // Convert to uppercase and normalize (replace spaces/hyphens with underscores)
      return value.trim().toUpperCase().replace(/[\\s-]+/g, "_");
    }
    return String(value);
  }

  // Generate based on property name patterns
  const nameLower = property.name.toLowerCase();

  // Email patterns
  if (nameLower.includes("email")) {
    // Calculate available length for email (accounting for @domain.com ~13 chars)
    const maxEmailLength = property.maxLength || 100;
    const availableForLocal = Math.max(5, maxEmailLength - 13);
    const localPart = \`test\${iteration}\`.slice(0, Math.min(availableForLocal - 6, 10));
    const suffix = generateUniqueSuffix(Math.max(1, availableForLocal - localPart.length));
    const email = faker.internet.email({ 
      firstName: localPart,
      lastName: suffix.slice(0, Math.min(suffix.length, availableForLocal - localPart.length))
    });
    return applyStringConstraints(email, property);
  }

  // Username patterns - respect maxLength from the start
  if (nameLower.includes("username") || nameLower.includes("user_name")) {
    const maxLen = property.maxLength;
    const minLen = property.minLength || 3;
    
    if (maxLen) {
      // Generate username that fits within maxLength
      const baseUsername = "user";
      const availableForSuffix = Math.max(1, maxLen - baseUsername.length);
      const suffix = generateUniqueSuffix(availableForSuffix);
      let username = baseUsername + suffix;
      
      // Ensure it meets minLength
      if (username.length < minLen) {
        username = username.padEnd(minLen, faker.string.alphanumeric(1));
      }
      
      // Truncate if still too long (shouldn't happen, but safety check)
      if (username.length > maxLen) {
        username = username.slice(0, maxLen);
      }
      
      return username;
    }
    
    // No maxLength constraint, generate normally
    const username = faker.internet.userName() + generateUniqueSuffix();
    return applyStringConstraints(username, property);
  }

  // Password patterns
  if (nameLower.includes("password")) {
    const minLen = property.minLength || 8;
    const maxLen = property.maxLength || 128;
    const targetLength = Math.min(Math.max(minLen, 12), maxLen);
    return faker.internet.password({ length: targetLength, memorable: false, prefix: "Test@1" });
  }

  // Phone patterns
  if (nameLower.includes("phone") || nameLower.includes("mobile")) {
    const phone = faker.phone.number();
    return applyStringConstraints(phone, property);
  }

  // Address patterns
  if (nameLower.includes("address")) {
    const address = faker.location.streetAddress();
    return applyStringConstraints(address, property);
  }

  // City patterns
  if (nameLower.includes("city")) {
    const city = faker.location.city();
    return applyStringConstraints(city, property);
  }

  // Country patterns
  if (nameLower.includes("country")) {
    const country = faker.location.country();
    return applyStringConstraints(country, property);
  }

  // URL patterns
  if (nameLower.includes("url") || nameLower.includes("link") || nameLower.includes("website")) {
    const url = faker.internet.url();
    return applyStringConstraints(url, property);
  }

  // Description/content patterns
  if (nameLower.includes("description") || nameLower.includes("content") || nameLower.includes("bio")) {
    const maxLen = property.maxLength;
    let text = faker.lorem.paragraph();
    if (maxLen && text.length > maxLen) {
      // Generate shorter text if maxLength is set
      const wordCount = Math.max(1, Math.floor(maxLen / 10));
      text = faker.lorem.words(wordCount);
    }
    return applyStringConstraints(text, property);
  }

  // Title/name patterns
  if (nameLower.includes("title") || nameLower.includes("name")) {
    const maxLen = property.maxLength;
    const minLen = property.minLength || 1;
    
    if (maxLen) {
      const availableForSuffix = Math.max(1, maxLen - 10); // Reserve space for words
      const words = faker.lorem.words(3);
      const suffix = generateUniqueSuffix(availableForSuffix);
      let text = words + "_" + suffix;
      
      if (text.length > maxLen) {
        text = text.slice(0, maxLen);
      }
      if (text.length < minLen) {
        text = text.padEnd(minLen, faker.string.alphanumeric(1));
      }
      
      return text;
    }
    
    const text = faker.lorem.words(3) + "_" + generateUniqueSuffix();
    return applyStringConstraints(text, property);
  }

  // Image patterns
  if (nameLower.includes("image") || nameLower.includes("photo") || nameLower.includes("avatar")) {
    const url = faker.image.url();
    return applyStringConstraints(url, property);
  }

  // Code/ID patterns
  if (nameLower.includes("code") || nameLower.endsWith("id") || nameLower.includes("identifier")) {
    const maxLen = property.maxLength || 50;
    const minLen = property.minLength || 1;
    
    if (property.unique) {
      const baseLength = 10;
      const suffixLength = Math.max(1, maxLen - baseLength - 1); // -1 for underscore
      const base = faker.string.alphanumeric(Math.min(baseLength, maxLen - suffixLength - 1));
      const suffix = generateUniqueSuffix(suffixLength);
      const value = \`\${base}_\${suffix}\`;
      return applyStringConstraints(value, property);
    }
    
    const length = Math.min(10, maxLen);
    return applyStringConstraints(faker.string.alphanumeric(length), property);
  }

  // Status patterns
  if (nameLower.includes("status") || nameLower.includes("state")) {
    return faker.helpers.arrayElement(["active", "pending", "completed", "cancelled"]);
  }

  // Default string generation - respect constraints from the start
  const maxLen = property.maxLength;
  const minLen = property.minLength || 1;
  
  if (maxLen) {
    // Generate within maxLength constraint
    const baseWord = faker.lorem.word();
    const baseLength = baseWord.length;
    const availableForSuffix = Math.max(1, maxLen - baseLength - 1); // -1 for underscore
    
    let suffix = generateUniqueSuffix(availableForSuffix);
    if (property.unique) {
      // Add more uniqueness but stay within maxLength
      const uniquePart = faker.string.alphanumeric(Math.min(4, availableForSuffix - suffix.length));
      suffix = suffix + "_" + uniquePart;
    }
    
    let value = baseWord + "_" + suffix;
    
    // Ensure minLength
    if (value.length < minLen) {
      value = value.padEnd(minLen, faker.string.alphanumeric(1));
    }
    
    // Final truncation if needed
    if (value.length > maxLen) {
      value = value.slice(0, maxLen);
    }
    
    return value;
  }
  
  // No maxLength constraint, generate normally
  let value = faker.lorem.word() + "_" + generateUniqueSuffix();
  
  if (property.unique) {
    value = value + "_" + faker.string.alphanumeric(8);
  }

  return applyStringConstraints(value, property);
}

/**
 * Apply string constraints (min/max length, pattern matching)
 * This is a final safety check - values should already respect constraints during generation
 */
function applyStringConstraints(value: string, property: PropertyTestConfig): string {
  let result = value;

  // Handle regex pattern
  if (property.match) {
    // For common patterns, generate matching values
    try {
      const regex = new RegExp(property.match);
      if (!regex.test(result)) {
        // Generate a simpler value that matches the pattern and constraints
        const targetLength = property.maxLength 
          ? Math.min(property.maxLength, property.minLength || 8)
          : (property.minLength || 8);
        result = faker.string.alphanumeric(targetLength);
      }
    } catch {
      // Invalid regex, continue with generated value
    }
  }

  // Apply max length (safety check - should already be respected)
  if (property.maxLength && result.length > property.maxLength) {
    result = result.substring(0, property.maxLength);
  }

  // Apply min length
  if (property.minLength && result.length < property.minLength) {
    const padLength = property.minLength - result.length;
    // Ensure padding doesn't exceed maxLength if both are set
    if (property.maxLength && result.length + padLength > property.maxLength) {
      // If we can't pad to minLength without exceeding maxLength, use maxLength
      result = result.slice(0, property.maxLength);
    } else {
      result = result.padEnd(property.minLength, faker.string.alphanumeric(1));
    }
  }

  return result;
}

/**
 * Generate a number value based on property constraints
 */
function generateNumberValue(options: DataGeneratorOptions): number {
  const { property, iteration } = options;
  
  const min = property.min ?? 0;
  const max = property.max ?? 1000000;

  // Generate within range
  let value = faker.number.int({ min, max });

  // For ratings (0-5 range typically)
  if (property.name.toLowerCase().includes("rating")) {
    value = faker.number.float({ min: 0, max: 5, fractionDigits: 1 });
  }

  // For prices
  if (property.name.toLowerCase().includes("price") || property.name.toLowerCase().includes("amount")) {
    value = faker.number.float({ min: Math.max(min, 0.01), max: Math.min(max, 10000), fractionDigits: 2 });
  }

  // For quantities
  if (property.name.toLowerCase().includes("quantity") || property.name.toLowerCase().includes("count")) {
    value = faker.number.int({ min: Math.max(min, 1), max: Math.min(max, 100) });
  }

  // For age
  if (property.name.toLowerCase().includes("age")) {
    value = faker.number.int({ min: Math.max(min, 1), max: Math.min(max, 120) });
  }

  return value;
}

/**
 * Generate a boolean value
 */
function generateBooleanValue(options: DataGeneratorOptions): boolean {
  return faker.datatype.boolean();
}

/**
 * Generate a date value
 */
function generateDateValue(options: DataGeneratorOptions): string {
  const { property } = options;
  const nameLower = property.name.toLowerCase();

  // Birth dates should be in the past
  if (nameLower.includes("birth") || nameLower.includes("dob")) {
    return faker.date.birthdate({ min: 18, max: 80, mode: "age" }).toISOString();
  }

  // Created/updated dates
  if (nameLower.includes("created") || nameLower.includes("updated")) {
    return faker.date.recent({ days: 30 }).toISOString();
  }

  // Future dates for delivery, deadline, etc.
  if (
    nameLower.includes("delivery") ||
    nameLower.includes("deadline") ||
    nameLower.includes("expiry") ||
    nameLower.includes("due")
  ) {
    return faker.date.future({ years: 1 }).toISOString();
  }

  // Default to recent past date
  return faker.date.recent({ days: 365 }).toISOString();
}

/**
 * Generate a file path value
 */
function generateFileValue(options: DataGeneratorOptions): string {
  return "test-file-" + generateUniqueSuffix() + ".txt";
}

/**
 * Generate a reference value (foreign key)
 */
function generateReferenceValue(options: DataGeneratorOptions): string | null {
  const { property, context, iteration } = options;

  if (!property.reference) {
    return null;
  }

  const refKey = property.reference.toLowerCase();
  const availableIds = context.foreignKeyPool.get(refKey);

  if (!availableIds || availableIds.length === 0) {
    if (property.required) {
      throw new Error(\`No available foreign key for required reference: \${property.reference}\`);
    }
    return null;
  }

  // Select based on iteration to distribute references
  const index = iteration % availableIds.length;
  const selectedId = availableIds[index];

  return String(selectedId);
}

/**
 * Generate a complete valid payload for a model
 */
export function generateValidPayload(
  model: ModelTestConfig,
  context: TestContext,
  iteration: number,
  isUpdate: boolean = false
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  for (const property of model.properties) {
    const value = generatePropertyValue({
      property,
      modelName: model.name,
      iteration,
      isUpdate,
      context,
    });

    if (value !== undefined) {
      payload[property.name] = value;
    }
  }

  return payload;
}

/**
 * Generate invalid data for error testing
 */
export const invalidDataGenerators = {
  /**
   * Generate wrong data type for a property
   */
  wrongType(property: PropertyTestConfig): unknown {
    switch (property.type as PropertyKind) {
      case "String":
        return faker.number.int(); // Return number instead of string
      case "Number":
        return faker.lorem.word(); // Return string instead of number
      case "Boolean":
        return "not-a-boolean"; // Return string instead of boolean
      case "Date":
        return "invalid-date-format"; // Invalid date string
      case "Reference":
        return faker.number.int({ min: -1000, max: -1 }); // Negative/invalid ID
      default:
        return null;
    }
  },

  /**
   * Generate invalid enum value
   */
  invalidEnum(property: PropertyTestConfig): string {
    return "INVALID_ENUM_VALUE_" + faker.string.alphanumeric(8);
  },

  /**
   * Generate value violating min constraint
   */
  belowMin(property: PropertyTestConfig): number | string {
    if (property.type === "Number" && property.min !== undefined) {
      return property.min - faker.number.int({ min: 1, max: 100 });
    }
    if (property.type === "String" && property.minLength !== undefined) {
      return faker.string.alphanumeric(Math.max(0, property.minLength - 1));
    }
    return "";
  },

  /**
   * Generate value violating max constraint
   */
  aboveMax(property: PropertyTestConfig): number | string {
    if (property.type === "Number" && property.max !== undefined) {
      return property.max + faker.number.int({ min: 1, max: 100 });
    }
    if (property.type === "String" && property.maxLength !== undefined) {
      return faker.string.alphanumeric(property.maxLength + faker.number.int({ min: 10, max: 50 }));
    }
    return faker.lorem.paragraphs(10);
  },

  /**
   * Generate SQL injection attempt
   */
  sqlInjection(): string {
    const injections = [
      "'; DROP TABLE users; --",
      "1' OR '1'='1",
      "admin'--",
      "' UNION SELECT * FROM users--",
      "'; INSERT INTO users VALUES ('hacker', 'hacked'); --",
      "1; DELETE FROM orders WHERE 1=1; --",
    ];
    return faker.helpers.arrayElement(injections);
  },

  /**
   * Generate XSS attempt
   */
  xssAttempt(): string {
    const xssPayloads: string[] = [
      String.fromCharCode(60) + "script" + String.fromCharCode(62) + "alert(" + String.fromCharCode(39) + "XSS" + String.fromCharCode(39) + ")" + String.fromCharCode(60) + "/script" + String.fromCharCode(62),
      String.fromCharCode(60) + "img src=x onerror=alert(" + String.fromCharCode(39) + "XSS" + String.fromCharCode(39) + ")" + String.fromCharCode(62),
      String.fromCharCode(60) + "svg onload=alert(" + String.fromCharCode(39) + "XSS" + String.fromCharCode(39) + ")" + String.fromCharCode(62),
      "javascript:alert(" + String.fromCharCode(39) + "XSS" + String.fromCharCode(39) + ")",
      String.fromCharCode(60) + "body onload=alert(" + String.fromCharCode(39) + "XSS" + String.fromCharCode(39) + ")" + String.fromCharCode(62),
      String.fromCharCode(39) + String.fromCharCode(34) + String.fromCharCode(62) + String.fromCharCode(60) + "script" + String.fromCharCode(62) + "alert(" + String.fromCharCode(39) + "XSS" + String.fromCharCode(39) + ")" + String.fromCharCode(60) + "/script" + String.fromCharCode(62),
    ];
    return faker.helpers.arrayElement(xssPayloads);
  },

  /**
   * Generate invalid reference ID
   */
  invalidReference(): string {
    const invalidRefs = [
      "non-existent-id-" + faker.string.alphanumeric(24),
      faker.string.alphanumeric(24),
      "000000000000000000000000",
      "invalid",
      "",
    ];
    return faker.helpers.arrayElement(invalidRefs);
  },

  /**
   * Generate fabricated JWT token
   */
  fabricatedToken(): string {
    // Generate a fake JWT structure
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = btoa(
      JSON.stringify({
        sub: faker.string.uuid(),
        email: faker.internet.email(),
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      })
    );
    const signature = faker.string.alphanumeric(43);
    return \`\${header}.\${payload}.\${signature}\`;
  },

  /**
   * Generate expired token (mocked)
   */
  expiredToken(): string {
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = btoa(
      JSON.stringify({
        sub: faker.string.uuid(),
        email: faker.internet.email(),
        iat: Math.floor(Date.now() / 1000) - 7200,
        exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
      })
    );
    const signature = faker.string.alphanumeric(43);
    return \`\${header}.\${payload}.\${signature}\`;
  },
};

/**
 * Get model configuration by name
 */
export function getModelConfig(modelName: string): ModelTestConfig | undefined {
  return models.find(
    (m) => m.name.toLowerCase() === modelName.toLowerCase()
  );
}

/**
 * Get models sorted by dependencies (leaf models first)
 */
export function getModelsSortedByDependencies(): ModelTestConfig[] {
  const sorted: ModelTestConfig[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();

  function visit(model: ModelTestConfig): void {
    const key = model.name.toLowerCase();
    
    if (visited.has(key)) return;
    if (visiting.has(key)) {
      throw new Error(\`Circular dependency detected involving model: \${model.name}\`);
    }

    visiting.add(key);

    // Visit dependencies first
    for (const dep of model.dependencies) {
      const depModel = getModelConfig(dep.model);
      if (depModel) {
        visit(depModel);
      }
    }

    visiting.delete(key);
    visited.add(key);
    sorted.push(model);
  }

  for (const model of models) {
    visit(model);
  }

  return sorted;
}
`;
}

