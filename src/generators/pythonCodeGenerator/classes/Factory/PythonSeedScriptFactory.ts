import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { pythonSeedScriptTemplate } from "../../templates/seedTemplates/pythonSeedScriptTemplate";
import { pythonSeedConfigGeneratorTemplate } from "../../templates/seedTemplates/pythonSeedConfigGeneratorTemplate";
import { pythonSeedModelsTemplate } from "../../templates/seedTemplates/pythonSeedModelsTemplate";
import { pythonSeedReadmeTemplate } from "../../templates/seedTemplates/pythonSeedReadmeTemplate";
import { toSnakeCase, toPascalCase } from "../../utils/normalise";

/**
 * Interface for seed configuration property
 */
interface SeedPropertyConfig {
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
  unique?: boolean;
  generator?: string;
}

/**
 * Interface for seed configuration model
 */
interface SeedModelConfig {
  name: string;
  tableName: string;
  properties: SeedPropertyConfig[];
  dependencies: Array<{
    property: string;
    model: string;
    required: boolean;
    isArray: boolean;
  }>;
  enumDistributions?: Record<string, Record<string, number>>;
}

/**
 * PythonSeedScriptFactory - Generates database seeding scripts for SQLAlchemy/Python
 * 
 * Features:
 * - Topological sorting to resolve model dependencies
 * - Constraint-based foreign key selection
 * - Enum distribution control
 * - Reproducible seeding with configurable seed
 * - Batch insert optimization for SQLAlchemy
 */
class PythonSeedScriptFactory extends CodeFactory {
  private modelDependencies = new Map<string, Array<{ property: string; model: string; required: boolean; isArray: boolean }>>();

  generateCode(): CodeDataInterface[] {
    if (!this.models || this.models.length === 0) {
      return [];
    }

    // Sort models by dependencies (topological sort)
    const sortedModels = this.sortModelsByDependencies(this.models);
    
    // Build template models with configuration
    const seedModels = this.buildSeedModels(sortedModels);
    
    // Get execution order
    const executionOrder = sortedModels.map(m => m.name);

    // Build enum definitions for Python
    const enumDefinitions = this.buildEnumDefinitions(sortedModels);

    const files: CodeDataInterface[] = [
      // Seed models definition (SQLAlchemy models for seeding)
      {
        code: pythonSeedModelsTemplate({
          models: seedModels,
          enumDefinitions,
        }),
        fileName: "seed_models.py",
        filePath: "src/seed/",
      },
      // Config generator script
      {
        code: pythonSeedConfigGeneratorTemplate({
          models: seedModels,
          executionOrder,
        }),
        fileName: "generate_seed_config.py",
        filePath: "src/seed/",
      },
      // Main seeder script
      {
        code: pythonSeedScriptTemplate({
          models: seedModels,
          executionOrder,
          enumDefinitions,
        }),
        fileName: "seed.py",
        filePath: "src/seed/",
      },
      // README documentation
      {
        code: pythonSeedReadmeTemplate({
          models: seedModels.map(m => ({ name: m.name, tableName: m.tableName })),
          executionOrder,
        }),
        fileName: "README.md",
        filePath: "src/seed/",
      },
    ];

    return files;
  }

  /**
   * Topological sort of models based on foreign key dependencies
   * Ensures models are seeded in the correct order
   */
  private sortModelsByDependencies(models: ModelInterface[]): ModelInterface[] {
    const normalise = (name: string) => name.trim().toLowerCase();
    const modelMap = new Map<string, ModelInterface>();
    const indexMap = new Map<string, number>();
    const indegree = new Map<string, number>();
    const adjacency = new Map<string, Set<string>>();

    this.modelDependencies.clear();

    // Initialize data structures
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
        
        // Skip if referenced model doesn't exist (external reference)
        if (!modelMap.has(targetKey)) {
          continue;
        }

        // Self-reference doesn't count for topological sort
        if (targetKey === sourceKey) {
          continue;
        }

        const neighbours = adjacency.get(targetKey)!;
        if (!neighbours.has(sourceKey)) {
          neighbours.add(sourceKey);
          indegree.set(sourceKey, (indegree.get(sourceKey) ?? 0) + 1);
        }

        // Track dependencies for constraint generation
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

    // Kahn's algorithm for topological sort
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

    // Handle circular dependencies by adding remaining models
    if (orderedKeys.length !== models.length) {
      const remaining = models
        .map((model) => normalise(model.name))
        .filter((key) => !orderedKeys.includes(key));
      
      // Add remaining models (circular dependencies) at the end
      orderedKeys.push(...remaining);
      
      console.warn(
        `[PythonSeedScriptFactory] Detected cyclic dependencies involving: ${remaining.map(k => modelMap.get(k)?.name).join(', ')}. These models will be seeded last.`
      );
    }

    return orderedKeys.map((key) => modelMap.get(key)!);
  }

  /**
   * Build seed model configurations
   */
  private buildSeedModels(models: ModelInterface[]): SeedModelConfig[] {
    return models.map((model) => {
      const modelConfig: SeedModelConfig = {
        name: model.name,
        tableName: toSnakeCase(model.name),
        properties: model.properties.map((prop) => this.toSeedPropertyConfig(prop)),
        dependencies: this.modelDependencies.get(model.name.trim().toLowerCase()) ?? [],
      };

      // Add enum distributions for enum properties
      const enumProps = model.properties.filter(prop => prop.enum && prop.enum.length > 0);
      if (enumProps.length > 0) {
        modelConfig.enumDistributions = {};
        enumProps.forEach(prop => {
          const distribution: Record<string, number> = {};
          const enumValues = prop.enum as string[];
          const evenSplit = Math.floor(100 / enumValues.length);
          enumValues.forEach((val, idx) => {
            distribution[String(val)] = idx === enumValues.length - 1 
              ? 100 - (evenSplit * (enumValues.length - 1))
              : evenSplit;
          });
          modelConfig.enumDistributions![prop.name] = distribution;
        });
      }

      return modelConfig;
    });
  }

  /**
   * Build enum definitions for Python
   */
  private buildEnumDefinitions(models: ModelInterface[]): Array<{
    name: string;
    values: string[];
  }> {
    const enumDefs: Array<{ name: string; values: string[] }> = [];
    const seenEnums = new Set<string>();

    for (const model of models) {
      for (const prop of model.properties) {
        if (prop.enum && prop.enum.length > 0) {
          const enumName = `${model.name}${toPascalCase(prop.name)}Enum`;
          if (!seenEnums.has(enumName)) {
            seenEnums.add(enumName);
            enumDefs.push({
              name: enumName,
              values: prop.enum.map(v => String(v)),
            });
          }
        }
      }
    }

    return enumDefs;
  }

  /**
   * Convert property to seed configuration
   */
  private toSeedPropertyConfig(property: ModelPropertyInterface): SeedPropertyConfig {
    const config: SeedPropertyConfig = {
      name: property.name,
      type: property.type,
      required: Boolean(property.required),
      isArray: Boolean(property.isArray),
      unique: Boolean(property.unique),
    };

    if (property.reference) {
      config.reference = property.reference;
    }

    if (property.enum) {
      config.enumValues = property.enum;
    }

    if (property.default !== undefined) {
      config.defaultValue = property.default;
    }

    if (property.min !== undefined) {
      config.min = property.min;
    }

    if (property.max !== undefined) {
      config.max = property.max;
    }

    if (property.minLength !== undefined) {
      config.minLength = property.minLength;
    }

    if (property.maxLength !== undefined) {
      config.maxLength = property.maxLength;
    }

    // Infer string generator based on property name
    if (property.type === ModelPropertyType.String) {
      config.generator = this.inferStringGenerator(property.name, property.unique);
    }

    return config;
  }

  /**
   * Infer the best faker generator for a string property
   */
  private inferStringGenerator(propName: string, isUnique?: boolean): string {
    const name = propName.toLowerCase();
    
    if (name.includes('email')) return 'email';
    if (name.includes('username') || name.includes('user_name')) return 'username';
    if (name.includes('password')) return 'password';
    if (name.includes('phone') || name.includes('mobile')) return 'phone';
    if (name.includes('address')) return 'address';
    if (name.includes('city')) return 'city';
    if (name.includes('country')) return 'country';
    if (name.includes('name') && !name.includes('username')) return 'name';
    if (name.includes('firstname') || name.includes('first_name')) return 'firstName';
    if (name.includes('lastname') || name.includes('last_name')) return 'lastName';
    if (name.includes('url') || name.includes('link') || name.includes('website')) return 'url';
    if (name.includes('image') || name.includes('photo') || name.includes('avatar') || name.includes('picture')) return 'imageUrl';
    if (name.includes('description') || name.includes('bio') || name.includes('content')) return 'paragraph';
    if (name.includes('title')) return 'title';
    if (name.includes('color') || name.includes('colour')) return 'color';
    if (name.includes('plate') || name.includes('license')) return 'licensePlate';
    if (name.includes('make') || name.includes('brand') || name.includes('manufacturer')) return 'vehicleMake';
    if (name.includes('model')) return 'vehicleModel';
    if (isUnique) return 'uuid';
    
    return 'lorem';
  }

}

export default PythonSeedScriptFactory;

