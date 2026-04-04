import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { testConfigTemplate } from "../../templates/testTemplates/testConfigTemplate";
import { testSpecTemplate } from "../../templates/testTemplates/testSpecTemplate";
import { testTypesTemplate } from "../../templates/testTemplates/testTypesTemplate";

interface TestTemplateProperty {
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
}

interface TestTemplateModel {
  name: string;
  route: string;
  properties: TestTemplateProperty[];
  dependencies: Array<{
    property: string;
    model: string;
    required: boolean;
    isArray: boolean;
  }>;
}

class TestFactory extends CodeFactory {
  private modelDependencies = new Map<string, Array<{ property: string; model: string; required: boolean; isArray: boolean }>>();

  generateCode(): CodeDataInterface[] {
    if (!this.models || this.models.length === 0) {
      return [];
    }

    const sortedModels = this.sortModelsByDependencies(this.models);
    const contextModels = this.buildTemplateModels(sortedModels);

    const files: CodeDataInterface[] = [
      {
        code: testConfigTemplate({ authEnabled: Boolean(this.metaData?.authentication) }),
        fileName: "test.config.ts",
        filePath: "src/tests",
      },
      {
        code: testTypesTemplate(),
        fileName: "test.types.ts",
        filePath: "src/tests",
      },
      {
        code: testSpecTemplate({
          authEnabled: Boolean(this.metaData?.authentication),
          models: contextModels,
        }),
        fileName: "test.runner.ts",
        filePath: "src/tests",
      },
    ];

    return files;
  }

  private sortModelsByDependencies(models: ModelInterface[]): ModelInterface[] {
    const normalise = (name: string) => name.trim().toLowerCase();
    const modelMap = new Map<string, ModelInterface>();
    const indexMap = new Map<string, number>();
    const indegree = new Map<string, number>();
    const adjacency = new Map<string, Set<string>>();
    const seenMissingReferences: Array<{ model: string; property: string; reference?: string }> = [];

    this.modelDependencies.clear();

    models.forEach((model, idx) => {
      const key = normalise(model.name);
      modelMap.set(key, model);
      indexMap.set(key, idx);
      indegree.set(key, 0);
      adjacency.set(key, new Set());
    });

    for (const model of models) {
      const sourceKey = normalise(model.name);

      for (const property of model.properties) {
        if (property.type !== ModelPropertyType.Reference || !property.reference) {
          continue;
        }

        const targetKey = normalise(property.reference);
        if (!modelMap.has(targetKey)) {
          seenMissingReferences.push({
            model: model.name,
            property: property.name,
            reference: property.reference,
          });
          continue;
        }

        if (targetKey === sourceKey) {
          continue;
        }

        const neighbours = adjacency.get(targetKey)!;
        if (!neighbours.has(sourceKey)) {
          neighbours.add(sourceKey);
          indegree.set(sourceKey, (indegree.get(sourceKey) ?? 0) + 1);
        }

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

    const queue: string[] = Array.from(indegree.entries())
      .filter(([, degree]) => degree === 0)
      .map(([key]) => key)
      .sort((a, b) => (indexMap.get(a)! - indexMap.get(b)!));

    for (const [key, degree] of indegree) {
      if (degree === 0) {
        // already seeded by initial sort
        continue;
      }
    }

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

    if (orderedKeys.length !== models.length) {
      const remaining = models
        .map((model) => normalise(model.name))
        .filter((key) => !orderedKeys.includes(key));
      const cycleMembers = remaining
        .map((key) => modelMap.get(key)?.name ?? key)
        .join(", ");
      throw new Error(
        `Detected cyclic model dependencies while generating tests. The following models participate in a cycle: ${cycleMembers}`
      );
    }

    if (seenMissingReferences.length > 0) {
      const missingRefsMessage = seenMissingReferences
        .map(
          (entry) =>
            `Missing referenced model "${entry.reference}" required by ${entry.model}.${entry.property}`
        )
        .join("; ");
      throw new Error(missingRefsMessage);
    }

    return orderedKeys.map((key) => modelMap.get(key)!);
  }

  private buildTemplateModels(models: ModelInterface[]): TestTemplateModel[] {
    return models.map((model) => ({
      name: model.name,
      route: model.name.toLowerCase(),
      properties: model.properties.map(this.toTemplateProperty),
      dependencies: this.modelDependencies.get(model.name.trim().toLowerCase()) ?? [],
    }));
  }

  private toTemplateProperty(property: ModelPropertyInterface): TestTemplateProperty {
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
    };
  }
}

export default TestFactory;
