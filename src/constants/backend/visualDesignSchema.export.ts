/**
 * Visual Design Schema Export for Code Generators
 * 
 * This file exports the schema in formats suitable for code generation tools:
 * - JSON format (for configuration files)
 * - TypeScript format (for type-safe imports)
 */

import { VisualDesignSchemaJSON, VisualDesignSchemaTS } from "./visualDesignSchema";

/**
 * Export as JSON string for code generators
 * Use this in code generation pipelines that need JSON config
 */
export const VisualDesignSchemaJSONString = JSON.stringify(VisualDesignSchemaJSON, null, 2);

/**
 * Export as TypeScript module string for code generators
 * Use this to generate TypeScript configuration files
 */
export const VisualDesignSchemaTSString = VisualDesignSchemaTS;

/**
 * Export schema object directly for runtime use
 */
export { VisualDesignSchemaJSON } from "./visualDesignSchema";

/**
 * Get schema as exportable configuration object
 * Suitable for embedding in generated code
 */
export function getVisualDesignSchemaConfig() {
  return {
    schema: VisualDesignSchemaJSON,
    json: VisualDesignSchemaJSONString,
    typescript: VisualDesignSchemaTSString,
    version: "1.0.0",
    generated: new Date().toISOString(),
  };
}

