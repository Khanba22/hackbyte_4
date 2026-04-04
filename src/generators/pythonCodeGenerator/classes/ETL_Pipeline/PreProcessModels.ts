import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces";
import { ETLModel } from "@/interfaces/codeGeneratorInterfaces/ETLInterfaces";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import {
  getDatabaseConfig,
  toPrismaModelName,
  toCamelCase,
  toEnumCase,
  toEnumName,
  findManualForeignKey,
  mapPropertyTypeToPrisma,
} from "@/generators/nodeCodeGenerator/utils/prismaUtils";

// ============================================================================
// STEP 1: Relationship Analysis (Graph-Based Approach)
// ============================================================================

type RelationType = "ONE_TO_ONE" | "ONE_TO_MANY" | "MANY_TO_ONE" | "MANY_TO_MANY";

interface RelationshipEdge {
  sourceModel: string;
  sourceField: string;
  sourceProperty: ModelPropertyInterface;
  targetModel: string;
  relationType: RelationType;
  isSourceArray: boolean;
  ownerSide: "source" | "target" | "join_table";
  foreignKeyFieldName?: string;
  hasManualFk: boolean;
  relationName?: string;
  backEdgeField?: string;
}

interface RelationshipGraph {
  edges: RelationshipEdge[];
  edgesByModel: Map<string, RelationshipEdge[]>;
  backEdgesByModel: Map<string, RelationshipEdge[]>;
}

const buildRelationshipGraph = (models: ModelInterface[]): RelationshipGraph => {
  const edges: RelationshipEdge[] = [];

  // Pass 1: Create all forward edges.
  for (const model of models) {
    const modelName = toPrismaModelName(model.name);

    for (const prop of model.properties) {
      if (prop.type !== ModelPropertyType.Reference || !prop.reference) continue;

      const targetModel = toPrismaModelName(prop.reference);
      const fieldName = toCamelCase(prop.name);
      const isSourceArray = prop.isArray || false;

      const targetModelData = models.find(m => toPrismaModelName(m.name) === targetModel);
      const backRelations = targetModelData?.properties.filter(p =>
        p.type === ModelPropertyType.Reference && toPrismaModelName(p.reference || "") === modelName
      ) || [];

      // *** THE FIX IS HERE ***
      // This logic now correctly identifies implicit many-to-many relations.
      const isTargetArray = backRelations.some(r => r.isArray);
      const hasSingularBackRelation = backRelations.some(r => !r.isArray);
      let relationType: RelationType;

      if (isSourceArray) {
        if (isTargetArray || !hasSingularBackRelation) {
          // Treat as M:N if the other side is an array OR if there is NO singular field to link back to.
          relationType = "MANY_TO_MANY";
        } else {
          // It's 1:M because there's a singular field on the other side.
          relationType = "ONE_TO_MANY";
        }
      } else { // isSourceArray is false
        relationType = isTargetArray ? "MANY_TO_ONE" : "ONE_TO_ONE";
      }

      const manualFk = findManualForeignKey(fieldName, model);
      let ownerSide: "source" | "target" | "join_table";
      let foreignKeyFieldName: string | undefined;
      let hasManualFk = false;

      if (relationType === "MANY_TO_MANY") {
        ownerSide = "join_table"; // Neither side has a foreign key.
      } else if (manualFk) {
        ownerSide = "source";
        foreignKeyFieldName = `${toCamelCase(manualFk.name)}_fk`;
        hasManualFk = true;
      } else if (relationType === "MANY_TO_ONE" || relationType === "ONE_TO_ONE") {
        ownerSide = "source";
        foreignKeyFieldName = `${fieldName}_fk`;
      } else { // ONE_TO_MANY
        ownerSide = "target";
      }

      const relationsToTarget = model.properties.filter(p =>
        p.type === ModelPropertyType.Reference && toPrismaModelName(p.reference || "") === targetModel
      ).length;

      const isSelfReference = modelName === targetModel;
      const needsExplicitName = relationsToTarget > 1 || isSelfReference || relationType === 'MANY_TO_MANY';

      const edge: RelationshipEdge = {
        sourceModel: modelName, sourceField: fieldName, sourceProperty: prop,
        targetModel, relationType, isSourceArray, ownerSide,
        foreignKeyFieldName, hasManualFk,
        relationName: needsExplicitName ? `${modelName}${toPrismaModelName(fieldName)}` : undefined,
      };
      edges.push(edge);
    }
  }

  // Pass 2: Generate unique names for all back-relations.
  const backEdgeNameCounts = new Map<string, Map<string, number>>();
  for (const edge of edges) {
    const backEdgeModel = edge.ownerSide === 'join_table'
      ? edge.targetModel
      : edge.ownerSide === 'source' ? edge.targetModel : edge.sourceModel;
    const originatingModel = edge.ownerSide === 'join_table'
      ? edge.sourceModel
      : edge.ownerSide === 'source' ? edge.sourceModel : edge.targetModel;

    if (!backEdgeNameCounts.has(backEdgeModel)) {
      backEdgeNameCounts.set(backEdgeModel, new Map());
    }
    const counts = backEdgeNameCounts.get(backEdgeModel)!;

    const baseName = edge.isSourceArray
      ? toCamelCase(originatingModel)
      : toCamelCase(originatingModel);

    const count = counts.get(baseName) || 0;
    counts.set(baseName, count + 1);

    edge.backEdgeField = count > 0 ? `${baseName}${count + 1}` : baseName;
  }

  // Pass 3: Build efficient lookup maps.
  const edgesByModel = new Map<string, RelationshipEdge[]>();
  const backEdgesByModel = new Map<string, RelationshipEdge[]>();
  for (const edge of edges) {
    if (!edgesByModel.has(edge.sourceModel)) {
      edgesByModel.set(edge.sourceModel, []);
    }
    edgesByModel.get(edge.sourceModel)!.push(edge);

    const backModel = edge.relationType === 'MANY_TO_MANY'
      ? edge.targetModel
      : edge.ownerSide === 'source' ? edge.targetModel : edge.sourceModel;

    if (!backEdgesByModel.has(backModel)) {
      backEdgesByModel.set(backModel, []);
    }
    backEdgesByModel.get(backModel)!.push(edge);
  }

  return { edges, edgesByModel, backEdgesByModel };
};

// ============================================================================
// STEP 2: ModelInterface Processing Using the Relationship Graph (Unchanged)
// ============================================================================

const processModelToETL = (
  model: ModelInterface,
  relationGraph: RelationshipGraph,
  dbConfig: ReturnType<typeof getDatabaseConfig>
): ETLModel => {
  const modelName = toPrismaModelName(model.name);
  const etlModel: ETLModel = {
    model, modelName, importModels: [], importModelsCount: 0,
    primaryKey: null, foreignKeys: [], regularFields: [],
    relationFields: [], hasTimestamps: model.options?.timestamps || false,
    indexes: [], enums: [],
  };

  const forwardEdges = relationGraph.edgesByModel.get(modelName) || [];
  const backEdges = relationGraph.backEdgesByModel.get(modelName) || [];

  const manualFkFields = new Set<string>();
  for (const edge of forwardEdges) {
    if (edge.hasManualFk) {
      const manualFk = findManualForeignKey(edge.sourceField, model);
      if (manualFk) manualFkFields.add(manualFk.name);
    }
  }

  for (const prop of model.properties) {
    const fieldName = toCamelCase(prop.name);

    if (prop.name === "id") {
      etlModel.primaryKey = {
        originalName: prop.name, fieldName, type: ModelPropertyType.String,
        prismaType: dbConfig.idType, attributes: [dbConfig.idAttribute],
        required: true, isArray: false,
      };
      continue;
    }
    if (manualFkFields.has(prop.name) || prop.type === ModelPropertyType.Reference) {
      continue;
    }

    if (prop.enum?.length) {
      const enumName = toEnumName(modelName, fieldName);
      const enumValues = prop.enum.map(v => toEnumCase(String(v)));
      etlModel.enums.push({ name: enumName, values: enumValues });
      const attributes: string[] = [];
      if (prop.unique) attributes.push("@unique");
      const hasDefault = prop.default !== undefined;
      if (hasDefault) attributes.push(`@default(${toEnumCase(String(prop.default))})`);
      const shouldBeRequired = prop.required || hasDefault;
      etlModel.regularFields.push({
        originalName: prop.name, fieldName, type: prop.type,
        prismaType: shouldBeRequired ? enumName : `${enumName}?`,
        attributes, required: shouldBeRequired, isArray: false,
        default: prop.default, enum: prop.enum
      });
      if (prop.index) etlModel.indexes.push(fieldName);
      continue;
    }

    const attributes: string[] = [];
    if (prop.unique) attributes.push("@unique");
    const hasDefault = prop.default !== undefined;
    if (prop.type === ModelPropertyType.Boolean) {
      if (!prop.required && !hasDefault) attributes.push(`@default(false)`);
      else if (hasDefault) attributes.push(`@default(${prop.default})`);
    } else if (prop.isArray) {
      attributes.push("@default([])");
    } else if (hasDefault) {
      if (typeof prop.default === "string") attributes.push(`@default("${prop.default}")`);
      else if (typeof prop.default === "number") attributes.push(`@default(${prop.default})`);
    }
    if (prop.type === ModelPropertyType.Date && prop.default === "now") {
      attributes.push("@default(now())");
    }
    let isRequired = prop.required || false;
    if ((prop.type === ModelPropertyType.Boolean && !prop.required && !hasDefault) || prop.isArray || hasDefault) {
      isRequired = true;
    }
    etlModel.regularFields.push({
      originalName: prop.name, fieldName, type: prop.type,
      prismaType: mapPropertyTypeToPrisma(prop, dbConfig),
      attributes, required: isRequired, isArray: prop.isArray || false,
      default: prop.default, enum: prop.enum
    });
    if (prop.index) etlModel.indexes.push(fieldName);
  }

  for (const edge of forwardEdges) {
    const needsJoinTable = edge.relationType === "MANY_TO_MANY" && dbConfig.needsJoinTables;
    if (edge.ownerSide === "source" && edge.foreignKeyFieldName && !needsJoinTable) {
      etlModel.foreignKeys.push({
        fieldName: edge.foreignKeyFieldName, prismaType: dbConfig.idType,
        required: edge.sourceProperty.required || false,
        attributes: dbConfig.foreignKeyAttribute ? [dbConfig.foreignKeyAttribute] : [],
        relatedModel: edge.targetModel, relatedField: "id",
        relationName: edge.relationName, isManuallyDefined: edge.hasManualFk
      });
    }
    etlModel.relationFields.push({
      fieldName: edge.sourceField, relatedModel: edge.targetModel,
      relationType: edge.relationType, isArray: edge.isSourceArray,
      required: edge.sourceProperty.required || false,
      isSelfReference: edge.sourceModel === edge.targetModel,
      foreignKeyField: edge.ownerSide === "source" ? edge.foreignKeyFieldName : undefined,
      relationName: edge.relationName,
      cascadeDelete: dbConfig.cascadeActions,
      cascadeUpdate: dbConfig.cascadeActions,
      needsJoinTable
    });
    if (edge.targetModel !== modelName) etlModel.importModels.push(edge.targetModel);
  }

  for (const edge of backEdges) {
    // Only process the back-edge if this model is the target
    if (edge.targetModel !== modelName && edge.relationType !== "MANY_TO_MANY") continue;
    if (!edge.backEdgeField) continue;
    if (forwardEdges.some(fe => fe.sourceField === edge.backEdgeField)) continue;

    // Determine if the back-relation is an array
    const isBackArray = edge.relationType === 'MANY_TO_MANY' ? true : !edge.isSourceArray;

    etlModel.relationFields.push({
      fieldName: edge.backEdgeField, relatedModel: edge.sourceModel,
      relationType: edge.relationType, isArray: isBackArray,
      required: false, isSelfReference: edge.sourceModel === edge.targetModel,
      foreignKeyField: undefined, relationName: edge.relationName,
      cascadeDelete: false, cascadeUpdate: false, needsJoinTable: false
    });
    if (edge.sourceModel !== modelName) etlModel.importModels.push(edge.sourceModel);
  }

  etlModel.importModelsCount = new Set(etlModel.importModels).size;
  return etlModel;
};

// ============================================================================
// STEP 3: Main ETL Orchestrator (Unchanged)
// ============================================================================

export class PreProcessModels {
  public static buildETLModels = (
    models: ModelInterface[],
    metadata: MetaDataInterface
  ): ETLModel[] => {
    const dbConfig = getDatabaseConfig(metadata.databaseType);
    const relationGraph = buildRelationshipGraph(models);
    const etlModels = models.map((model) =>
      processModelToETL(model, relationGraph, dbConfig)
    );
    etlModels.sort((a, b) => a.importModelsCount - b.importModelsCount);
    return etlModels;
  };
}