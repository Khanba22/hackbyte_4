/**
 * Python Comprehensive API Test Factory
 * 
 * Generates a complete end-to-end testing suite for Python/FastAPI including:
 * - Happy path CRUD tests with expected responses
 * - Error/security testing (invalid data types, missing auth, SQL injection, XSS, etc.)
 * - Test data generation using Faker
 * - Automatic cleanup of test-created data
 * - Detailed logging and markdown reports
 * 
 * @follows Factory Pattern
 * @location src/generators/pythonCodeGenerator/classes/Factory/
 */

import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import {
    ModelPropertyInterface,
    ModelPropertyType
} from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";

import {
    pythonTestConfigTemplate,
    pythonTestDataGeneratorTemplate,
    pythonTestLoggerTemplate,
    pythonTestExpectedResponsesTemplate,
    pythonTestErrorTestingTemplate,
    pythonTestCleanupTemplate,
    pythonTestRunnerTemplate,
} from "../../templates/testTemplates";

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
 * PythonComprehensiveTestFactory
 * 
 * Generates a complete API testing suite for Python/FastAPI with multiple test modules:
 * 1. Configuration file with all test settings
 * 2. Data generator module using Faker
 * 3. Logger module for file and console output
 * 4. Expected responses module (happy path tests)
 * 5. Error testing module for security/validation tests
 * 6. Cleanup module for test data removal
 * 7. Main runner orchestrator
 */
class PythonComprehensiveTestFactory extends CodeFactory {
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
            code: pythonTestConfigTemplate({
                authEnabled: Boolean(this.metaData?.authentication),
                fileStorageEnabled: Boolean(this.metaData?.fileStorage),
                rateLimiterEnabled: Boolean(this.metaData?.rateLimiterEnabled),
            }),
            fileName: "test_config.py",
            filePath: "src/tests",
        });

        // 2. Data generator module
        files.push({
            code: pythonTestDataGeneratorTemplate({ models: testModels }),
            fileName: "test_data_generator.py",
            filePath: "src/tests",
        });

        // 3. Logger module
        files.push({
            code: pythonTestLoggerTemplate(),
            fileName: "test_logger.py",
            filePath: "src/tests",
        });

        // 4. Expected responses module (happy path tests)
        files.push({
            code: pythonTestExpectedResponsesTemplate(),
            fileName: "test_expected_responses.py",
            filePath: "src/tests",
        });

        // 5. Error testing module
        files.push({
            code: pythonTestErrorTestingTemplate(),
            fileName: "test_error_testing.py",
            filePath: "src/tests",
        });

        // 6. Cleanup module
        files.push({
            code: pythonTestCleanupTemplate(),
            fileName: "test_cleanup.py",
            filePath: "src/tests",
        });

        // 7. Main runner
        files.push({
            code: pythonTestRunnerTemplate(),
            fileName: "test_runner.py",
            filePath: "src/tests",
        });

        // 8. __init__.py for the tests module
        files.push({
            code: this.generateInitFile(),
            fileName: "__init__.py",
            filePath: "src/tests",
        });

        // 9. Models JSON file - written separately so Python's json.load() 
        // correctly converts JSON true/false to Python True/False
        files.push({
            code: JSON.stringify(testModels, null, 2),
            fileName: "models.json",
            filePath: "src/tests",
        });

        // 10. Requirements additions for test dependencies (as a reference file)
        files.push({
            code: this.generateTestRequirements(),
            fileName: "test-requirements.txt",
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
        return {
            name: property.name,
            type: property.type,
            required: Boolean(property.required),
            isArray: Boolean(property.isArray),
            reference: property.reference,
            enumValues: property.enum,
            defaultValue: property.default,
            min: property.min,
            max: property.max,
            minLength: property.minLength,
            maxLength: property.maxLength,
            match: property.match,
            unique: Boolean(property.unique),
            index: Boolean(property.index),
        };
    }

    /**
     * Generate __init__.py for the tests module
     */
    private generateInitFile(): string {
        return `# =============================================================
# Tests Module
# =============================================================
# Comprehensive API testing suite for FastAPI backend
# =============================================================

from .test_config import config
from .test_logger import logger
from .test_data_generator import (
    generate_valid_payload,
    get_models_sorted_by_dependencies,
    invalid_generators,
    MODELS,
)
from .test_expected_responses import (
    test_authentication,
    run_happy_path_tests,
)
from .test_error_testing import run_error_tests
from .test_cleanup import perform_cleanup, get_cleanup_summary

__all__ = [
    "config",
    "logger",
    "generate_valid_payload",
    "get_models_sorted_by_dependencies",
    "invalid_generators",
    "MODELS",
    "test_authentication",
    "run_happy_path_tests",
    "run_error_tests",
    "perform_cleanup",
    "get_cleanup_summary",
]
`;
    }

    /**
     * Generate test requirements for Python dependencies
     */
    private generateTestRequirements(): string {
        return `# =============================================================
# Test Dependencies
# =============================================================
# Add these to your main requirements.txt or install separately:
#   pip install -r src/tests/test-requirements.txt
# =============================================================

faker>=22.0.0
httpx>=0.26.0
python-dotenv>=1.0.0

# Optional: for running with pytest instead of standalone
# pytest>=7.4.0
# pytest-asyncio>=0.23.0
`;
    }
}

export default PythonComprehensiveTestFactory;

