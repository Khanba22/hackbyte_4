import { Model } from "../interfaces/Model";

type Link = {
  from: string;
  to: string;
  via: string;
};

export type ConstellationSchema = {
  factTables: string[];
  dimensionTables: string[];
  links: Link[];
  maxFactFields: number;
  maxDimensionFields: number;
};

export function generateConstellationSchema(models: Model[]): ConstellationSchema {
  const referencesMap: Record<string, string[]> = {};
  const incomingCount: Record<string, number> = {};

  // Initialize counts
  for (const model of models) {
    referencesMap[model.name] = [];
    incomingCount[model.name] = 0;
  }

  // Step 1: Build references map
  for (const model of models) {
    for (const prop of model.properties) {
      if (prop.type === "ObjectId" && prop.reference) {
        referencesMap[model.name].push(prop.reference);
        incomingCount[prop.reference] = (incomingCount[prop.reference] || 0) + 1;
      }
    }
  }

  // Step 2: Dynamically determine number of fact tables
  const numModels = models.length;
  const numFactTables = Math.ceil((numModels / 25) * 4);

  // Step 3: Sort models by incoming reference count (descending)
  const sortedModels = [...models].sort((a, b) => {
    return (incomingCount[b.name] || 0) - (incomingCount[a.name] || 0);
  });

  // Step 4: Select top N as fact tables, rest as dimension tables
  const factTables: string[] = sortedModels.slice(0, numFactTables).map((m) => m.name);
  const dimensionTables: string[] = sortedModels.slice(numFactTables).map((m) => m.name);

  // Step 5: Build constellation schema JSON
  const links: Link[] = models.flatMap((model) =>
    model.properties
      .filter((p) => p.type === "ObjectId" && p.reference)
      .map((p) => ({
        from: model.name,
        to: p.reference!,
        via: p.name,
      }))
  );

  // Step 6: Find max fields in fact and dimension tables
  let maxFactFields = 0;
  let maxDimensionFields = 0;
  for (const model of models) {
    if (factTables.includes(model.name)) {
      maxFactFields = Math.max(maxFactFields, model.properties.length);
    }
    if (dimensionTables.includes(model.name)) {
      maxDimensionFields = Math.max(maxDimensionFields, model.properties.length);
    }
  }

  return {
    factTables,
    dimensionTables,
    links,
    maxFactFields,
    maxDimensionFields,
  };
}
  