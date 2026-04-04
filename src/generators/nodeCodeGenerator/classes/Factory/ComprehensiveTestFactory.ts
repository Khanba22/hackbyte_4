/**
 * Comprehensive API Test Factory
 * 
 * Generates a complete end-to-end testing suite including:
 * - Happy path CRUD tests with expected responses
 * - Error/security testing (invalid data types, missing auth, SQL injection, XSS, etc.)
 * - Test data generation using faker.js
 * - Automatic cleanup of test-created data
 * - Detailed logging and markdown reports
 * 
 * @follows Factory Pattern
 * @location src/generators/nodeCodeGenerator/classes/Factory/
 */

import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { 
  ModelPropertyInterface, 
  ModelPropertyType 
} from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

import {
  comprehensiveTestConfigTemplate,
  comprehensiveTestTypesTemplate,
  testDataGeneratorTemplate,
  testLoggerTemplate,
  testExpectedResponsesTemplate,
  testErrorTestingTemplate,
  testCleanupTemplate,
  testRunnerTemplate,
} from "../../templates/comprehensiveTestTemplates";

/**
 * Property configuration for test generation
 */
interface TestPropertyConfig {
  name: string;
  type: string;
  required: boolean;
  isArray?: boolean;
  reference?: string;
  enumValues?: unknown[];
  defaultValue?: unknown;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  match?: string;
  unique?: boolean;
  index?: boolean;
}

/**
 * Model dependency tracking
 */
interface ModelDependency {
  property: string;
  model: string;
  required: boolean;
  isArray: boolean;
}

/**
 * Model configuration for test generation
 */
interface TestModelConfig {
  name: string;
  route: string;
  properties: TestPropertyConfig[];
  dependencies: ModelDependency[];
}

/**
 * ComprehensiveTestFactory
 * 
 * Generates a complete API testing suite with multiple test modules:
 * 1. Configuration file with all test settings
 * 2. Type definitions for test structures
 * 3. Data generator module using faker.js
 * 4. Logger module for file and console output
 * 5. Expected responses module for happy path tests
 * 6. Error testing module for security/validation tests
 * 7. Cleanup module for test data removal
 * 8. Main runner orchestrator
 */
class ComprehensiveTestFactory extends CodeFactory {
  /**
   * Tracks model dependencies for proper test ordering
   */
  private modelDependencies = new Map<string, ModelDependency[]>();

  /**
   * Generate all test files
   */
  generateCode(): CodeDataInterface[] {
    if (!this.models || this.models.length === 0) {
      return [];
    }

    // Sort models by dependencies
    const sortedModels = this.sortModelsByDependencies(this.models);
    
    // Build test model configurations
    const testModels = this.buildTestModels(sortedModels);

    const files: CodeDataInterface[] = [];

    // 1. Configuration file
    files.push({
      code: comprehensiveTestConfigTemplate({
        authEnabled: Boolean(this.metaData?.authentication),
        fileStorageEnabled: Boolean(this.metaData?.fileStorage),
        rateLimiterEnabled: Boolean(this.metaData?.rateLimiterEnabled),
      }),
      fileName: "test.config.ts",
      filePath: "src/tests",
    });

    // 2. Types file
    files.push({
      code: comprehensiveTestTypesTemplate(),
      fileName: "test.types.ts",
      filePath: "src/tests",
    });

    // 3. Data generator module
    files.push({
      code: testDataGeneratorTemplate({ models: testModels }),
      fileName: "test.data-generator.ts",
      filePath: "src/tests",
    });

    // 4. Logger module
    files.push({
      code: testLoggerTemplate(),
      fileName: "test.logger.ts",
      filePath: "src/tests",
    });

    // 5. Expected responses module (happy path tests)
    files.push({
      code: testExpectedResponsesTemplate(),
      fileName: "test.expected-responses.ts",
      filePath: "src/tests",
    });

    // 6. Error testing module
    files.push({
      code: testErrorTestingTemplate(),
      fileName: "test.error-testing.ts",
      filePath: "src/tests",
    });

    // 7. Cleanup module
    files.push({
      code: testCleanupTemplate(),
      fileName: "test.cleanup.ts",
      filePath: "src/tests",
    });

    // 8. Main runner
    files.push({
      code: testRunnerTemplate(),
      fileName: "test.runner.ts",
      filePath: "src/tests",
    });

    // 9. Models JSON file - written separately for test data configuration
    files.push({
      code: JSON.stringify(testModels, null, 2),
      fileName: "models.json",
      filePath: "src/tests",
    });

    // 10. Package.json additions for test dependencies (as a reference file)
    files.push({
      code: this.generateTestPackageJson(),
      fileName: "test-package-additions.json",
      filePath: "src/tests",
    });

    // 11. Index file for easier imports
    files.push({
      code: this.generateTestIndex(),
      fileName: "index.ts",
      filePath: "src/tests",
    });

    return files;
  }

  /**
   * Sort models by dependencies using topological sort
   * Models with no dependencies come first, then their dependents
   */
  private sortModelsByDependencies(models: ModelInterface[]): ModelInterface[] {
    const normalise = (name: string) => name.trim().toLowerCase();
    const modelMap = new Map<string, ModelInterface>();
    const indexMap = new Map<string, number>();
    const indegree = new Map<string, number>();
    const adjacency = new Map<string, Set<string>>();
    const missingReferences: Array<{ model: string; property: string; reference?: string }> = [];

    // Clear previous dependency tracking
    this.modelDependencies.clear();

    // Initialize maps
    models.forEach((model, idx) => {
      const key = normalise(model.name);
      modelMap.set(key, model);
      indexMap.set(key, idx);
      indegree.set(key, 0);
      adjacency.set(key, new Set());
    });

    // Build dependency graph
    for (const model of models) {
      const sourceKey = normalise(model.name);

      for (const property of model.properties) {
        if (property.type !== ModelPropertyType.Reference || !property.reference) {
          continue;
        }

        const targetKey = normalise(property.reference);
        
        // Check if reference exists
        if (!modelMap.has(targetKey)) {
          missingReferences.push({
            model: model.name,
            property: property.name,
            reference: property.reference,
          });
          continue;
        }

        // Skip self-references
        if (targetKey === sourceKey) {
          continue;
        }

        // Add edge: target -> source (source depends on target)
        const neighbours = adjacency.get(targetKey)!;
        if (!neighbours.has(sourceKey)) {
          neighbours.add(sourceKey);
          indegree.set(sourceKey, (indegree.get(sourceKey) ?? 0) + 1);
        }

        // Track dependency
        const dependencyList = this.modelDependencies.get(sourceKey) ?? [];
        dependencyList.push({
          property: property.name,
          model: property.reference,
          required: Boolean(property.required),
          isArray: Boolean(property.isArray),
        });
        this.modelDependencies.set(sourceKey, dependencyList);
      }
    }

    // Topological sort (Kahn's algorithm)
    const queue: string[] = Array.from(indegree.entries())
      .filter(([, degree]) => degree === 0)
      .map(([key]) => key)
      .sort((a, b) => (indexMap.get(a)! - indexMap.get(b)!));

    const orderedKeys: string[] = [];
    
    while (queue.length > 0) {
      const current = queue.shift()!;
      orderedKeys.push(current);

      for (const neighbour of adjacency.get(current) ?? []) {
        const nextDegree = (indegree.get(neighbour) ?? 0) - 1;
        indegree.set(neighbour, nextDegree);
        
        if (nextDegree === 0) {
          queue.push(neighbour);
          queue.sort((a, b) => (indexMap.get(a)! - indexMap.get(b)!));
        }
      }
    }

    // Check for cycles
    if (orderedKeys.length !== models.length) {
      const remaining = models
        .map((model) => normalise(model.name))
        .filter((key) => !orderedKeys.includes(key));
      
      const cycleMembers = remaining
        .map((key) => modelMap.get(key)?.name ?? key)
        .join(", ");
      
      console.warn(
        `Warning: Detected cyclic model dependencies. The following models participate in a cycle: ${cycleMembers}. ` +
        `Tests may fail due to missing foreign keys.`
      );
      
      // Add remaining models at the end
      for (const key of remaining) {
        orderedKeys.push(key);
      }
    }

    // Warn about missing references
    if (missingReferences.length > 0) {
      console.warn(
        `Warning: Missing referenced models: ` +
        missingReferences
          .map((r) => `${r.model}.${r.property} -> ${r.reference}`)
          .join(", ")
      );
    }

    return orderedKeys.map((key) => modelMap.get(key)!);
  }

  /**
   * Build test model configurations from model interfaces
   */
  private buildTestModels(models: ModelInterface[]): TestModelConfig[] {
    return models.map((model) => ({
      name: model.name,
      route: model.name.toLowerCase(),
      properties: model.properties.map((prop) => this.toTestProperty(prop)),
      dependencies: this.modelDependencies.get(model.name.trim().toLowerCase()) ?? [],
    }));
  }

  /**
   * Convert model property to test property configuration
   */
  private toTestProperty(property: ModelPropertyInterface): TestPropertyConfig {
    // Map property types to PropertyKind type
    // PropertyKind only accepts: "String" | "Number" | "Boolean" | "Date" | "File" | "Reference"
    // Map ModelPropertyType enum values to PropertyKind string literals
    let testType: "String" | "Number" | "Boolean" | "Date" | "File" | "Reference" = "String";
    if (property.type === ModelPropertyType.Integer || property.type === ModelPropertyType.Float) {
      testType = "Number";
    } else if (property.type === ModelPropertyType.String) {
      testType = "String";
    } else if (property.type === ModelPropertyType.Boolean) {
      testType = "Boolean";
    } else if (property.type === ModelPropertyType.Date) {
      testType = "Date";
    } else if (property.type === ModelPropertyType.File) {
      testType = "File";
    } else if (property.type === ModelPropertyType.Reference) {
      testType = "Reference";
    }

    return {
      name: property.name,
      type: testType,
      required: Boolean(property.required),
      isArray: Boolean(property.isArray),
      reference: property.reference,
      enumValues: property.enum,
      defaultValue: property.default,
      min: property.min,
      max: property.max,
      minLength: property.minLength,
      maxLength: property.maxLength,
      minItems: property.minItems,
      maxItems: property.maxItems,
      match: property.match,
      unique: Boolean(property.unique),
      index: Boolean(property.index),
    };
  }

  /**
   * Generate package.json additions for test dependencies
   */
  /**
   * Generates the content for the index.ts file in the tests directory.
   * Exports key test utilities for easy access.
   */
  private generateTestIndex(): string {
    const exports: string[] = [
      "export * from './test.config';",
      "export * from './test.types';",
      "export * from './test.data-generator';",
      "export * from './test.logger';",
      "export * from './test.expected-responses';",
      "export * from './test.error-testing';",
      "export * from './test.cleanup';",
      "export * from './test.runner';",
    ];

    return `// This file exports all test utilities for easy access throughout the test suite.

${exports.join('\n')}
`;
  }

  private generateTestPackageJson(): string {
    const testDependencies = {
      devDependencies: {
        "@faker-js/faker": "^8.4.1",
        "@types/node": "^20.10.0",
        "node-fetch": "^3.3.2",
        "typescript": "^5.3.0",
        "ts-node": "^10.9.2",
      },
      scripts: {
        "test:api": "ts-node src/tests/test.runner.ts",
        "test:api:verbose": "VERBOSE=true ts-node src/tests/test.runner.ts",
      },
    };

    return JSON.stringify(testDependencies, null, 2);
  }
}

export default ComprehensiveTestFactory;

