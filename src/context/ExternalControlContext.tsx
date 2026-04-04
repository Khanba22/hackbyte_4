// src/context/ExternalControlContext.tsx (Refactored)
"use client";
import { createContext, useContext, useCallback, useMemo } from "react";
import { useModelNodeStore } from "@/stores/modelNodeStore";
import {
  ExternalControllerContext,
  ExternalControllerQuery,
  QueryResult,
  QueryResultStatus,
  ExternalControllerQueryType,
  PropertyFieldType,
  QueryBuilder,
} from "@/interfaces/contextInterfaces/ExternalControllerContext";
import { ModelPropertyInterface, ModelPropertyType, ModelInterface } from "@/interfaces";

const ExternalControlContext = createContext<
  ExternalControllerContext | undefined
>(undefined);

export const ExternalControlContextProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const store = useModelNodeStore();
  const getStore = () => store.getState();

  // ==================== HELPER FUNCTIONS ====================

  const createResult = (
    status: QueryResultStatus,
    message: string,
    queryId: string,
    data?: any,
    error?: string
  ): QueryResult => ({ status, message, queryId, data, error });

  const validateRequired = (
    fields: Record<string, any>,
    queryId: string
  ): QueryResult | null => {
    const missing = Object.entries(fields)
      .filter(([_, value]) => !value)
      .map(([key]) => key);

    if (missing.length > 0) {
      return createResult(
        QueryResultStatus.ValidationError,
        `${missing.join(", ")} ${missing.length > 1 ? "are" : "is"} required`,
        queryId
      );
    }
    return null;
  };

  const findModel = (
    modelName: string,
    queryId: string
  ): { node: any } | QueryResult => {
    const node = getStore().modelNodeByName.get(modelName.toLowerCase());
    if (!node) {
      return createResult(
        QueryResultStatus.NotFound,
        `ModelInterface '${modelName}' not found`,
        queryId
      );
    }
    return { node };
  };

  const findProperty = (
    node: any,
    propertyName: string,
    modelName: string,
    queryId: string
  ) => {
    const property = node.data.properties.find(
      (p: ModelPropertyInterface) => p.name === propertyName
    );
    if (!property) {
      return createResult(
        QueryResultStatus.NotFound,
        `ModelPropertyInterface '${propertyName}' not found in model '${modelName}'`,
        queryId
      );
    }
    return { property };
  };

  // ==================== QUERY EXECUTORS ====================

  const executeAddModel = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired({ "ModelInterface name": q.modelName }, qId);
    if (validation) return validation;

    const existing = getStore().modelNodeByName.get(q.modelName!.toLowerCase());
    if (existing && !q.options?.allowDuplicate) {
      return createResult(
        QueryResultStatus.ValidationError,
        `ModelInterface '${q.modelName}' already exists`,
        qId
      );
    }

    store.addModelNode(q.modelName!, undefined, q.position);
    const verified = getStore().modelNodeByName.get(q.modelName!.toLowerCase());

    if (!verified) {
      return createResult(
        QueryResultStatus.Error,
        `Failed to create model '${q.modelName}'`,
        qId
      );
    }

    console.log(
      `[ExternalController] ModelInterface '${q.modelName}' created successfully`
    );
    return createResult(
      QueryResultStatus.Success,
      `ModelInterface '${q.modelName}' added successfully`,
      qId,
      q.modelName
    );
  };

  const executeRemoveModel = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired({ "ModelInterface name": q.modelName }, qId);
    if (validation) return validation;

    const result = findModel(q.modelName!, qId);
    if ("status" in result) return result;

    store.removeModelNode(result.node.id);
    return createResult(
      QueryResultStatus.Success,
      `ModelInterface '${q.modelName}' removed successfully`,
      qId,
      q.modelName
    );
  };

  const executeAddProperty = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    let property: ModelPropertyInterface;

    if (q.value && typeof q.value === "object" && "name" in q.value) {
      property = q.value as ModelPropertyInterface;
    } else if (q.propertyName && q.propertyType) {
      property = {
        name: q.propertyName,
        type: q.propertyType,
        reference: q.reference,
      };
    } else {
      return createResult(
        QueryResultStatus.ValidationError,
        "ModelInterface name, property name, and property type are required",
        qId
      );
    }

    const validation = validateRequired({ "ModelInterface name": q.modelName }, qId);
    if (validation) return validation;

    const modelResult = findModel(q.modelName!, qId);
    if ("status" in modelResult) return modelResult;
    const { node } = modelResult;

    const existing = node.data.properties.find(
      (p: ModelPropertyInterface) => p.name === property.name
    );
    if (existing && !q.options?.allowDuplicate) {
      return createResult(
        QueryResultStatus.ValidationError,
        `ModelPropertyInterface '${property.name}' already exists in model '${q.modelName}'`,
        qId
      );
    }

    if (property.type === ModelPropertyType.Reference && property.reference) {
      const refModel = getStore().modelNodeByName.get(
        property.reference.toLowerCase()
      );
      if (!refModel && q.options?.validateReference !== false) {
        return createResult(
          QueryResultStatus.ValidationError,
          `Reference model '${property.reference}' not found`,
          qId
        );
      }
    }

    const success = store.addModelProperty(
      node.id,
      property,
      q.options?.createEdge ?? true
    );
    if (!success) {
      return createResult(
        QueryResultStatus.Error,
        `Failed to add property '${property.name}'`,
        qId
      );
    }

    const updated = getStore().modelNodeById.get(node.id);
    const added = updated?.data.properties.find(
      (p: ModelPropertyInterface) => p.name === property.name
    );
    if (!added) {
      return createResult(
        QueryResultStatus.Error,
        `ModelPropertyInterface '${property.name}' was not persisted`,
        qId
      );
    }

    console.log(
      `[ExternalController] ModelPropertyInterface '${property.name}' added to '${q.modelName}'`
    );
    return createResult(
      QueryResultStatus.Success,
      `ModelPropertyInterface '${property.name}' added to model '${q.modelName}' successfully`,
      qId,
      property
    );
  };

  const executeRemoveProperty = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired(
      { "ModelInterface name": q.modelName, "property name": q.propertyName },
      qId
    );
    if (validation) return validation;

    const modelResult = findModel(q.modelName!, qId);
    if ("status" in modelResult) return modelResult;

    const propResult = findProperty(
      modelResult.node,
      q.propertyName!,
      q.modelName!,
      qId
    );
    if ("status" in propResult) return propResult;

    const success = store.removeModelProperty(modelResult.node.id, q.propertyName!);
    if (!success) {
      return createResult(
        QueryResultStatus.Error,
        `Failed to remove property '${q.propertyName}'`,
        qId
      );
    }

    return createResult(
      QueryResultStatus.Success,
      `ModelPropertyInterface '${q.propertyName}' removed from model '${q.modelName}' successfully`,
      qId,
      q.propertyName
    );
  };

  const executeEditProperty = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired(
      {
        "ModelInterface name": q.modelName,
        "property name": q.propertyName,
        field: q.field,
      },
      qId
    );
    if (validation) return validation;

    const modelResult = findModel(q.modelName!, qId);
    if ("status" in modelResult) return modelResult;

    const propResult = findProperty(
      modelResult.node,
      q.propertyName!,
      q.modelName!,
      qId
    );
    if ("status" in propResult) return propResult;

    const success = store.updateProperty(modelResult.node.id, q.propertyName!, {
      [q.field as string]: q.value,
    });
    if (!success) {
      return createResult(
        QueryResultStatus.Error,
        `Failed to update property '${q.propertyName}' field '${q.field}'`,
        qId
      );
    }

    return createResult(
      QueryResultStatus.Success,
      `ModelPropertyInterface '${q.propertyName}' field '${q.field}' updated successfully`,
      qId,
      `${q.field}: ${q.value}`
    );
  };

  const executeUpdateProperty = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired(
      {
        "ModelInterface name": q.modelName,
        "property name": q.propertyName,
        "property data": q.value,
      },
      qId
    );
    if (validation) return validation;

    const modelResult = findModel(q.modelName!, qId);
    if ("status" in modelResult) return modelResult;

    const propResult = findProperty(
      modelResult.node,
      q.propertyName!,
      q.modelName!,
      qId
    );
    if ("status" in propResult) return propResult;

    const updated = modelResult.node.data.properties.map((prop: ModelPropertyInterface) =>
      prop.name === q.propertyName ? (q.value as unknown as ModelPropertyInterface) : prop
    );

    store.setModelNodeProperties(modelResult.node.id, updated);
    return createResult(
      QueryResultStatus.Success,
      `ModelPropertyInterface '${q.propertyName}' updated successfully`,
      qId,
      q.value as unknown as ModelPropertyInterface
    );
  };

  const executeGetModel = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired({ "ModelInterface name": q.modelName }, qId);
    if (validation) return validation;

    const result = findModel(q.modelName!, qId);
    if ("status" in result) return result;

    const model: ModelInterface = {
      name: result.node.data.name,
      properties: result.node.data.properties,
      options: { timestamps: true },
      position: result.node.position,
    };

    return createResult(
      QueryResultStatus.Success,
      `ModelInterface '${q.modelName}' retrieved successfully`,
      qId,
      model
    );
  };

  const executeGetProperty = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired(
      { "ModelInterface name": q.modelName, "property name": q.propertyName },
      qId
    );
    if (validation) return validation;

    const modelResult = findModel(q.modelName!, qId);
    if ("status" in modelResult) return modelResult;

    const propResult = findProperty(
      modelResult.node,
      q.propertyName!,
      q.modelName!,
      qId
    );
    if ("status" in propResult) return propResult;

    return createResult(
      QueryResultStatus.Success,
      `ModelPropertyInterface '${q.propertyName}' retrieved successfully`,
      qId,
      propResult.property
    );
  };

  const executeListModels = (qId: string): QueryResult => {
    const models: ModelInterface[] = getStore().modelNodes.map((node) => ({
      name: node.data.name,
      properties: node.data.properties,
      options: { timestamps: true },
      position: node.position,
    }));

    return createResult(
      QueryResultStatus.Success,
      `${models.length} models retrieved successfully`,
      qId,
      models
    );
  };

  const executeListProperties = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    const validation = validateRequired({ "ModelInterface name": q.modelName }, qId);
    if (validation) return validation;

    const result = findModel(q.modelName!, qId);
    if ("status" in result) return result;

    return createResult(
      QueryResultStatus.Success,
      `${result.node.data.properties.length} properties retrieved successfully`,
      qId,
      result.node.data.properties
    );
  };

  const executeBulkAddModels = (
    q: ExternalControllerQuery,
    qId: string
  ): QueryResult => {
    if (!q.models || !Array.isArray(q.models)) {
      return createResult(
        QueryResultStatus.ValidationError,
        "Models array is required for BulkAddModels query",
        qId
      );
    }

    try {
      const created = store.bulkAddModelNodes(q.models);
      console.log(
        `[ExternalController] Bulk added ${created.length} models successfully`
      );
      return createResult(
        QueryResultStatus.Success,
        `Successfully added ${created.length} models`,
        qId,
        created.map((n) => n.data.name)
      );
    } catch (error) {
      return createResult(
        QueryResultStatus.Error,
        `Failed to bulk add models: ${error instanceof Error ? error.message : "Unknown error"
        }`,
        qId
      );
    }
  };

  // ==================== QUERY EXECUTION ENGINE ====================

  const executeQuery = useCallback(
    async (query: ExternalControllerQuery): Promise<QueryResult> => {
      const qId = `query_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      console.log(`[ExternalController] Executing ${query.queryType}:`, query);

      try {
        const executors: Record<
          ExternalControllerQueryType,
          (q: ExternalControllerQuery, id: string) => QueryResult
        > = {
          [ExternalControllerQueryType.AddModel]: executeAddModel,
          [ExternalControllerQueryType.RemoveModel]: executeRemoveModel,
          [ExternalControllerQueryType.AddProperty]: executeAddProperty,
          [ExternalControllerQueryType.RemoveProperty]: executeRemoveProperty,
          [ExternalControllerQueryType.EditProperty]: executeEditProperty,
          [ExternalControllerQueryType.UpdateProperty]: executeUpdateProperty,
          [ExternalControllerQueryType.GetModel]: executeGetModel,
          [ExternalControllerQueryType.GetProperty]: executeGetProperty,
          [ExternalControllerQueryType.ListModels]: () =>
            executeListModels(qId),
          [ExternalControllerQueryType.ListProperties]: executeListProperties,
          [ExternalControllerQueryType.BulkAddModels]: executeBulkAddModels,
        };

        const executor = executors[query.queryType];
        return executor
          ? executor(query, qId)
          : createResult(
            QueryResultStatus.Error,
            `Unknown query type: ${query.queryType}`,
            qId
          );
      } catch (error) {
        console.error("[ExternalController] Query failed:", error);
        return createResult(
          QueryResultStatus.Error,
          `Query execution failed: ${error instanceof Error ? error.message : "Unknown error"
          }`,
          qId,
          undefined,
          error instanceof Error ? error.stack : undefined
        );
      }
    },
    [store]
  );

  // ==================== BATCH QUERY EXECUTION ====================

  const executeBatchQueries = useCallback(
    async (queries: ExternalControllerQuery[]): Promise<QueryResult[]> => {
      const results: QueryResult[] = [];
      const mutationTypes = [
        ExternalControllerQueryType.AddModel,
        ExternalControllerQueryType.RemoveModel,
        ExternalControllerQueryType.AddProperty,
        ExternalControllerQueryType.RemoveProperty,
        ExternalControllerQueryType.EditProperty,
        ExternalControllerQueryType.UpdateProperty,
      ];

      console.log(
        `[ExternalController] Starting batch of ${queries.length} queries`
      );
      console.log(
        "[ExternalController] Initial store state:",
        getStore().modelNodes
      );

      for (let i = 0; i < queries.length; i++) {
        const query = queries[i];
        console.log(
          `[ExternalController] Query ${i + 1}/${queries.length}: ${query.queryType
          }`
        );
        console.log(
          `[ExternalController] Store before query:`,
          getStore().modelNodes.length,
          "nodes"
        );

        const result = await executeQuery(query);
        results.push(result);

        console.log(
          `[ExternalController] Query ${result.queryId}: ${result.status}`
        );
        console.log(
          `[ExternalController] Store after query:`,
          getStore().modelNodes.length,
          "nodes"
        );

        if (mutationTypes.includes(query.queryType) && i < queries.length - 1) {
          console.log("[ExternalController] Waiting for state settlement...");
          await new Promise((resolve) => setTimeout(resolve, 10));
        }

        if (
          result.status === QueryResultStatus.Error &&
          query.options?.stopOnError !== false
        ) {
          console.warn(
            "[ExternalController] Stopping batch execution due to error"
          );
          break;
        }
      }

      console.log(
        `[ExternalController] Batch execution completed: ${results.length} queries processed`
      );
      console.log(
        "[ExternalController] Final store state:",
        getStore().modelNodes.length,
        "nodes"
      );
      console.log("[ExternalController] Final modelNodes detail:", getStore().modelNodes);

      return results;
    },
    [executeQuery]
  );

  // ==================== CONTEXT VALUE ====================

  const contextValue: ExternalControllerContext = useMemo(
    () => ({ executeQuery, executeBatchQueries }),
    [executeQuery, executeBatchQueries]
  );

  return (
    <ExternalControlContext.Provider value={contextValue}>
      {children}
    </ExternalControlContext.Provider>
  );
};

// ==================== HOOK ====================

export const useExternalController = (): ExternalControllerContext => {
  const context = useContext(ExternalControlContext);
  if (!context) {
    throw new Error(
      "useExternalController must be used within an ExternalControlContextProvider"
    );
  }
  return context;
};

// ==================== QUERY BUILDER HOOK ====================

export const useQueryBuilder = (): QueryBuilder => {
  const queryBuilder: QueryBuilder = useMemo(
    () => ({
      addModel: (modelName: string, position?: { x: number; y: number }) => ({
        queryType: ExternalControllerQueryType.AddModel,
        modelName,
        position,
      }),
      removeModel: (modelName: string) => ({
        queryType: ExternalControllerQueryType.RemoveModel,
        modelName,
      }),
      addModelProperty: (
        modelName: string,
        propertyName: string,
        propertyType: ModelPropertyType,
        reference?: string,
        options?: ExternalControllerQuery["options"]
      ) => ({
        queryType: ExternalControllerQueryType.AddProperty,
        modelName,
        propertyName,
        propertyType,
        reference,
        options,
      }),
      removeModelProperty: (modelName: string, propertyName: string) => ({
        queryType: ExternalControllerQueryType.RemoveProperty,
        modelName,
        propertyName,
      }),
      editProperty: (
        modelName: string,
        propertyName: string,
        field: PropertyFieldType,
        value: ExternalControllerQuery["value"]
      ) => ({
        queryType: ExternalControllerQueryType.EditProperty,
        modelName,
        propertyName,
        field,
        value,
      }),
      updateProperty: (
        modelName: string,
        propertyName: string,
        property: ModelPropertyInterface
      ) => ({
        queryType: ExternalControllerQueryType.UpdateProperty,
        modelName,
        propertyName,
        value: property,
      }),
      getModel: (modelName: string) => ({
        queryType: ExternalControllerQueryType.GetModel,
        modelName,
      }),
      getProperty: (modelName: string, propertyName: string) => ({
        queryType: ExternalControllerQueryType.GetProperty,
        modelName,
        propertyName,
      }),
      listModels: () => ({
        queryType: ExternalControllerQueryType.ListModels,
      }),
      listProperties: (modelName: string) => ({
        queryType: ExternalControllerQueryType.ListProperties,
        modelName,
      }),
      bulkAddModels: (models: ModelInterface[]) => ({
        queryType: ExternalControllerQueryType.BulkAddModels,
        models,
      }),
    }),
    []
  );

  return queryBuilder;
};
