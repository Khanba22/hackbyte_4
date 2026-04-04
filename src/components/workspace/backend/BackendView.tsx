"use client";
import React, { useMemo, useState, useRef, useCallback, useEffect, useTransition, startTransition } from "react";
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type NodeChange,
  type Connection,
  applyNodeChanges,
  applyEdgeChanges,
  ConnectionLineType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useTheme } from "@/context/ThemeContext";
import { useFlow } from "@/context/FlowContext";
import { useSystemState, useCommandExecution, useEndpointOperations, useFunctionOperations, useServiceOperations, useMiddlewareOperations } from "@/hooks/useStateManagement";
import { handleEdgeConnection, type ConnectionHandlerConfig } from "@/utils/backend/edgeConnectionHandler";
import { useStateManager } from "@/context/StateManagerContext";
import { StateCommand, CommandAction } from "@/interfaces/stateManagement/CommandInterfaces";
import { useSearchParams, usePathname } from "next/navigation";
import BackendModelNode from "./BackendNodes/BackendModelNode";
import BackendFunctionNode from "./BackendNodes/BackendFunctionNode";
import BackendMiddlewareNode from "./BackendNodes/BackendMiddlewareNode";
import BackendServiceNode from "./BackendNodes/BackendServiceNode";
import BackendEndpointNode from "./BackendNodes/BackendEndpointNode";
import BackendRouteGroupNode from "./BackendNodes/BackendRouteGroupNode";
import { backendViewData } from "@/data/backendViewData";
import { BackendEntitiesData } from "@/data/backendEntitiesData";
import { generateBackendViewLayout, getFunctionsForModel } from "@/utils/backend/backendViewLayout";
import { syncDatabaseToBackend, syncDatabaseModelsOnly, RouteRelationship } from "@/utils/backend/syncDatabase";
import { SystemState } from "@/interfaces/stateManagement/StateManagerInterfaces";
import { RouteGroupInterface } from "@/interfaces/uiNodeInterfaces/RouteGroupNodeInterface";
import { EndPointInterface, HttpMethod } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { BackendModel } from "@/data/backendViewData";
import { VisualDesignSchema, getEndpointVisualConfig, getEntityColor } from "@/constants/backend/backendEntityColors";
import { motion } from "framer-motion";
import { RefreshCw, Rows3, Save, RotateCcw, LayoutGrid } from "lucide-react";
import BackendDrawer from "./BackendDrawer";
import BackendModelGroupNode from "./BackendNodes/BackendModelGroupNode";
import { ModelGroupInterface } from "@/interfaces/uiNodeInterfaces/ModelGroupNodeInterface";
import { ModelGroupCreationModal } from "./Modals/ModelGroupCreationModal";
import EntityEditDrawer from "./EntityEditDrawer";
import EntityAddButton from "./EntityAddButton";
import { BackendChatPanel, BackendChatToggle } from "./BackendChatPanel";
import { getEdgeStyle, determineConnectionType, type ConnectionType } from "@/config/backendEdgeStyles";
import { FunctionInterface, FunctionAttachmentType, ParameterType } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { Parameters, BackendFunction } from "@/data/backendViewData";

type SyncResult = ReturnType<typeof syncDatabaseToBackend>;

/**
 * Helper to convert BackendFunction to FunctionInterface
 */
function convertBackendFunctionToInterface(
  bf: BackendFunction,
  attachmentType: FunctionAttachmentType
): FunctionInterface {
  return {
    id: bf.id,
    functionName: bf.name,
    description: bf.description,
    implementationSteps: bf.steps,
    inputParameters: [], // Simplified mapping
    output: {
      parameterName: "result",
      parameterType: ParameterType.ANY,
      required: true
    },
    attachmentTypes: [attachmentType],
    sdkUsed: bf.sdkUsed || [],
    servicesNeeded: bf.services || [],
    externalFunctionsNeeded: [],
    isAsync: true,
    modelsRequired: bf.modelsRequired || [], // Include modelsRequired from BackendFunction
    isStaticGenerated: true, // BackendFunctions from sync are statically generated
    updated: false,
    ui: {
      isExpanded: bf.expanded
    }
  };
}

/**
 * Helper to convert FunctionInterface to BackendFunctionNodeData format
 */
function convertFunctionInterfaceToNodeData(func: FunctionInterface): {
  label: string;
  method: string;
  name: string;
  description: string;
  steps: string[];
  services?: string[];
  parameters?: Parameters;
} {
  return {
    label: func.functionName,
    method: "FUNCTION", // Functions don't have HTTP methods, use generic label
    name: func.functionName,
    description: func.description,
    steps: func.implementationSteps || [],
    services: func.sdkUsed || func.servicesNeeded || [],
    parameters: func.inputParameters ? {
      input: {
        [func.functionName]: func.inputParameters.map(param => ({
          name: param.parameterName,
          modelId: "", // Will be populated if needed
          modelName: param.parameterName,
        })),
      },
      output: func.output ? {
        [func.functionName]: [{
          name: func.output.parameterName,
          modelId: "",
          modelName: func.output.parameterName,
        }],
      } : {},
    } : undefined,
  };
}

function buildCommandsFromSyncResult(result: SyncResult): StateCommand[] {
  const commands: StateCommand[] = [];
  const timestamp = () => new Date().toISOString();

  result.backendModels.forEach((model) => {
    commands.push({
      id: `cmd-sync-model-${model.id}`,
      action: CommandAction.SYNC_MODEL,
      target: { model: model.id },
      data: { model },
      timestamp: timestamp(),
    });
  });

  // Function syncing was previously here but has been removed.
  // We prefer to add functions manually or via the UI rather than auto-generating nodes for every backend function.

  result.middlewares.forEach((middleware) => {
    commands.push({
      id: `cmd-add-middleware-${middleware.id}`,
      action: CommandAction.ADD_MIDDLEWARE,
      target: { middleware: middleware.id },
      data: { middleware },
      timestamp: timestamp(),
    });
  });

  result.services.forEach((service) => {
    // Add service command
    commands.push({
      id: `cmd-add-service-${service.id}`,
      action: CommandAction.ADD_SERVICE,
      target: { service: service.id },
      data: { service },
      timestamp: timestamp(),
    });

    // Extract and add functions from service
    // serviceFunctions are already FunctionInterface objects
    // We do NOT want to add them as separate function entities anymore
    // if (service.serviceFunctions) {
    //   service.serviceFunctions.forEach((func: FunctionInterface) => {
    //     commands.push({
    //       id: `cmd-add-function-${func.id}`,
    //       action: CommandAction.ADD_FUNCTION,
    //       target: { functionId: func.id },
    //       functionObject: func,
    //       timestamp: timestamp(),
    //     });
    //   });
    // }
  });

  result.endpoints.forEach((endpoint) => {
    commands.push({
      id: `cmd-add-endpoint-${endpoint.id}`,
      action: CommandAction.ADD_ENDPOINT,
      target: {
        endpoint: {
          name: endpoint.id,
          method: endpoint.method,
          path: endpoint.path,
        },
      },
      data: { endpoint },
      timestamp: timestamp(),
    });
  });

  return commands;
}

const nodeTypes = {
  backendModel: BackendModelNode as React.ComponentType<any>,
  backendFunction: BackendFunctionNode as React.ComponentType<any>,
  backendMiddleware: BackendMiddlewareNode as React.ComponentType<any>,
  backendService: BackendServiceNode as React.ComponentType<any>,
  backendEndpoint: BackendEndpointNode as React.ComponentType<any>,
  backendRouteGroup: BackendRouteGroupNode as React.ComponentType<any>,
  backendModelGroup: BackendModelGroupNode as React.ComponentType<any>,
};

/**
 * Generate layout for all backend entities (Models, Services, Middlewares, Endpoints, Route Groups)
 * Balanced hierarchical layout:
 * - Top: Models arranged horizontally, far apart
 * - Second level: Services arranged horizontally
 * - Third level: Middlewares arranged horizontally
 * - Bottom: Endpoints (routes) in balanced tree structure, aligned with each model above
 * - Route Groups replace individual endpoints that are merged
 */
function generateBackendEntitiesLayout(
  data: BackendEntitiesData,
  routeGroups: RouteGroupInterface[] = [],
  savedNodePositions: Record<string, { x: number; y: number }> = {},
  modelGroups: ModelGroupInterface[] = [],
  onGroupModels?: (modelId: string) => void,
  onToggleNodeExpansion?: (nodeId: string, expanded: boolean) => void,
  expandedNodeIds?: Set<string>,
  onUpdateMiddleware?: (id: string, updates: Partial<MiddlewareInterface>) => Promise<any> | void,
  onUnmergeRoute?: (routeGroupId: string) => void,
  onEditEntity?: (entityType: "endpoint" | "service" | "function" | "middleware", entityId: string) => void
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  // Track added endpoint nodes to prevent duplicates
  const addedEndpointNodeIds = new Set<string>();

  // Layout constants - Models at top, then Services, then Middlewares, then Endpoints (routes)
  const TOP_Y = 100; // Top of canvas

  // Models at the very top
  const MODELS_Y = TOP_Y;
  const MODEL_SPACING = 1300; // Horizontal spacing between models (far apart)

  // Services below models
  const SERVICES_Y = MODELS_Y + 350;
  const SERVICE_SPACING = 300; // Horizontal spacing between services

  // Middlewares below services
  const MIDDLEWARES_Y = SERVICES_Y + 350;
  const MIDDLEWARE_SPACING = 600; // Horizontal spacing between middlewares

  // Endpoints (routes) below middlewares
  const ENDPOINTS_START_Y = MIDDLEWARES_Y + 500;

  // Tree structure constants for balanced endpoint tree
  const TREE_LEVEL_1_Y_OFFSET = 100; // First level of tree from endpoints start
  const TREE_LEVEL_2_Y_OFFSET = 200; // Second level of tree from endpoints start
  const TREE_SPREAD_RADIUS = 370; // How far endpoints spread horizontally from model center

  // Calculate center X for centering the models
  const totalModelsWidth = (data.models.length - 1) * MODEL_SPACING;
  const canvasCenterX = 1200; // Approximate center, will adjust based on actual needs
  const modelsStartX = canvasCenterX - (totalModelsWidth / 2);

  // Get set of endpoint IDs that are in route groups (should be excluded from individual endpoint rendering)
  const endpointsInRouteGroups = new Set<string>();
  routeGroups.forEach(rg => {
    rg.endpointIds.forEach(epId => endpointsInRouteGroups.add(epId));
  });

  // Create a map of modelId to endpoints using modelsRequired array from endpoints
  const endpointsByModel = new Map<string, EndPointInterface[]>();

  // Filter out auth endpoints from model-based grouping (they'll be positioned separately)
  const authEndpointsIds = new Set<string>();
  data.endpoints.forEach((e: EndPointInterface) => {
    if (e.path?.startsWith("/api/auth") || e.tags?.includes("auth")) {
      authEndpointsIds.add(e.id);
    }
  });

  // Group endpoints by model using modelsRequired array
  data.endpoints.forEach((endpoint: EndPointInterface) => {
    // Skip auth endpoints and endpoints that are in route groups
    if (authEndpointsIds.has(endpoint.id) || endpointsInRouteGroups.has(endpoint.id)) return;

    // Use modelsRequired array if available
    if (endpoint.modelsRequired && endpoint.modelsRequired.length > 0) {
      endpoint.modelsRequired.forEach((modelId: string) => {
        if (!endpointsByModel.has(modelId)) {
          endpointsByModel.set(modelId, []);
        }
        const modelEndpoints = endpointsByModel.get(modelId)!;
        if (!modelEndpoints.find((e) => e.id === endpoint.id)) {
          modelEndpoints.push(endpoint);
        }
      });
    } else if (endpoint.modelName && data.models.length > 0) {
      // Fallback: use modelName and find matching model ID
      const model = data.models.find((m) => m.name === endpoint.modelName);
      if (model) {
        const modelId = model.id;
        if (!endpointsByModel.has(modelId)) {
          endpointsByModel.set(modelId, []);
        }
        const modelEndpoints = endpointsByModel.get(modelId)!;
        if (!modelEndpoints.find((e) => e.id === endpoint.id)) {
          modelEndpoints.push(endpoint);
        }
      }
    }
  });

  // Place any endpoints without modelsRequired under first model as fallback (excluding auth endpoints and route group endpoints)
  const assignedEndpointIds = new Set<string>();
  endpointsByModel.forEach((endpoints) => {
    endpoints.forEach((e) => assignedEndpointIds.add(e.id));
  });

  const unassignedEndpoints = data.endpoints.filter((e: EndPointInterface) =>
    !assignedEndpointIds.has(e.id) &&
    !authEndpointsIds.has(e.id) &&
    !endpointsInRouteGroups.has(e.id)
  );

  if (unassignedEndpoints.length > 0 && data.models.length > 0) {
    // Assign to first model
    const firstModelId = data.models[0].id;
    const existing = endpointsByModel.get(firstModelId) || [];
    endpointsByModel.set(firstModelId, [...existing, ...unassignedEndpoints]);
  }

  // Store model positions for endpoint alignment
  const modelPositions = new Map<string, { x: number; y: number }>();

  // === SECTION 1: MODELS ===
  // Identify which models are in groups
  const groupedModelIds = new Set<string>();
  modelGroups.forEach(g => g.modelIds.forEach(id => groupedModelIds.add(id)));

  // 1a. Render Model Groups
  const groupNodePositions = new Map<string, { x: number; y: number }>();
  let currentModelX = modelsStartX;

  // Create a helper to map model ID to its group ID (if any) and handle (for layouts/edges)
  const modelIdToNodeMap = new Map<string, string>(); // modelId -> nodeId (individual or group)

  modelGroups.forEach((group, index) => {
    const groupNodeId = `model-group-${group.id}`;
    const x = currentModelX;
    const y = MODELS_Y;

    // Increment X for next item
    currentModelX += MODEL_SPACING; // Or maybe wider for groups?

    // Map all contained models to this group node
    group.modelIds.forEach(mId => modelIdToNodeMap.set(mId, groupNodeId));

    // Get full model objects for this group
    const groupModels = data.models.filter(m => group.modelIds.includes(m.id));

    nodes.push({
      id: groupNodeId,
      type: "backendModelGroup",
      position: savedNodePositions[groupNodeId] || { x, y },
      draggable: true,
      data: {
        modelGroup: group,
        label: group.name,
        id: groupNodeId,
        theme: getEntityColor("model"),
        models: groupModels,
        isExpanded: group.ui?.isExpanded ?? true,
      }
    });

    // Populate virtual positions for endpoints layout
    // We can distribute them virtually around the group node
    groupModels.forEach((model, mIndex) => {
      // Small offset to separate them if needed, or just map all to group position
      modelPositions.set(model.id, { x: x + (mIndex * 20), y: MODELS_Y });
    });
  });

  // 1b. Render Individual Models (not in any group)
  const individualModels = data.models.filter(m => !groupedModelIds.has(m.id));

  individualModels.forEach((model, index) => {
    const x = currentModelX;
    const y = MODELS_Y;
    currentModelX += MODEL_SPACING;

    modelIdToNodeMap.set(model.id, `model-${model.id}`);
    modelPositions.set(model.id, { x, y });

    nodes.push({
      id: `model-${model.id}`,
      type: "backendModel",
      position: savedNodePositions[`model-${model.id}`] || { x, y },
      draggable: true,
      data: {
        label: model.name,
        name: model.name,
        schema: model.schema,
        theme: getEntityColor("model", undefined, model.id),
        onGroupModels: () => onGroupModels?.(model.id), // Pass specific model ID so we can select it (optional)
      },
    });
  });

  // === SECTION 2: SERVICES - Horizontal array below models (large size) ===
  // Deduplicate services by ID (services are global, not per model)
  const uniqueServices = Array.from(
    new Map(data.services.map((svc) => [svc.id, svc])).values()
  );

  const totalServicesWidth = (uniqueServices.length - 1) * SERVICE_SPACING;
  const servicesStartX = canvasCenterX - (totalServicesWidth / 2);

  // Store service positions for function positioning
  const servicePositions = new Map<string, { x: number; y: number }>();

  uniqueServices.forEach((service, index) => {
    const x = servicesStartX + index * SERVICE_SPACING;
    const y = SERVICES_Y;

    servicePositions.set(service.id, { x, y });

    nodes.push({
      id: `service-${service.id}`,
      type: "backendService",
      position: savedNodePositions[`service-${service.id}`] || { x, y },
      draggable: true,
      style: { width: 250, minHeight: 180 }, // Larger size to stand out
      data: {
        service: {
          ...service,
          ui: {
            ...service.ui,
            nodeWidth: 280, // Larger width for services
            nodeMinHeight: 200, // Larger min height for services
          },
        },
        label: service.serviceName,
        id: service.id,
        theme: getEntityColor("service"), // Always use single color for all services
        isExpanded: expandedNodeIds ? expandedNodeIds.has(`service-${service.id}`) : (service.ui?.isExpanded ?? true),
        setModelNodeExpanded: onToggleNodeExpansion,
      },
    });
  });

  // === SECTION 3: MIDDLEWARES - Horizontal array below services (large size) ===
  // Deduplicate middlewares by ID (middlewares are global, not per model)
  const uniqueMiddlewares = Array.from(
    new Map(data.middlewares.map((mw) => [mw.id, mw])).values()
  );

  const totalMiddlewaresWidth = (uniqueMiddlewares.length - 1) * MIDDLEWARE_SPACING;
  const middlewaresStartX = canvasCenterX - (totalMiddlewaresWidth / 2);

  // Store middleware positions for function positioning
  const middlewarePositions = new Map<string, { x: number; y: number }>();

  uniqueMiddlewares.forEach((middleware, index) => {
    const x = middlewaresStartX + index * MIDDLEWARE_SPACING;
    const y = MIDDLEWARES_Y;

    middlewarePositions.set(middleware.id, { x, y });

    nodes.push({
      id: `middleware-${middleware.id}`,
      type: "backendMiddleware",
      position: savedNodePositions[`middleware-${middleware.id}`] || { x, y },
      draggable: true,
      style: { width: 250, minHeight: 180 }, // Larger size to stand out
      data: {
        middleware: {
          ...middleware,
          ui: {
            ...middleware.ui,
            nodeWidth: 280, // Larger width for middlewares
            nodeMinHeight: 200, // Larger min height for middlewares
          },
        },
        label: middleware.middlewareName,
        id: middleware.id,
        theme: getEntityColor("middleware"), // Always use single color for all middlewares
        isExpanded: expandedNodeIds ? expandedNodeIds.has(`middleware-${middleware.id}`) : (middleware.ui?.isExpanded ?? true),
        setModelNodeExpanded: onToggleNodeExpansion,
        updateFunctionIds: (nodeId: string, functionIds: string[]) => onUpdateMiddleware?.(middleware.id, { functionIds }),
      },
    });
  });

  // === SECTION 3b: STANDALONE FUNCTIONS ===
  // Render functions that are NOT attached to any Service or Middleware
  const attachedFunctionIds = new Set<string>();

  // 1. Collect functions attached to Services
  data.services.forEach(service => {
    if (service.serviceFunctions) {
      service.serviceFunctions.forEach(f => attachedFunctionIds.add(f.id));
    }
    if (service.functionIds) {
      service.functionIds.forEach(id => attachedFunctionIds.add(id));
    }
  });

  // 2. Collect functions attached to Middlewares
  // We do NOT want to hide functions that are attached to middlewares,
  // as they should remain visible on the graph and connected via edges.
  // data.middlewares.forEach(mw => {
  //   if (mw.functionId) attachedFunctionIds.add(mw.functionId);
  // });

  // 3. Filter standalone functions
  const standaloneFunctions = data.functions.filter(f => !attachedFunctionIds.has(f.id));

  // 4. Render Standalone Functions
  if (standaloneFunctions.length > 0) {
    const FUNCTIONS_Y = MIDDLEWARES_Y + 250;
    const FUNCTION_SPACING = 300;
    const totalFuncWidth = (standaloneFunctions.length - 1) * FUNCTION_SPACING;
    const funcStartX = canvasCenterX - (totalFuncWidth / 2);

    standaloneFunctions.forEach((func, index) => {
      const x = funcStartX + index * FUNCTION_SPACING;
      const y = FUNCTIONS_Y;

      nodes.push({
        id: `function-${func.id}`,
        type: "backendFunction",
        position: savedNodePositions[`function-${func.id}`] || { x, y },
        draggable: true,
        data: {
          ...convertFunctionInterfaceToNodeData(func),
          isExpanded: expandedNodeIds ? expandedNodeIds.has(`function-${func.id}`) : (func.ui?.isExpanded ?? true),
          theme: getEntityColor("function"),
          onToggleExpand: (id: string, expanded: boolean) => {
            onToggleNodeExpansion?.(id, expanded);
          }
        }
      });
    });

    // Update ENDPOINTS_START_Y to be below functions
    // (This variable is locally scoped in the original file, need to ensure it propagates or we handle overlap manually? 
    // Actually ENDPOINTS_START_Y was hardcoded constant in original file but 'finalEndpointsStartY' is used below.
    // We must ensure this section runs BEFORE finalEndpointsStartY is calculated/used or update it if possible.
    // Looking at source, SECTION 3c uses SERVICES_Y + 250...
    // If we put functions there, they might overlap with Auth Routes.
    // Let's ensure spacing.)
  }


  // === SECTION 3c: AUTH ENDPOINTS - Below services (when authentication is enabled) ===
  // Filter auth endpoints (those with path starting with /api/auth), excluding those in route groups
  const authEndpoints = data.endpoints.filter((endpoint: EndPointInterface) =>
    (endpoint.path?.startsWith("/api/auth") || endpoint.tags?.includes("auth")) &&
    !endpointsInRouteGroups.has(endpoint.id)
  );

  // Adjust ENDPOINTS_START_Y if auth routes are present
  let finalEndpointsStartY = ENDPOINTS_START_Y;

  // Adjust for Standalone Functions
  if (standaloneFunctions.length > 0) {
    finalEndpointsStartY = MIDDLEWARES_Y + 250 + 400; // Functions Y + space
  }

  if (authEndpoints.length > 0) {
    const AUTH_ROUTES_Y = SERVICES_Y + 250; // Below services (increased gap)
    const AUTH_ROUTE_SPACING = 350; // Horizontal spacing between auth routes
    const totalAuthWidth = (authEndpoints.length - 1) * AUTH_ROUTE_SPACING;
    const authRoutesStartX = canvasCenterX - (totalAuthWidth / 2);

    authEndpoints.forEach((endpoint, index) => {
      const endpointNodeId = `endpoint-${endpoint.id}`;
      if (addedEndpointNodeIds.has(endpointNodeId)) return;
      addedEndpointNodeIds.add(endpointNodeId);

      const x = authRoutesStartX + index * AUTH_ROUTE_SPACING;
      const y = AUTH_ROUTES_Y;

      nodes.push({
        id: endpointNodeId,
        type: "backendEndpoint",
        position: savedNodePositions[endpointNodeId] || { x, y },
        draggable: true,
        data: {
          endpoint,
          label: endpoint.name,
          id: endpoint.id,
          theme: getEntityColor("endpoint", endpoint.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE"), // Always use method-based color
          isExpanded: endpoint.ui?.isExpanded ?? true,
        },
      });
    });

    // Update ENDPOINTS_START_Y to account for auth routes
    finalEndpointsStartY = AUTH_ROUTES_Y + 250; // Increased gap below auth routes
  }

  // === SECTION 4: ENDPOINTS - Balanced tree structure aligned with each model (below auth routes if present) ===
  /**
   * Balanced tree structure for 5 endpoints:
   * 
   *     [Model]
   *        │
   *    ┌───┼───┐
   *    │   │   │
   *   [E1][E2][E3]
   *        │
   *     ┌──┴──┐
   *     │     │
   *    [E4]  [E5]
   */
  data.models.forEach((model) => {
    const modelPos = modelPositions.get(model.id);
    if (!modelPos) return;

    const modelEndpoints = (endpointsByModel.get(model.id) || []).filter(ep => !endpointsInRouteGroups.has(ep.id));
    const endpointsToShow = modelEndpoints.slice(0, 5);

    if (endpointsToShow.length === 0) return;

    // Balanced tree configuration for 5 endpoints
    const treeConfig = [
      // Level 1: Three endpoints spread evenly
      { endpointIndex: 0, x: -TREE_SPREAD_RADIUS, y: TREE_LEVEL_1_Y_OFFSET },      // E1: left
      { endpointIndex: 1, x: 0, y: TREE_LEVEL_1_Y_OFFSET },                         // E2: center
      { endpointIndex: 2, x: TREE_SPREAD_RADIUS, y: TREE_LEVEL_1_Y_OFFSET },       // E3: right

      // Level 2: Two endpoints branching from center (E2)
      { endpointIndex: 3, x: -TREE_SPREAD_RADIUS * 0.5, y: TREE_LEVEL_2_Y_OFFSET }, // E4: left branch
      { endpointIndex: 4, x: TREE_SPREAD_RADIUS * 0.5, y: TREE_LEVEL_2_Y_OFFSET },  // E5: right branch
    ];

    endpointsToShow.forEach((endpoint, index) => {
      // Skip endpoints that are in route groups
      if (endpointsInRouteGroups.has(endpoint.id)) return;

      const endpointNodeId = `endpoint-${endpoint.id}`;
      if (addedEndpointNodeIds.has(endpointNodeId)) return;
      addedEndpointNodeIds.add(endpointNodeId);

      const config = treeConfig[index];
      if (!config) return;

      const x = modelPos.x + config.x;
      const y = finalEndpointsStartY + config.y;

      nodes.push({
        id: endpointNodeId,
        type: "backendEndpoint",
        position: savedNodePositions[endpointNodeId] || { x, y },
        draggable: true,
        data: {
          endpoint,
          label: endpoint.name,
          id: endpoint.id,
          theme: getEntityColor("endpoint", endpoint.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE"), // Always use method-based color
          isExpanded: endpoint.ui?.isExpanded ?? true,
        },
      });
    });

    // Handle additional endpoints beyond 5 (arrange them in additional tree levels)
    if (modelEndpoints.length > 5) {
      const remainingEndpoints = modelEndpoints.slice(5).filter(ep => !endpointsInRouteGroups.has(ep.id));
      remainingEndpoints.forEach((endpoint, index) => {
        // Skip endpoints that are in route groups
        if (endpointsInRouteGroups.has(endpoint.id)) return;

        const endpointNodeId = `endpoint-${endpoint.id}`;
        if (addedEndpointNodeIds.has(endpointNodeId)) return;
        addedEndpointNodeIds.add(endpointNodeId);

        // Arrange additional endpoints to the right of the main tree
        const x = modelPos.x + TREE_SPREAD_RADIUS * 1.5 + (index % 3) * 180;
        const y = finalEndpointsStartY + TREE_LEVEL_2_Y_OFFSET + Math.floor(index / 3) * 150;

        nodes.push({
          id: endpointNodeId,
          type: "backendEndpoint",
          position: { x, y },
          draggable: true,
          data: {
            endpoint,
            label: endpoint.name,
            id: endpoint.id,
            theme: getEntityColor("endpoint", endpoint.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE"), // Always use method-based color
            isExpanded: endpoint.ui?.isExpanded ?? true,
          },
        });
      });
    }
  });

  // === SECTION 5: ROUTE GROUPS - Replace merged endpoints ===
  // Place route groups in the same area as endpoints
  routeGroups.forEach((routeGroup, index) => {
    // Find the first model that has endpoints in this route group
    let targetModelPos = modelPositions.get(data.models[0]?.id);
    if (targetModelPos && data.models.length > 0) {
      // Try to find a model that has endpoints in this route group
      for (const model of data.models) {
        const modelEndpoints = endpointsByModel.get(model.id) || [];
        if (modelEndpoints.some(ep => routeGroup.endpointIds.includes(ep.id))) {
          const pos = modelPositions.get(model.id);
          if (pos) {
            targetModelPos = pos;
            break;
          }
        }
      }
    }

    if (targetModelPos) {
      // Position route groups to the right of the main endpoint tree
      const x = targetModelPos.x + TREE_SPREAD_RADIUS * 2 + (index % 2) * 400;
      const y = finalEndpointsStartY + TREE_LEVEL_1_Y_OFFSET + Math.floor(index / 2) * 200;

      // Get all endpoints in this route group
      const groupEndpoints = data.endpoints.filter(ep => routeGroup.endpointIds.includes(ep.id));

      nodes.push({
        id: `route-group-${routeGroup.id}`,
        type: "backendRouteGroup",
        position: savedNodePositions[`route-group-${routeGroup.id}`] || { x, y },
        draggable: true,
        data: {
          routeGroup,
          label: routeGroup.path,
          id: routeGroup.id,
          theme: getEntityColor("endpoint"),
          isExpanded: routeGroup.ui?.isExpanded ?? true,
          endpoints: groupEndpoints,
          setModelNodeExpanded: onToggleNodeExpansion,
          onUnmerge: onUnmergeRoute,
          onEdit: onEditEntity ? (endpointId: string) => onEditEntity("endpoint", endpointId) : undefined,
        },
      });
    }
  });

  // Handle any endpoints that weren't assigned to any model and aren't in route groups
  data.endpoints.forEach((endpoint: EndPointInterface) => {
    if (!nodes.find((n) => n.id === `endpoint-${endpoint.id}`) && !endpointsInRouteGroups.has(endpoint.id)) {
      // Place unassigned endpoints aligned with the first model
      if (data.models.length > 0) {
        const firstModelPos = modelPositions.get(data.models[0].id);
        if (firstModelPos) {
          const nodeId = `endpoint-${endpoint.id}`;
          if (!addedEndpointNodeIds.has(nodeId)) {
            const unassignedCount = nodes.filter((n) => n.type === "backendEndpoint" && !endpointsByModel.get(data.models[0].id)?.find(e => e.id === n.id.replace('endpoint-', ''))).length;
            const x = firstModelPos.x + TREE_SPREAD_RADIUS * 1.5;
            const y = finalEndpointsStartY + TREE_LEVEL_2_Y_OFFSET + (unassignedCount * 150);

            addedEndpointNodeIds.add(nodeId);

            nodes.push({
              id: nodeId,
              type: "backendEndpoint",
              position: { x, y },
              draggable: true,
              data: {
                endpoint,
                label: endpoint.name,
                id: endpoint.id,
                theme: getEntityColor("endpoint", endpoint.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE"), // Always use method-based color
                isExpanded: endpoint.ui?.isExpanded ?? true,
              },
            });
          }
        }
      }
    }
  });

  // ==================== EDGE GENERATION BASED ON REQUIREMENT ARRAYS ====================
  // Systematic edge creation based on requirement arrays in each entity type

  // Helper function to create an edge with proper styling based on connection type
  const createEdge = (
    sourceNodeId: string,
    targetNodeId: string,
    sourceHandle: string,
    targetHandle: string,
    connectionType: ConnectionType,
    edgeId: string,
    sourceNodeType?: string,
    targetNodeType?: string
  ): Edge => {
    const styleConfig = getEdgeStyle(connectionType);

    // Build style object with all properties
    const edgeStyle: React.CSSProperties = {
      stroke: styleConfig.stroke,
      strokeWidth: styleConfig.strokeWidth,
      ...(styleConfig.strokeDasharray && {
        strokeDasharray: styleConfig.strokeDasharray,
      }),
      ...(styleConfig.style || {}),
    };

    return {
      id: edgeId,
      source: sourceNodeId,
      target: targetNodeId,
      sourceHandle,
      targetHandle,
      type: styleConfig.type,
      animated: styleConfig.animated ?? false,
      style: edgeStyle,
      data: {
        connectionType, // Store connection type for reference
      },
    };
  };

  // Helper function to get service function handle
  const getServiceFunctionHandle = (
    service: any, // ServiceInterface
    endpoint: EndPointInterface
  ): string => {
    const serviceNodeId = `service-${service.id}`;
    const serviceFunction = service.serviceFunctions?.find(
      (f: { id: string }) => f.id === endpoint.functionId
    );
    return serviceFunction
      ? `service-function-${serviceFunction.id}`
      : `${serviceNodeId}-service-source`;
  };

  // 1. Create edges for ENDPOINTS based on requirement arrays (only for endpoints NOT in route groups)
  data.endpoints.forEach((endpoint: EndPointInterface) => {
    // Skip endpoints that are in route groups - they'll be handled separately
    if (endpointsInRouteGroups.has(endpoint.id)) return;

    const endpointNodeId = `endpoint-${endpoint.id}`;
    const endpointNode = nodes.find((n) => n.id === endpointNodeId);

    if (!endpointNode) return;

    // 1a. Models required by endpoint (top center handle)
    if (endpoint.modelsRequired && endpoint.modelsRequired.length > 0) {
      endpoint.modelsRequired.forEach((modelId: string) => {
        // Find node for this model
        let actualModelNodeId: string | undefined;
        let modelNode: Node | undefined;

        // Check if map populated (it should be)
        if (modelIdToNodeMap.has(modelId)) {
          actualModelNodeId = modelIdToNodeMap.get(modelId);
          modelNode = nodes.find(n => n.id === actualModelNodeId);
        } else {
          // Fallback logic
          const modelNodeIdLower = `model-${modelId.toLowerCase()}`;
          const modelNodeIdOriginal = `model-${modelId}`;
          if (nodes.find(n => n.id === modelNodeIdLower)) actualModelNodeId = modelNodeIdLower;
          else if (nodes.find(n => n.id === modelNodeIdOriginal)) actualModelNodeId = modelNodeIdOriginal;

          if (actualModelNodeId) modelNode = nodes.find(n => n.id === actualModelNodeId);
        }




        if (modelNode) {
          let sourceHandle = `${actualModelNodeId}-model-source`;

          if (modelNode.type === 'backendModelGroup') {
            sourceHandle = `model-${modelId}-model-source`;
          }
          const targetHandle = `${endpointNodeId}-model-target`;
          const edgeId = `edge-${actualModelNodeId}-${endpointNodeId}-model`;

          const existingEdge = edges.find((e) => e.id === edgeId);

          if (!existingEdge && actualModelNodeId) {
            const newEdge = createEdge(
              actualModelNodeId,
              endpointNodeId,
              sourceHandle,
              targetHandle,
              "model-to-endpoint",
              edgeId,
              modelNode.type,
              "backendEndpoint"
            );
            edges.push(newEdge);
          }
        }
      });
    }

    // 1b. Middlewares required by endpoint (top right handle)
    // Support both middlewareIds (primary) and middlewareRequired (deprecated)
    const endpointMiddlewares = endpoint.middlewareIds || (endpoint as any).middlewareRequired || [];
    if (endpointMiddlewares.length > 0) {
      endpointMiddlewares.forEach((middlewareId: string) => {
        const middlewareNodeId = `middleware-${middlewareId}`;
        const middlewareNode = nodes.find((n) => n.id === middlewareNodeId);

        if (middlewareNode) {
          const edgeId = `edge-${middlewareNodeId}-${endpointNodeId}-middleware`;
          const existingEdge = edges.find((e) => e.id === edgeId);

          if (!existingEdge) {
            const newEdge = createEdge(
              middlewareNodeId,
              endpointNodeId,
              `${middlewareNodeId}-middleware-source`,
              `${endpointNodeId}-middleware-target`,
              "middleware-to-endpoint",
              edgeId,
              "backendMiddleware",
              "backendEndpoint"
            );
            edges.push(newEdge);
          }
        }
      });
    }

    // 1c. Services required by endpoint (top left handle)
    if (endpoint.servicesRequired && endpoint.servicesRequired.length > 0) {
      endpoint.servicesRequired.forEach((serviceId: string) => {
        const service = uniqueServices.find((s) => s.id === serviceId);

        if (service) {
          const serviceNodeId = `service-${service.id}`;
          const serviceNode = nodes.find((n) => n.id === serviceNodeId);

          if (serviceNode) {
            const edgeId = `edge-${serviceNodeId}-${endpointNodeId}-service`;
            const existingEdge = edges.find((e) => e.id === edgeId);

            if (!existingEdge) {
              const sourceHandle = getServiceFunctionHandle(service, endpoint);

              // Determine if this is a service function or regular service connection
              const connectionType: ConnectionType = sourceHandle.includes("service-function-")
                ? "service-function-to-endpoint"
                : "service-to-endpoint";

              const newEdge = createEdge(
                serviceNodeId,
                endpointNodeId,
                sourceHandle,
                `${endpointNodeId}-service-target`,
                connectionType,
                edgeId,
                "backendService",
                "backendEndpoint"
              );
              edges.push(newEdge);
            }
          }
        }
      });
    }
  });

  // 1d. Create edges for ROUTE GROUPS - connect models, middlewares, and services to route groups
  routeGroups.forEach((routeGroup) => {
    const routeGroupNodeId = `route-group-${routeGroup.id}`;
    const routeGroupNode = nodes.find((n) => n.id === routeGroupNodeId);

    if (!routeGroupNode) return;

    // Get all endpoints in this route group
    const groupEndpoints = data.endpoints.filter(ep => routeGroup.endpointIds.includes(ep.id));

    groupEndpoints.forEach((endpoint: EndPointInterface) => {
      // 1d.1. Models required by endpoint -> route group
      if (endpoint.modelsRequired && endpoint.modelsRequired.length > 0) {
        endpoint.modelsRequired.forEach((modelId: string) => {
          // Try both lowercase and original format
          const modelNodeIdLower = `model-${modelId.toLowerCase()}`;
          const modelNodeIdOriginal = `model-${modelId}`;

          let modelNode = nodes.find((n) => n.id === modelNodeIdLower);
          let actualModelNodeId = modelNodeIdLower;

          if (!modelNode) {
            modelNode = nodes.find((n) => n.id === modelNodeIdOriginal);
            actualModelNodeId = modelNodeIdOriginal;
          }

          // Check for node in map (grouped or individual fallback)
          if (!modelNode && modelIdToNodeMap.has(modelId)) {
            const mappedId = modelIdToNodeMap.get(modelId);
            if (mappedId) {
              actualModelNodeId = mappedId;
              modelNode = nodes.find(n => n.id === actualModelNodeId);
            }
          }

          if (modelNode && actualModelNodeId) {
            const sourceHandle = `model-${modelId}-model-source`;
            const targetHandle = `${routeGroupNodeId}-${endpoint.id}-model-target`;
            const edgeId = `edge-${actualModelNodeId}-${routeGroupNodeId}-${endpoint.id}-model`;

            const existingEdge = edges.find((e) => e.id === edgeId);

            if (!existingEdge) {
              const newEdge = createEdge(
                actualModelNodeId,
                routeGroupNodeId,
                sourceHandle,
                targetHandle,
                "model-to-endpoint",
                edgeId,
                "backendModel",
                "backendRouteGroup"
              );
              edges.push(newEdge);
            }
          }
        });
      }

      // 1d.2. Middlewares required by endpoint -> route group
      // Support both middlewareIds (primary) and middlewareRequired (deprecated)
      const routeEndpointMiddlewares = endpoint.middlewareIds || (endpoint as any).middlewareRequired || [];
      if (routeEndpointMiddlewares.length > 0) {
        routeEndpointMiddlewares.forEach((middlewareId: string) => {
          const middlewareNodeId = `middleware-${middlewareId}`;
          const middlewareNode = nodes.find((n) => n.id === middlewareNodeId);

          if (middlewareNode) {
            const edgeId = `edge-${middlewareNodeId}-${routeGroupNodeId}-${endpoint.id}-middleware`;
            const existingEdge = edges.find((e) => e.id === edgeId);

            if (!existingEdge) {
              const newEdge = createEdge(
                middlewareNodeId,
                routeGroupNodeId,
                `${middlewareNodeId}-middleware-source`,
                `${routeGroupNodeId}-${endpoint.id}-middleware-target`,
                "middleware-to-endpoint",
                edgeId,
                "backendMiddleware",
                "backendRouteGroup"
              );
              edges.push(newEdge);
            }
          }
        });
      }

      // 1d.3. Services required by endpoint -> route group
      if (endpoint.servicesRequired && endpoint.servicesRequired.length > 0) {
        endpoint.servicesRequired.forEach((serviceId: string) => {
          const service = uniqueServices.find((s) => s.id === serviceId);

          if (service) {
            const serviceNodeId = `service-${service.id}`;
            const serviceNode = nodes.find((n) => n.id === serviceNodeId);

            if (serviceNode) {
              const edgeId = `edge-${serviceNodeId}-${routeGroupNodeId}-${endpoint.id}-service`;
              const existingEdge = edges.find((e) => e.id === edgeId);

              if (!existingEdge) {
                const sourceHandle = getServiceFunctionHandle(service, endpoint);

                // Determine if this is a service function or regular service connection
                const connectionType: ConnectionType = sourceHandle.includes("service-function-")
                  ? "service-function-to-endpoint"
                  : "service-to-endpoint";

                const newEdge = createEdge(
                  serviceNodeId,
                  routeGroupNodeId,
                  sourceHandle,
                  `${routeGroupNodeId}-${endpoint.id}-service-target`,
                  connectionType,
                  edgeId,
                  "backendService",
                  "backendRouteGroup"
                );
                edges.push(newEdge);
              }
            }
          }
        });
      }
    });
  });

  // 2. Create edges for MIDDLEWARES based on servicesRequired
  uniqueMiddlewares.forEach((middleware) => {
    const middlewareNodeId = `middleware-${middleware.id}`;
    const middlewareNode = nodes.find((n) => n.id === middlewareNodeId);

    if (!middlewareNode) return;

    if (middleware.servicesRequired && middleware.servicesRequired.length > 0) {
      middleware.servicesRequired.forEach((serviceId: string) => {
        const service = uniqueServices.find((s) => s.id === serviceId);

        if (service) {
          const serviceNodeId = `service-${service.id}`;
          const serviceNode = nodes.find((n) => n.id === serviceNodeId);

          if (serviceNode) {
            const edgeId = `edge-${serviceNodeId}-${middlewareNodeId}-service`;
            const existingEdge = edges.find((e) => e.id === edgeId);

            if (!existingEdge) {
              const newEdge = createEdge(
                serviceNodeId,
                middlewareNodeId,
                `${serviceNodeId}-service-source`,
                `${middlewareNodeId}-service-target`,
                "service-to-middleware",
                edgeId,
                "backendService",
                "backendMiddleware"
              );
              edges.push(newEdge);
            }
          }
        }
      });
    }
  });

  // 3. Create edges for SERVICES based on servicesRequired (orchestration/linked services)
  uniqueServices.forEach((service) => {
    const serviceNodeId = `service-${service.id}`;
    const serviceNode = nodes.find((n) => n.id === serviceNodeId);

    if (!serviceNode) return;

    if (service.servicesRequired && service.servicesRequired.length > 0) {
      service.servicesRequired.forEach((requiredServiceId: string) => {
        const requiredService = uniqueServices.find((s) => s.id === requiredServiceId);

        if (requiredService) {
          const requiredServiceNodeId = `service-${requiredService.id}`;
          const requiredServiceNode = nodes.find((n) => n.id === requiredServiceNodeId);

          if (requiredServiceNode) {
            const edgeId = `edge-${requiredServiceNodeId}-${serviceNodeId}-service`;
            const existingEdge = edges.find((e) => e.id === edgeId);

            if (!existingEdge) {
              const newEdge = createEdge(
                requiredServiceNodeId,
                serviceNodeId,
                `${requiredServiceNodeId}-service-source`,
                `${serviceNodeId}-service-target`,
                "service-to-service",
                edgeId,
                "backendService",
                "backendService"
              );
              edges.push(newEdge);
            }
          }
        }
      });
    }
  });

  // 4. Create edges for SERVICE FUNCTIONS - Connect services to their functions
  uniqueServices.forEach((service) => {
    const serviceNodeId = `service-${service.id}`;
    const serviceNode = nodes.find((n) => n.id === serviceNodeId);
    if (!serviceNode) return;

    // Get all functions attached to this service
    const serviceFunctions: FunctionInterface[] = [];

    if (service.serviceFunctions && service.serviceFunctions.length > 0) {
      serviceFunctions.push(...service.serviceFunctions);
    }

    if (data.functions) {
      data.functions.forEach((func) => {
        const isAttachedToService = func.attachmentTypes?.includes(FunctionAttachmentType.SERVICE) &&
          (service.functionIds?.includes(func.id) ||
            func.servicesNeeded?.includes(service.id) ||
            func.functionName.toLowerCase().includes(service.serviceName.toLowerCase()) ||
            service.serviceName.toLowerCase().includes(func.functionName.toLowerCase()));

        if (isAttachedToService && !serviceFunctions.find(f => f.id === func.id)) {
          serviceFunctions.push(func);
        }
      });
    }

    // Create edges from service to each function
    serviceFunctions.forEach((func) => {
      const functionNodeId = `function-${func.id}`;
      const functionNode = nodes.find((n) => n.id === functionNodeId);
      if (!functionNode) return;

      const edgeId = `edge-${serviceNodeId}-${functionNodeId}-function`;
      const existingEdge = edges.find((e) => e.id === edgeId);
      if (existingEdge) return;

      const serviceFunctionNode = nodes.find((n) => n.id === functionNodeId);
      if (!serviceFunctionNode) return;

      // Get function name from node data or function interface
      const serviceFunctionName = serviceFunctionNode.data?.name || func.functionName || func.id;
      const serviceTargetHandleId = `function-${serviceFunctionName}-target`;

      const newEdge = createEdge(
        serviceNodeId,
        functionNodeId,
        `service-function-${func.id}`, // Use the function handle on service
        serviceTargetHandleId, // Target handle on function (matches BackendFunctionNode handle format)
        "service-to-function",
        edgeId,
        "backendService",
        "backendFunction"
      );
      edges.push(newEdge);
    });
  });

  // 5. Create edges for MIDDLEWARE FUNCTIONS - Connect middlewares to their functions
  uniqueMiddlewares.forEach((middleware) => {
    const middlewareNodeId = `middleware-${middleware.id}`;
    const middlewareNode = nodes.find((n) => n.id === middlewareNodeId);
    if (!middlewareNode) return;

    // Get all functions attached to this middleware
    const middlewareFunctions: FunctionInterface[] = [];

    if (data.functions) {
      data.functions.forEach((func) => {
        // Relax strict attachment type check if explicit ID match exists (check both functionIds array and deprecated functionId)
        const explicitMatch = (middleware.functionIds?.includes(func.id)) || (middleware.functionId === func.id);

        const isAttachedToMiddleware = explicitMatch ||
          (func.attachmentTypes?.includes(FunctionAttachmentType.MIDDLEWARE) &&
            (func.functionName.toLowerCase().includes(middleware.middlewareName.toLowerCase()) ||
              middleware.middlewareName.toLowerCase().includes(func.functionName.toLowerCase())));

        if (isAttachedToMiddleware && !middlewareFunctions.find(f => f.id === func.id)) {
          middlewareFunctions.push(func);
        }
      });
    }

    // Create edges from middleware to each function
    middlewareFunctions.forEach((func) => {
      const functionNodeId = `function-${func.id}`;
      const middlewareFunctionNode = nodes.find((n) => n.id === functionNodeId);
      if (!middlewareFunctionNode) return;

      const edgeId = `edge-${middlewareNodeId}-${functionNodeId}-function`;
      const existingEdge = edges.find((e) => e.id === edgeId);
      if (existingEdge) return;

      // Get function name from node data or function interface
      const middlewareFunctionName = middlewareFunctionNode.data?.name || func.functionName || func.id;

      // Connect Function (Source) to Middleware (Target)
      // This matches the handle types and the user's drag action
      const newEdge = createEdge(
        functionNodeId,
        middlewareNodeId,
        `function-${middlewareFunctionName}-function-source`, // Source handle on function
        `${middlewareNodeId}-function-target`, // Target handle on middleware
        "function-to-middleware",
        edgeId,
        "backendFunction",
        "backendMiddleware"
      );
      edges.push(newEdge);
    });
  });

  // 6. Create edges for SERVICE FUNCTION DEPENDENCIES
  // This regenerates edges from the persisted properties on service functions
  uniqueServices.forEach((service) => {
    const serviceNodeId = `service-${service.id}`;
    const serviceNode = nodes.find((n) => n.id === serviceNodeId);
    if (!serviceNode) return;

    // Iterate through each service function
    service.serviceFunctions?.forEach((func: FunctionInterface) => {
      // 6a. modelsRequired - edges from models to service function
      if (func.modelsRequired && func.modelsRequired.length > 0) {
        if (serviceNode.data.isExpanded) {
          func.modelsRequired.forEach((modelId: string) => {
            // Check individual model node first
            let actualModelNodeId = `model-${modelId}`;
            let modelNode = nodes.find((n) => n.id === actualModelNodeId);

            // Check for grouped model node
            if (!modelNode && modelIdToNodeMap.has(modelId)) {
              const mappedId = modelIdToNodeMap.get(modelId);
              if (mappedId) {
                actualModelNodeId = mappedId;
                modelNode = nodes.find(n => n.id === actualModelNodeId);
              }
            }

            if (modelNode) {
              const edgeId = `edge-${actualModelNodeId}-${serviceNodeId}-${func.id}-model`;
              const existingEdge = edges.find((e) => e.id === edgeId);

              if (!existingEdge) {
                const newEdge = createEdge(
                  actualModelNodeId,
                  serviceNodeId,
                  `model-${modelId}-model-source`,
                  `service-function-model-${func.id}`,
                  "model-to-function",
                  edgeId,
                  modelNode.type as string,
                  "backendService"
                );
                edges.push(newEdge);
              }
            }
          });
        }
      }

      // 6b. servicesNeeded - edges from other services to service function
      if (func.servicesNeeded && func.servicesNeeded.length > 0) {
        if (serviceNode.data.isExpanded) {
          func.servicesNeeded.forEach((requiredServiceId: string) => {
            const requiredServiceNodeId = `service-${requiredServiceId}`;
            const requiredServiceNode = nodes.find((n) => n.id === requiredServiceNodeId);

            if (requiredServiceNode) {
              // Allow same-service self-dependency (removed: && requiredServiceId !== service.id)
              const edgeId = `edge-${requiredServiceNodeId}-${serviceNodeId}-${func.id}-service-dep`;
              const existingEdge = edges.find((e) => e.id === edgeId);

              if (!existingEdge) {
                const newEdge = createEdge(
                  requiredServiceNodeId,
                  serviceNodeId,
                  `${requiredServiceNodeId}-service-source`,
                  `service-function-service-${func.id}`,
                  "service-to-service-function-dependency",
                  edgeId,
                  "backendService",
                  "backendService"
                );
                edges.push(newEdge);
              }
            }
          });
        }
      }

      // 6c. externalFunctionsNeeded - edges from external functions to service function
      if (func.externalFunctionsNeeded && func.externalFunctionsNeeded.length > 0) {
        // Check if the service node is expanded
        // If not expanded, we cannot create edges to internal function handles as they don't exist in the DOM
        if (serviceNode.data.isExpanded) {
          func.externalFunctionsNeeded.forEach((extFuncId: string) => {
            // Check if it's a standalone function node
            const extFunctionNodeId = `function-${extFuncId}`;
            const extFunctionNode = nodes.find((n) => n.id === extFunctionNodeId);

            if (extFunctionNode) {
              const edgeId = `edge-${extFunctionNodeId}-${serviceNodeId}-${func.id}-ext-func`;
              const existingEdge = edges.find((e) => e.id === edgeId);

              if (!existingEdge) {
                // Use function NAME for handle ID if available, as BackendFunctionNode uses name-based handles
                const functionName = (extFunctionNode.data as any).name || (extFunctionNode.data as any).functionName || extFuncId;

                const newEdge = createEdge(
                  extFunctionNodeId,
                  serviceNodeId,
                  `function-${functionName}-function-source`,
                  `service-function-external-${func.id}`,
                  "function-to-function",
                  edgeId,
                  "backendFunction",
                  "backendService"
                );
                edges.push(newEdge);
              }
            } else {
              // Check if the external function belongs to ANY service (including self)
              for (const otherService of uniqueServices) {
                // Allow same-service connection: if (otherService.id === service.id) continue;

                // Only check for service functions if we haven't found a standalone one
                const otherServiceFunc = otherService.serviceFunctions?.find(f => f.id === extFuncId);
                if (otherServiceFunc) {
                  const otherServiceNodeId = `service-${otherService.id}`;
                  const otherServiceNode = nodes.find((n) => n.id === otherServiceNodeId);

                  if (otherServiceNode) {
                    // If it's the same service, we still create an edge but it's self-referential
                    const edgeId = `edge-${otherServiceNodeId}-${serviceNodeId}-${func.id}-svc-func-dep`;
                    const existingEdge = edges.find((e) => e.id === edgeId);

                    if (!existingEdge) {
                      const newEdge = createEdge(
                        otherServiceNodeId,
                        serviceNodeId,
                        `service-function-${extFuncId}`,
                        `service-function-external-${func.id}`,
                        "service-function-to-service-function-dependency",
                        edgeId,
                        "backendService",
                        "backendService"
                      );
                      edges.push(newEdge);
                    }
                  }
                  break;
                }
              }
            }
          });
        }
      }
    });
  });


  return { nodes, edges };
}

function BackendViewCanvas() {
  const { colors } = useTheme();
  const reactFlowInstance = useReactFlow();
  const [isPending, startTransition] = useTransition();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { extractedModels, metaData } = useFlow();
  const { systemState } = useSystemState();
  const { executeCommands, isLoading: commandLoading } = useCommandExecution();
  const { resetState, setMetadata } = useStateManager();
  const [routeRelationships, setRouteRelationships] = useState<RouteRelationship[]>([]);
  const {
    attachMiddleware,
    detachMiddleware,
    attachFunction,
    attachService,
    updateEndpoint,
    updateEndpointModels,
  } = useEndpointOperations();

  const { updateFunction, deleteFunction } = useFunctionOperations();
  const { updateMethod, deleteService } = useServiceOperations();
  const { updateMiddleware, deleteMiddleware } = useMiddlewareOperations();
  const { deleteEndpoint: deleteEndpointOp } = useEndpointOperations();

  const [expandedFunctions, setExpandedFunctions] = useState<Set<string>>(new Set());
  const [expandedMiddlewares, setExpandedMiddlewares] = useState<Set<string>>(new Set());
  const [expandedServices, setExpandedServices] = useState<Set<string>>(new Set());
  const [expandedEndpoints, setExpandedEndpoints] = useState<Set<string>>(new Set());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [lastRefreshedModelsHash, setLastRefreshedModelsHash] = useState<string>("");
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [editEntityType, setEditEntityType] = useState<"service" | "middleware" | "endpoint" | "function" | null>(null);
  const [editEntityId, setEditEntityId] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [hasLoadedBackendState, setHasLoadedBackendState] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [routeGroups, setRouteGroups] = useState<RouteGroupInterface[]>([]);
  const [expandedRouteGroups, setExpandedRouteGroups] = useState<Set<string>>(new Set());
  const [expandedModelGroups, setExpandedModelGroups] = useState<Set<string>>(new Set(["model-group-all"]));
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [mergeDialogEndpointId, setMergeDialogEndpointId] = useState<string | null>(null);

  // Use a ref to track the latest route groups to avoid closure issues
  const routeGroupsRef = useRef<RouteGroupInterface[]>([]);

  // Keep ref in sync with state
  useEffect(() => {
    routeGroupsRef.current = routeGroups;
    console.log("[BackendView] Route groups state changed:", routeGroups.length, routeGroups.map(rg => ({ id: rg.id, path: rg.path, endpointCount: rg.endpointIds.length })));
  }, [routeGroups]);

  // Track node positions for persistence
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const nodePositionsRef = useRef<Record<string, { x: number; y: number }>>({});

  // Keep ref in sync with state
  useEffect(() => {
    nodePositionsRef.current = nodePositions;
  }, [nodePositions]);

  // Extract project ID from URL path (e.g., /workspace/694e2f3e45f68086db0ee58f)
  const projectId = useMemo(() => {
    // Try to get from query parameter first (for backward compatibility)
    const queryProjectId = searchParams.get("project");
    if (queryProjectId) return queryProjectId;

    // Extract from pathname: /workspace/[id]
    if (pathname) {
      const pathParts = pathname.split('/').filter(Boolean);
      const workspaceIndex = pathParts.indexOf('workspace');
      if (workspaceIndex !== -1 && pathParts[workspaceIndex + 1]) {
        return pathParts[workspaceIndex + 1];
      }
    }

    return null;
  }, [pathname, searchParams]);
  // Backend entities data - simplified to allow more frequent updates
  const backendEntitiesData = useMemo<BackendEntitiesData>(() => ({
    models: systemState.models,
    services: systemState.services,
    middlewares: systemState.middlewares,
    endpoints: systemState.endpoints,
    functions: systemState.functions,
  }), [systemState]);
  const endpointsById = useMemo(() => new Map(backendEntitiesData.endpoints.map((endpoint) => [endpoint.id, endpoint])), [backendEntitiesData.endpoints]);

  // Check if we're in backend view
  const isBackendView = searchParams.get("backend") === "true";

  // Create a hash of models to detect changes
  const modelsHash = useMemo(() => {
    if (!extractedModels || extractedModels.length === 0) return "";
    return JSON.stringify(extractedModels.map(m => ({
      name: m.name,
      properties: m.properties
    })));
  }, [extractedModels]);

  const hydrateBackendGraph = useCallback(async () => {
    if (!extractedModels || extractedModels.length === 0) {
      return;
    }
    setIsRefreshing(true);
    try {
      const syncResult = syncDatabaseToBackend(extractedModels, metaData);
      resetState(metaData);
      setMetadata(metaData);
      const commands = buildCommandsFromSyncResult(syncResult);
      if (commands.length > 0) {
        await executeCommands(commands, { stopOnError: false });
      }
      setRouteRelationships(syncResult.routeRelationships);
      setLastRefreshedModelsHash(modelsHash);
    } catch (error) {
      console.error("Error refreshing backend graph:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [executeCommands, extractedModels, metaData, modelsHash, resetState, setMetadata]);

  // Auto-refresh when switching to backend view or when models change
  useEffect(() => {
    if (!isBackendView) return;
    if (isRefreshing) return;
    if (!extractedModels || extractedModels.length === 0) return;

    const shouldRefresh =
      modelsHash !== lastRefreshedModelsHash ||
      systemState.models.length === 0;

    if (shouldRefresh) {
      hydrateBackendGraph();
    }
  }, [isBackendView, extractedModels, metaData, modelsHash, lastRefreshedModelsHash, systemState.models.length, hydrateBackendGraph, isRefreshing]);

  // Save backend state to project
  const saveBackendState = useCallback(async (state: SystemState, showFeedback: boolean = false) => {
    if (!projectId) {
      if (showFeedback) {
        console.warn("[BackendView] Cannot save: No project ID available");
      }
      return false;
    }
    try {
      // Normalize endpoints to ensure implementationSteps is always included
      const normalizedState: SystemState = {
        ...state,
        endpoints: state.endpoints.map(endpoint => ({
          ...endpoint,
          implementationSteps: endpoint.implementationSteps || [],
        })),
      };

      console.log("[BackendView] Calling PATCH /api/projects/" + projectId);
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backendState: normalizedState }),
      });
      console.log("[BackendView] Save response status:", res.status, res.statusText);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
        console.error("[BackendView] Failed to save backend state:", errorData.error || res.statusText);
        if (showFeedback) {
          alert(`Failed to save backend state: ${errorData.error || res.statusText}`);
        }
        return false;
      }
      const responseData = await res.json().catch(() => ({}));
      console.log("[BackendView] Save response:", responseData);
      if (showFeedback) {
        console.log("[BackendView] Backend state saved successfully");
      }
      return true;
    } catch (error) {
      console.error("[BackendView] Error saving backend state:", error);
      if (showFeedback) {
        alert(`Error saving backend state: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      return false;
    }
  }, [projectId]);

  // Load UI state (route groups, node positions, model groups, and expanded states) from project
  const loadUiState = useCallback(async () => {
    if (!projectId) return;
    try {
      console.log("[BackendView] Loading UI state from project:", projectId);
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const project = await res.json();

        // Load from uiState.routeGroups (new structure) or routeGroups (backward compatibility)
        const routeGroupsData = project.uiState?.routeGroups || project.routeGroups;

        if (routeGroupsData && Array.isArray(routeGroupsData) && routeGroupsData.length > 0) {
          // Add default mergeDepth for backward compatibility
          const routeGroupsWithDepth = routeGroupsData.map((rg: any) => ({
            ...rg,
            mergeDepth: rg.mergeDepth ?? 1, // Default to depth 1 if not specified
          }));
          setRouteGroups(routeGroupsWithDepth);

          // Legacy: Initialize expanded state if not found in expandedStates
          if (!project.uiState?.expandedStates?.routeGroups) {
            const expanded = new Set<string>();
            routeGroupsWithDepth.forEach((rg: RouteGroupInterface) => {
              if (rg.ui?.isExpanded !== false) {
                expanded.add(rg.id);
              }
            });
            setExpandedRouteGroups(expanded);
          }
        } else {
          setRouteGroups([]);
          // Only reset if not loading from expandedStates
          if (!project.uiState?.expandedStates?.routeGroups) {
            setExpandedRouteGroups(new Set());
          }
        }

        // Load node positions from uiState
        const savedPositions = project.uiState?.nodePositions;
        if (savedPositions && typeof savedPositions === 'object') {
          setNodePositions(savedPositions);
        } else {
          setNodePositions({});
        }

        // Load model groups from uiState
        const savedModelGroups = project.uiState?.modelGroups;
        if (savedModelGroups && Array.isArray(savedModelGroups) && savedModelGroups.length > 0) {
          setModelGroups(savedModelGroups);
        } else {
          setModelGroups([]);
        }

        // Load expanded states from uiState
        const expandedStates = project.uiState?.expandedStates;
        if (expandedStates) {
          if (expandedStates.services) setExpandedServices(new Set(expandedStates.services));
          if (expandedStates.middlewares) setExpandedMiddlewares(new Set(expandedStates.middlewares));
          if (expandedStates.endpoints) setExpandedEndpoints(new Set(expandedStates.endpoints));
          if (expandedStates.functions) setExpandedFunctions(new Set(expandedStates.functions));
          if (expandedStates.routeGroups) setExpandedRouteGroups(new Set(expandedStates.routeGroups));
        } else if (project.backendState) {
          // Fallback: Initialize from backendState properties if uiState is missing
          console.log("[BackendView] Initializing expanded states from backendState");

          if (project.backendState.services) {
            const services = new Set<string>();
            project.backendState.services.forEach((s: any) => {
              if (s.ui?.isExpanded !== false) services.add(`service-${s.id}`);
            });
            setExpandedServices(services);
          }

          if (project.backendState.middlewares) {
            const middlewares = new Set<string>();
            project.backendState.middlewares.forEach((m: any) => {
              if (m.ui?.isExpanded !== false) middlewares.add(`middleware-${m.id}`);
            });
            setExpandedMiddlewares(middlewares);
          }

          if (project.backendState.endpoints) {
            const endpoints = new Set<string>();
            project.backendState.endpoints.forEach((e: any) => {
              if (e.ui?.isExpanded !== false) endpoints.add(`endpoint-${e.id}`);
            });
            setExpandedEndpoints(endpoints);
          }

          if (project.backendState.functions) {
            const functions = new Set<string>();
            project.backendState.functions.forEach((f: any) => {
              if (f.ui?.isExpanded !== false) functions.add(`function-${f.id}`);
            });
            setExpandedFunctions(functions);
          }
        }
      }
    } catch (error) {
      console.error("Error loading UI state:", error);
    }
  }, [projectId]);

  // Save UI state (route groups, node positions, model groups, and expanded states) to project
  const saveUiState = useCallback(async (
    groups: RouteGroupInterface[],
    showFeedback: boolean = false,
    positions?: Record<string, { x: number; y: number }>,
    mGroups?: ModelGroupInterface[],
    expandedStates?: {
      services?: Set<string>;
      middlewares?: Set<string>;
      endpoints?: Set<string>;
      functions?: Set<string>;
      routeGroups?: Set<string>;
    }
  ) => {
    if (!projectId) {
      if (showFeedback) {
        console.warn("[BackendView] Cannot save UI state: No project ID available");
      }
      return false;
    }
    try {
      console.log("[BackendView] Saving UI state:", {
        routeGroupsCount: groups.length,
        nodePositionsCount: positions ? Object.keys(positions).length : 0,
        modelGroupsCount: mGroups?.length || 0,
        expandedServicesCount: expandedStates?.services?.size || 0
      });

      // Load existing uiState to preserve other UI state
      const getRes = await fetch(`/api/projects/${projectId}`);
      let existingUiState: any = null;
      if (getRes.ok) {
        const project = await getRes.json();
        existingUiState = project.uiState;
      }

      // Convert Set to Array for JSON serialization
      const serializedExpandedStates = expandedStates ? {
        services: Array.from(expandedStates.services || []),
        middlewares: Array.from(expandedStates.middlewares || []),
        endpoints: Array.from(expandedStates.endpoints || []),
        functions: Array.from(expandedStates.functions || []),
        routeGroups: Array.from(expandedStates.routeGroups || []),
      } : undefined;

      // Update uiState with route groups, node positions, model groups, and expanded states
      // If uiState is null/undefined, create new object, otherwise merge
      const updatedUiState = existingUiState
        ? {
          ...existingUiState,
          routeGroups: groups,
          ...(positions && { nodePositions: positions }),
          ...(mGroups && { modelGroups: mGroups }),
          ...(serializedExpandedStates && { expandedStates: serializedExpandedStates })
        }
        : {
          routeGroups: groups,
          ...(positions && { nodePositions: positions }),
          ...(mGroups && { modelGroups: mGroups }),
          ...(serializedExpandedStates && { expandedStates: serializedExpandedStates })
        };

      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uiState: updatedUiState }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
        console.error("[BackendView] Failed to save UI state:", errorData.error || res.statusText);
        return false;
      }
      console.log("[BackendView] Successfully saved UI state");
      return true;
    } catch (error) {
      console.error("[BackendView] Error saving UI state:", error);
      return false;
    }
  }, [projectId]);

  // Helper function to get path prefix at a specific depth
  const getPathPrefixAtDepth = useCallback((path: string, depth: number): string => {
    if (!path || path === '/') return '/';
    const parts = path.split('/').filter(Boolean);
    if (depth <= 0) return '/';
    if (depth > parts.length) return path; // Return full path if depth exceeds path length
    return '/' + parts.slice(0, depth).join('/');
  }, []);

  // Helper function to get available depth options for an endpoint
  const getAvailableDepths = useCallback((endpoint: EndPointInterface): number[] => {
    if (!endpoint.path || endpoint.path === '/') return [1];
    const parts = endpoint.path.split('/').filter(Boolean);
    return Array.from({ length: parts.length }, (_, i) => i + 1);
  }, []);

  // Merge endpoints with the same path prefix at a specific depth
  const handleMergeRouteWithDepth = useCallback(async (endpointId: string, depth: number) => {
    const endpoint = backendEntitiesData.endpoints.find(e => e.id === endpointId);
    if (!endpoint) return;

    const pathPrefix = getPathPrefixAtDepth(endpoint.path, depth);

    // Find all endpoints with the same path prefix at this depth
    // Use ref to get the latest route groups to avoid closure issues
    const currentRouteGroups = routeGroupsRef.current;
    const samePrefixEndpoints = backendEntitiesData.endpoints.filter(
      e => {
        const epPrefix = getPathPrefixAtDepth(e.path, depth);
        return epPrefix === pathPrefix && !currentRouteGroups.some((rg: RouteGroupInterface) => rg.endpointIds.includes(e.id));
      }
    );

    if (samePrefixEndpoints.length < 2) {
      console.warn("[BackendView] Cannot merge: Need at least 2 endpoints with the same path prefix");
      return;
    }

    // Check if route group already exists for this path prefix
    const existingGroup = currentRouteGroups.find(rg => rg.path === pathPrefix && rg.mergeDepth === depth);
    if (existingGroup) {
      console.warn("[BackendView] Route group already exists for this path prefix at this depth");
      return;
    }

    // Create new route group
    const newRouteGroup: RouteGroupInterface = {
      id: `route-group-${pathPrefix.replace(/\//g, '-').replace(/^-/, '')}-depth${depth}-${Date.now()}`,
      path: pathPrefix,
      mergeDepth: depth,
      endpointIds: samePrefixEndpoints.map(e => e.id),
      isExpanded: true,
      ui: {
        isExpanded: true,
      },
    };

    // Use functional update to ensure we get the latest routeGroups state
    let updatedGroups: RouteGroupInterface[] = [];
    setRouteGroups(prevGroups => {
      updatedGroups = [...prevGroups, newRouteGroup];
      console.log("[BackendView] Creating route group - previous groups:", prevGroups.length, "new total:", updatedGroups.length);
      console.log("[BackendView] Previous route groups:", prevGroups.map((rg: RouteGroupInterface) => ({ id: rg.id, path: rg.path })));
      console.log("[BackendView] New route group:", newRouteGroup);
      console.log("[BackendView] Updated route groups array:", updatedGroups.map((rg: RouteGroupInterface) => ({ id: rg.id, path: rg.path, endpointCount: rg.endpointIds.length })));
      return updatedGroups;
    });
    setExpandedRouteGroups(prev => new Set([...prev, newRouteGroup.id]));

    // Save route groups - use the updatedGroups from the functional update
    // Wait a tick to ensure state has updated
    await new Promise(resolve => setTimeout(resolve, 0));
    await saveUiState(updatedGroups, false);
    setMergeDialogOpen(false);
    setMergeDialogEndpointId(null);
  }, [backendEntitiesData.endpoints, saveUiState, getPathPrefixAtDepth]);

  // Open merge dialog
  const handleMergeRoute = useCallback((endpointId: string) => {
    setMergeDialogEndpointId(endpointId);
    setMergeDialogOpen(true);
  }, []);

  // Unmerge route group back into individual endpoints
  const handleUnmergeRoute = useCallback(async (routeGroupId: string) => {
    // Use functional update to ensure we get the latest routeGroups state
    let updatedGroups: RouteGroupInterface[] = [];
    setRouteGroups(prevGroups => {
      updatedGroups = prevGroups.filter(rg => rg.id !== routeGroupId);
      console.log("[BackendView] Unmerging route group:", routeGroupId);
      console.log("[BackendView] Previous groups:", prevGroups.length, "after unmerge:", updatedGroups.length);
      console.log("[BackendView] Updated route groups after unmerge:", updatedGroups);
      return updatedGroups;
    });
    setExpandedRouteGroups(prev => {
      const newSet = new Set(prev);
      newSet.delete(routeGroupId);
      return newSet;
    });

    // Save route groups - wait a tick to ensure state has updated
    await new Promise(resolve => setTimeout(resolve, 0));
    const currentNodePositions = nodePositionsRef.current;
    const currentModelGroups = modelGroupsRef.current;
    const saveResult = await saveUiState(updatedGroups, false, currentNodePositions, currentModelGroups);
    if (!saveResult) {
      console.error("[BackendView] Failed to save route groups after unmerge");
    }
  }, [saveUiState]);

  // Load backend state from project
  const loadBackendState = useCallback(async () => {
    if (!projectId || hasLoadedBackendState) return;
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const project = await res.json();
        if (project.backendState) {
          // Load existing backend state
          // Note: Functions are stored in backendState.functions (FunctionInterface[])
          // We need to restore them directly to state, not through buildCommandsFromSyncResult
          const commands: StateCommand[] = [];

          // Add models
          (project.backendState.models || []).forEach((model: BackendModel) => {
            commands.push({
              id: `cmd-sync-model-${model.id}`,
              action: CommandAction.SYNC_MODEL,
              target: { model: model.id },
              data: { model },
              timestamp: new Date().toISOString(),
            });
          });

          // Add functions directly from backendState (they already have modelsRequired)
          if (project.backendState.functions) {
            project.backendState.functions.forEach((func: FunctionInterface) => {
              commands.push({
                id: `cmd-add-function-${func.id}`,
                action: CommandAction.ADD_FUNCTION,
                target: { functionId: func.id },
                functionObject: func, // Use function directly, it already has modelsRequired
                timestamp: new Date().toISOString(),
              });
            });
          }

          // Add services, middlewares, endpoints
          (project.backendState.services || []).forEach((service: ServiceInterface) => {
            commands.push({
              id: `cmd-add-service-${service.id}`,
              action: CommandAction.ADD_SERVICE,
              target: { service: service.id },
              data: { service },
              timestamp: new Date().toISOString(),
            });
          });

          (project.backendState.middlewares || []).forEach((middleware: MiddlewareInterface) => {
            commands.push({
              id: `cmd-add-middleware-${middleware.id}`,
              action: CommandAction.ADD_MIDDLEWARE,
              target: { middleware: middleware.id },
              data: { middleware },
              timestamp: new Date().toISOString(),
            });
          });

          (project.backendState.endpoints || []).forEach((endpoint: EndPointInterface) => {
            commands.push({
              id: `cmd-add-endpoint-${endpoint.id}`,
              action: CommandAction.ADD_ENDPOINT,
              target: {
                endpoint: {
                  name: endpoint.id,
                  method: endpoint.method,
                  path: endpoint.path
                }
              },
              data: { endpoint },
              timestamp: new Date().toISOString(),
            });
          });

          if (commands.length > 0) {
            await executeCommands(commands, { stopOnError: false });
          }
          setHasLoadedBackendState(true);
        } else if (extractedModels && extractedModels.length > 0) {
          // No backend state, generate it
          const syncResult = syncDatabaseToBackend(extractedModels, metaData);
          resetState(metaData);
          setMetadata(metaData);
          const commands = buildCommandsFromSyncResult(syncResult);
          if (commands.length > 0) {
            await executeCommands(commands, { stopOnError: false });
          }
          setRouteRelationships(syncResult.routeRelationships);
          // NOTE: State is NOT auto-saved here - user must click save button
          setHasLoadedBackendState(true);
        }
      }
    } catch (error) {
      console.error("Error loading backend state:", error);
    }
  }, [projectId, hasLoadedBackendState, extractedModels, metaData, executeCommands, resetState, setMetadata, systemState.functions, systemState.dependencyGraph]);

  // Load backend state and route groups on mount
  useEffect(() => {
    if (isBackendView && projectId && !hasLoadedBackendState) {
      loadBackendState();
      loadUiState();
    }
  }, [isBackendView, projectId, hasLoadedBackendState, loadBackendState, loadUiState]);

  // NOTE: Auto-save removed - state is only saved when user clicks the save button

  // Handle manual save button click
  const handleSave = useCallback(async () => {
    console.log("[BackendView] Save button clicked, projectId:", projectId);
    if (!projectId) {
      console.warn("[BackendView] Cannot save: No project ID available");
      alert("Cannot save: No project ID available. Please ensure you're in a valid project.");
      return;
    }
    setIsSaving(true);
    try {
      const currentState: SystemState = {
        models: systemState.models,
        services: systemState.services,
        middlewares: systemState.middlewares,
        endpoints: systemState.endpoints,
        functions: systemState.functions,
        dependencyGraph: systemState.dependencyGraph,
        metadata: metaData,
        timestamp: new Date().toISOString(),
      };
      console.log("[BackendView] Saving backend state:", {
        modelsCount: currentState.models.length,
        servicesCount: currentState.services.length,
        middlewaresCount: currentState.middlewares.length,
        endpointsCount: currentState.endpoints.length,
        functionsCount: currentState.functions.length,
      });
      const success = await saveBackendState(currentState, true);
      // Also save UI state (route groups) - this ensures UI state persists with backend state
      // Use a ref-like pattern to get the latest routeGroups state
      // Since we can't use refs in useCallback, we'll read from the state directly
      // The routeGroups in the closure should be up-to-date due to the dependency array
      // Use ref to get the latest route groups and node positions to ensure we save the current state
      const currentRouteGroups = routeGroupsRef.current;
      const currentNodePositions = nodePositionsRef.current;
      const currentModelGroups = modelGroupsRef.current;

      const expandedStates = {
        services: expandedServices,
        middlewares: expandedMiddlewares,
        endpoints: expandedEndpoints,
        functions: expandedFunctions,
        routeGroups: expandedRouteGroups,
      };

      console.log("[BackendView] Saving UI state in handleSave:", {
        routeGroupsCount: currentRouteGroups.length,
        nodePositionsCount: Object.keys(currentNodePositions).length,
        modelGroupsCount: currentModelGroups.length,
        expandedServicesCount: expandedServices.size
      });
      console.log("[BackendView] Route groups being saved:", currentRouteGroups.map((rg: RouteGroupInterface) => ({ id: rg.id, path: rg.path, endpointCount: rg.endpointIds.length })));

      await saveUiState(currentRouteGroups, false, currentNodePositions, currentModelGroups, expandedStates);

      if (success) {
        console.log("[BackendView] Backend state and UI state saved successfully");
      } else {
        console.error("[BackendView] Failed to save backend state");
      }
    } catch (error) {
      console.error("[BackendView] Error in handleSave:", error);
    } finally {
      setIsSaving(false);
    }
  }, [projectId, systemState, metaData, saveBackendState, expandedServices, expandedMiddlewares, expandedEndpoints, expandedFunctions, expandedRouteGroups, saveUiState]);

  // Handle reset button click (full sync - regenerates everything)
  const handleReset = useCallback(async () => {
    if (isRefreshing) {
      return;
    }
    if (!extractedModels || extractedModels.length === 0) {
      console.warn("No models available to reset");
      return;
    }
    await hydrateBackendGraph();
  }, [extractedModels, hydrateBackendGraph, isRefreshing]);

  // Handle sync models only (no endpoints)
  const handleSyncModelsOnly = useCallback(async () => {
    if (isRefreshing) {
      return;
    }
    if (!extractedModels || extractedModels.length === 0) {
      console.warn("No models available to sync");
      return;
    }
    setIsRefreshing(true);
    try {
      const syncResult = syncDatabaseModelsOnly(extractedModels, metaData);
      // Only update models, keep existing services, middlewares, endpoints
      const modelCommands: StateCommand[] = [];
      syncResult.backendModels.forEach((model) => {
        modelCommands.push({
          id: `cmd-sync-model-${model.id}`,
          action: CommandAction.SYNC_MODEL,
          target: { model: model.id },
          data: { model },
          timestamp: new Date().toISOString(),
        });
      });
      if (modelCommands.length > 0) {
        await executeCommands(modelCommands, { stopOnError: false });
      }
      // NOTE: State is NOT auto-saved here - user must click save button
    } catch (error) {
      console.error("Error syncing models only:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [extractedModels, metaData, isRefreshing, executeCommands, systemState]);

  // State for model grouping
  const [modelGroups, setModelGroups] = useState<ModelGroupInterface[]>([]);
  const [isGroupCreationModalOpen, setIsGroupCreationModalOpen] = useState(false);

  // Track model groups ref for persistence
  const modelGroupsRef = useRef<ModelGroupInterface[]>([]);

  // Keep ref in sync with state
  useEffect(() => {
    modelGroupsRef.current = modelGroups;
    console.log("[BackendView] Model groups state changed:", modelGroups.length);
  }, [modelGroups]);

  const handleCreateModelGroup = useCallback((name: string, selectedModelIds: string[]) => {
    const newGroup: ModelGroupInterface = {
      id: name.toLowerCase().replace(/\s+/g, '-'), // Simple ID generation
      name: name,
      modelIds: selectedModelIds,
      ui: { isExpanded: true }
    };

    setModelGroups(prev => [...prev, newGroup]);
    setIsGroupCreationModalOpen(false);
  }, []);

  const handleUngroup = useCallback((groupId: string) => {
    setModelGroups(prev => prev.filter(g => g.id !== groupId));
  }, []);

  // Handle node expansion toggle
  const handleToggleNodeExpansion = useCallback((nodeId: string, expanded: boolean) => {
    console.log(`[BackendView] Toggling node expansion: ${nodeId} -> ${expanded}`);

    // Determine the type of node from ID prefix
    if (nodeId.startsWith("service-")) {
      setExpandedServices(prev => {
        const next = new Set(prev);
        if (expanded) next.add(nodeId);
        else next.delete(nodeId);
        return next;
      });
    } else if (nodeId.startsWith("middleware-")) {
      setExpandedMiddlewares(prev => {
        const next = new Set(prev);
        if (expanded) next.add(nodeId);
        else next.delete(nodeId);
        return next;
      });
    } else if (nodeId.startsWith("endpoint-")) {
      setExpandedEndpoints(prev => {
        const next = new Set(prev);
        if (expanded) next.add(nodeId);
        else next.delete(nodeId);
        return next;
      });
    } else if (nodeId.startsWith("function-")) {
      setExpandedFunctions(prev => {
        const next = new Set(prev);
        if (expanded) next.add(nodeId);
        else next.delete(nodeId);
        return next;
      });
    } else if (nodeId.startsWith("route-group-")) {
      const id = nodeId.replace("route-group-", "");
      setRouteGroups(prev => prev.map(rg =>
        rg.id === id
          ? { ...rg, ui: { ...rg.ui, isExpanded: expanded }, isExpanded: expanded }
          : rg
      ));
      setExpandedRouteGroups(prev => {
        const next = new Set(prev);
        if (expanded) next.add(id); // Route groups store raw ID? Check loadUiState
        else next.delete(id);
        return next;
      });
    }
  }, []);

  const handleEditEntity = useCallback((entityType: "service" | "middleware" | "endpoint" | "function", entityId: string) => {
    setEditEntityType(entityType);
    setEditEntityId(entityId);
    setEditDrawerOpen(true);
  }, []);

  // Aggregate all expanded node IDs for layout calculation
  const expandedNodeIds = useMemo(() => {
    const all = new Set<string>();
    expandedServices.forEach(id => all.add(id));
    expandedMiddlewares.forEach(id => all.add(id));
    expandedEndpoints.forEach(id => all.add(id));
    expandedFunctions.forEach(id => all.add(id));
    // Route groups: `route-group-{id}`
    expandedRouteGroups.forEach(id => all.add(`route-group-${id}`));
    return all;
  }, [expandedServices, expandedMiddlewares, expandedEndpoints, expandedFunctions, expandedRouteGroups]);

  // Generate layout from state - simplified memoization
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    if (
      backendEntitiesData.models.length > 0 ||
      backendEntitiesData.services.length > 0 ||
      backendEntitiesData.middlewares.length > 0 ||
      backendEntitiesData.endpoints.length > 0
    ) {
      return generateBackendEntitiesLayout(
        backendEntitiesData,
        routeGroups,
        nodePositions,
        modelGroups,
        (modelId) => setIsGroupCreationModalOpen(true), // onGroupModels callback
        handleToggleNodeExpansion,
        expandedNodeIds,
        updateMiddleware,
        handleUnmergeRoute,
        handleEditEntity
      );
    }

    return generateBackendViewLayout(
      backendViewData.models,
      backendViewData.functions || []
    );
  }, [backendEntitiesData, routeGroups, modelGroups, updateMiddleware, expandedNodeIds, handleToggleNodeExpansion, handleUnmergeRoute, handleEditEntity]);

  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);

  // Memoize edges separately - they change less frequently than nodes
  const memoizedEdges = useMemo(() => edges, [edges]);

  // Update nodes/edges when layout changes - use transition for non-urgent updates
  // This allows React to prioritize user interactions (like dragging) over layout updates
  useEffect(() => {
    // Use startTransition for layout updates to keep interactions responsive
    startTransition(() => {
      setNodes(initialNodes);
      setEdges(initialEdges);

      // Update positions state to reflect current node positions
      // This ensures positions are preserved even when layout is regenerated
      const currentPositions: Record<string, { x: number; y: number }> = {};
      initialNodes.forEach((node) => {
        if (node.position) {
          currentPositions[node.id] = node.position;
        }
      });

      // Merge with existing positions, but prioritize saved positions
      setNodePositions((prev) => {
        const merged = { ...prev };
        initialNodes.forEach((node) => {
          // Only update if we don't have a saved position for this node
          // This preserves user-dragged positions
          if (node.position && !prev[node.id]) {
            merged[node.id] = node.position;
          }
        });
        return merged;
      });
    });
  }, [initialNodes, initialEdges, startTransition]);

  // Apply all changes immediately - React Flow handles optimization internally
  // Debouncing was causing choppy 30fps experience
  const onNodesChange: OnNodesChange = useCallback((changes) => {
    setNodes((nds) => {
      const updatedNodes = applyNodeChanges(changes, nds);

      // Track position changes for persistence
      const positionUpdates: Record<string, { x: number; y: number }> = {};
      changes.forEach((change) => {
        if (change.type === 'position' && change.position && change.id) {
          // Position change - update tracked position
          positionUpdates[change.id] = change.position;
        } else if (change.type === 'dimensions' && change.id) {
          // Dimensions change might include position
          const node = updatedNodes.find(n => n.id === change.id);
          if (node && node.position) {
            positionUpdates[change.id] = node.position;
          }
        }
      });

      // Update positions state if there are any changes
      if (Object.keys(positionUpdates).length > 0) {
        setNodePositions((prev) => {
          const updated = { ...prev, ...positionUpdates };
          return updated;
        });
      }

      return updatedNodes;
    });
  }, []);

  const handleAddEntity = useCallback((entityType: "service" | "middleware" | "endpoint" | "function") => {
    setEditEntityType(entityType);
    setEditEntityId(null);
    setEditDrawerOpen(true);
  }, []);

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    // Node click handler - can be extended for future functionality
  }, []);

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);

  // Handle edge connections with validation using utility
  const onConnect = useCallback(async (connection: { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null }) => {
    console.log("[BackendView] onConnect triggered with:", connection);
    const sourceNode = reactFlowInstance.getNode(connection.source);
    const targetNode = reactFlowInstance.getNode(connection.target);

    if (!sourceNode || !targetNode) {
      console.warn("Source or target node not found");
      return false;
    }

    // Prepare connection handler config
    const config: ConnectionHandlerConfig = {
      getFunctionById: (id: string) => {
        // Search in global functions
        const globalFunc = systemState.functions.find(f => f.id === id);
        if (globalFunc) return globalFunc;

        // Search in services (internal functions)
        for (const service of systemState.services) {
          const svcFunc = service.serviceFunctions?.find(f => f.id === id);
          if (svcFunc) {
            console.log(`[BackendView] Found service function: ${id} in service: ${service.id}`);
            return svcFunc;
          }
        }

        console.warn(`[BackendView] Function lookup failed for ID: ${id}`);
        return undefined;
      },
      getEndpointById: (id: string) => {
        return endpointsById.get(id);
      },
      updateFunction: async (functionId: string, updates: Partial<FunctionInterface>) => {
        console.log(`[BackendView] Updating function: ${functionId} with updates:`, updates);

        // Check if function belongs to a service
        let serviceId: string | undefined;
        let isServiceFunc = false;

        for (const service of systemState.services) {
          if (service.serviceFunctions?.some(f => f.id === functionId)) {
            serviceId = service.id;
            isServiceFunc = true;
            break;
          }
        }

        if (isServiceFunc && serviceId) {
          console.log(`[BackendView] Detected service function in service: ${serviceId}. Calling updateMethod.`);

          // Log current state before update
          const service = systemState.services.find(s => s.id === serviceId);
          const func = service?.serviceFunctions?.find(f => f.id === functionId);
          console.log(`[BackendView] BEFORE update - servicesNeeded:`, func?.servicesNeeded);
          console.log(`[BackendView] BEFORE update - externalFunctionsNeeded:`, func?.externalFunctionsNeeded);

          const result = await updateMethod(serviceId, functionId, updates);

          // Log after update (though result might not contain full new state, we rely on success)
          if (result.success) {
            console.log(`[BackendView] updateMethod successful`);
          } else {
            console.error(`[BackendView] updateMethod failed:`, result.error);
          }

          const errorMessage = result.error
            ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
            : undefined;
          return {
            success: result.success,
            error: errorMessage,
            updatedEntities: result.affectedEntities?.modified || [],
          };
        }

        console.log(`[BackendView] Updating standalone function: ${functionId}`);
        const result = await updateFunction(functionId, updates);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
      updateEndpoint: async (endpointId: string, updates: Partial<EndPointInterface>) => {
        const result = await updateEndpoint(endpointId, updates);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
      attachMiddleware: async (endpointId: string, middlewareId: string) => {
        const result = await attachMiddleware(endpointId, middlewareId);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
      attachFunction: async (endpointId: string, functionId: string) => {
        const result = await attachFunction(endpointId, functionId);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
      attachService: async (endpointId: string, serviceId: string) => {
        const result = await attachService(endpointId, serviceId);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
      updateEndpointModels: async (endpoint: EndPointInterface, modelId: string, shouldAdd: boolean) => {
        const result = await updateEndpointModels(endpoint, modelId, shouldAdd);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
      updateMiddleware: async (middlewareId: string, updates: Record<string, any>) => {
        const result = await updateMiddleware(middlewareId, updates);
        const errorMessage = result.error
          ? (typeof result.error === 'string' ? result.error : (result.error as Error)?.message || 'Unknown error')
          : undefined;
        return {
          success: result.success,
          error: errorMessage,
          updatedEntities: result.affectedEntities?.modified || [],
        };
      },
    };

    // Use utility to validate and handle connection
    const result = await handleEdgeConnection(
      connection as Connection,
      sourceNode,
      targetNode,
      config
    );

    if (!result.valid) {
      console.warn("Invalid connection:", result.error);
      return false;
    }

    // Check if state update failed
    if (result.stateUpdate && !result.stateUpdate.success) {
      console.error("State update failed:", result.stateUpdate.error);
      return false;
    }

    // Create edge with proper styling
    const connectionType = result.connectionType || "model-to-endpoint";
    const edgeId = `edge-${connection.source}-${connection.target}-${connectionType}`;
    const styleConfig = getEdgeStyle(connectionType);
    const edgeStyle: React.CSSProperties = {
      stroke: styleConfig.stroke,
      strokeWidth: styleConfig.strokeWidth,
      ...(styleConfig.strokeDasharray && {
        strokeDasharray: styleConfig.strokeDasharray,
      }),
      ...(styleConfig.style || {}),
    };

    const newEdge: Edge = {
      id: edgeId,
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle || undefined,
      targetHandle: connection.targetHandle || undefined,
      type: styleConfig.type,
      animated: styleConfig.animated ?? false,
      style: edgeStyle,
      data: {
        connectionType,
      },
    };

    setEdges((eds) => {
      // Check if edge already exists
      const exists = eds.some((e) => e.id === edgeId);
      if (exists) return eds;
      return [...eds, newEdge];
    });

    return true;
  }, [reactFlowInstance, systemState, endpointsById, updateFunction, updateEndpoint, attachMiddleware, attachFunction, attachService, updateEndpointModels, updateMethod]);

  const toggleFunctionExpansion = useCallback((functionId: string) => {
    setExpandedFunctions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(functionId)) {
        newSet.delete(functionId);
      } else {
        newSet.add(functionId);
      }
      return newSet;
    });
  }, []);


  const toggleMiddlewareExpansion = useCallback((middlewareId: string) => {
    setExpandedMiddlewares((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(middlewareId)) {
        newSet.delete(middlewareId);
      } else {
        newSet.add(middlewareId);
      }
      return newSet;
    });
  }, []);

  const toggleServiceExpansion = useCallback((serviceId: string) => {
    setExpandedServices((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(serviceId)) {
        newSet.delete(serviceId);
      } else {
        newSet.add(serviceId);
      }
      return newSet;
    });
  }, []);

  const toggleEndpointExpansion = useCallback((endpointId: string) => {
    setExpandedEndpoints((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(endpointId)) {
        newSet.delete(endpointId);
      } else {
        newSet.add(endpointId);
      }
      return newSet;
    });
  }, []);

  // Navigation function to focus on model node
  const navigateToModel = useCallback((modelId: string) => {
    const modelNodeId = `model-${modelId}`;
    const modelNode = reactFlowInstance.getNode(modelNodeId);
    if (modelNode) {
      reactFlowInstance.fitView({
        nodes: [modelNode],
        duration: 500,
        padding: 0.2
      });
      setIsDrawerOpen(false);
    }
  }, [reactFlowInstance]);

  // Navigation function to focus on function node
  const navigateToFunction = useCallback((functionId: string) => {
    const functionNodeId = `function-${functionId}`;
    const functionNode = reactFlowInstance.getNode(functionNodeId);
    if (functionNode) {
      reactFlowInstance.fitView({
        nodes: [functionNode],
        duration: 500,
        padding: 0.2
      });
      setIsDrawerOpen(false);
    }
  }, [reactFlowInstance]);


  // Navigation functions for new entity types
  const navigateToMiddleware = useCallback((middlewareId: string) => {
    const middlewareNodeId = `middleware-${middlewareId}`;
    const middlewareNode = reactFlowInstance.getNode(middlewareNodeId);
    if (middlewareNode) {
      reactFlowInstance.fitView({
        nodes: [middlewareNode],
        duration: 500,
        padding: 0.2
      });
      setIsDrawerOpen(false);
    }
  }, [reactFlowInstance]);

  const navigateToService = useCallback((serviceId: string) => {
    const serviceNodeId = `service-${serviceId}`;
    const serviceNode = reactFlowInstance.getNode(serviceNodeId);
    if (serviceNode) {
      reactFlowInstance.fitView({
        nodes: [serviceNode],
        duration: 500,
        padding: 0.2
      });
      setIsDrawerOpen(false);
    }
  }, [reactFlowInstance]);

  const navigateToEndpoint = useCallback((endpointId: string) => {
    const endpointNodeId = `endpoint-${endpointId}`;
    const endpointNode = reactFlowInstance.getNode(endpointNodeId);
    if (endpointNode) {
      reactFlowInstance.fitView({
        nodes: [endpointNode],
        duration: 500,
        padding: 0.2
      });
      setIsDrawerOpen(false);
    }
  }, [reactFlowInstance]);

  // Memoize function lookup map for performance
  const functionsMap = useMemo(() => {
    return new Map(systemState.functions.map(f => [f.id, f]));
  }, [systemState.functions]);

  // Memoize stable callbacks to prevent recreation
  const stableSetExpandedMiddlewares = useCallback((id: string, expanded: boolean) => {
    if (expanded) {
      setExpandedMiddlewares(prev => new Set([...prev, id]));
    } else {
      setExpandedMiddlewares(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  }, []);

  const stableSetExpandedServices = useCallback((id: string, expanded: boolean) => {
    if (expanded) {
      setExpandedServices(prev => new Set([...prev, id]));
    } else {
      setExpandedServices(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  }, []);

  const stableSetExpandedEndpoints = useCallback((id: string, expanded: boolean) => {
    // NOTE: This only updates UI state (expandedEndpoints Set), NOT the entity's updated field
    // UI state changes do NOT count as entity updates - only business logic changes do
    if (expanded) {
      setExpandedEndpoints(prev => new Set([...prev, id]));
    } else {
      setExpandedEndpoints(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  }, []);

  // Cache edit callbacks to avoid recreating them on every render
  const editCallbacksCache = useMemo(() => new Map<string, () => void>(), []);

  // Update node data with expansion state, services, and parameters
  // Optimized: Only recalculate when nodes or expansion states change, not on every systemState change
  // Use stable references to avoid unnecessary re-renders during pan/drag
  const nodesWithExpansion = useMemo(() => {
    // Early return if nodes haven't changed (reference equality check)
    if (nodes.length === 0) return nodes;

    return nodes.map((node) => {
      if (node.type === "backendModel") {
        return {
          ...node,
          data: {
            ...node.data,
            onGroupModels: () => setIsGroupCreationModalOpen(true),
          }
        };
      }

      if (node.type === "backendModelGroup") {
        return {
          ...node,
          data: {
            ...node.data,
            setModelGroupExpanded: (id: string, expanded: boolean) => {
              // We need to update local state or just let the node handle it if it's purely UI?
              // BackendModelGroupNode uses `data.isExpanded` if provided.
              // We can update `modelGroups` state.
              setModelGroups(prev => prev.map(g =>
                `model-group-${g.id}` === id ? { ...g, ui: { ...g.ui, isExpanded: expanded } } : g
              ));
            },
            onUngroup: () => {
              const groupData = (node.data as any).modelGroup as ModelGroupInterface;
              if (groupData) handleUngroup(groupData.id);
            }
          }
        };
      }
      if (node.type === "backendFunction") {
        const functionId = node.id.replace("function-", "");
        const functionData = functionsMap.get(functionId);

        return {
          ...node,
          data: {
            ...node.data,
            expanded: expandedFunctions.has(node.id),
            onToggleExpand: toggleFunctionExpansion,
            services: functionData?.servicesNeeded,
            parameters: functionData?.inputParameters,
            onNavigateToModel: navigateToModel,
            onEdit: (() => {
              const editKey = `function-${functionId}`;
              if (!editCallbacksCache.has(editKey)) {
                editCallbacksCache.set(editKey, () => handleEditEntity("function", functionId));
              }
              return editCallbacksCache.get(editKey)!;
            })(),
            onDelete: async (id: string) => {
              await deleteFunction(id);
              // State manager handles deletion and UI updates via subscription
            },
            functionId: functionId,
          },
        };
      }
      if (node.type === "backendMiddleware") {
        const middlewareId = node.id.replace("middleware-", "");
        return {
          ...node,
          data: {
            ...node.data,
            isExpanded: expandedMiddlewares.has(node.id),
            onEdit: () => handleEditEntity("middleware", middlewareId),
            onDelete: async (id: string) => {
              await deleteMiddleware(id);
              // State manager handles deletion and UI updates via subscription
            },
            setModelNodeExpanded: stableSetExpandedMiddlewares,
          },
        };
      }
      if (node.type === "backendService") {
        const serviceId = node.id.replace("service-", "");
        return {
          ...node,
          data: {
            ...node.data,
            isExpanded: expandedServices.has(node.id),
            onEdit: (() => {
              const editKey = `service-${serviceId}`;
              if (!editCallbacksCache.has(editKey)) {
                editCallbacksCache.set(editKey, () => handleEditEntity("service", serviceId));
              }
              return editCallbacksCache.get(editKey)!;
            })(),
            onDelete: async (id: string) => {
              await deleteService(id);
              // State manager handles deletion and UI updates via subscription
            },
            setModelNodeExpanded: stableSetExpandedServices,
          },
        };
      }
      if (node.type === "backendEndpoint") {
        const endpointId = node.id.replace("endpoint-", "");
        return {
          ...node,
          data: {
            ...node.data,
            isExpanded: expandedEndpoints.has(node.id),
            onEdit: (() => {
              const editKey = `endpoint-${endpointId}`;
              if (!editCallbacksCache.has(editKey)) {
                editCallbacksCache.set(editKey, () => handleEditEntity("endpoint", endpointId));
              }
              return editCallbacksCache.get(editKey)!;
            })(),
            onDelete: async (id: string) => {
              const result = await deleteEndpointOp(id);
              if (result.success) {
                // Remove endpoint from route groups (local UI state)
                setRouteGroups(prev => prev.map(rg => ({
                  ...rg,
                  endpointIds: rg.endpointIds.filter(eid => eid !== id)
                })).filter(rg => rg.endpointIds.length > 0)); // Remove empty route groups
              }
              // State manager handles deletion and UI updates via subscription
            },
            setModelNodeExpanded: stableSetExpandedEndpoints,
            onMergeRoute: handleMergeRoute,
          },
        };
      }
      if (node.type === "backendRouteGroup") {
        const routeGroupId = node.id.replace("route-group-", "");
        return {
          ...node,
          data: {
            ...node.data,
            isExpanded: expandedRouteGroups.has(node.id),
            onUnmerge: handleUnmergeRoute,
            setModelNodeExpanded: (nodeId: string, expanded: boolean) => {
              setExpandedRouteGroups(prev => {
                const newSet = new Set(prev);
                if (expanded) {
                  newSet.add(nodeId);
                } else {
                  newSet.delete(nodeId);
                }
                return newSet;
              });
            },
          },
        };
      }
      return node;
    });
  }, [nodes, expandedFunctions, expandedMiddlewares, expandedServices, expandedEndpoints, expandedRouteGroups, modelGroups, toggleFunctionExpansion, functionsMap, navigateToModel, handleEditEntity, editCallbacksCache, stableSetExpandedMiddlewares, stableSetExpandedServices, stableSetExpandedEndpoints, handleCreateModelGroup, handleUngroup, deleteService, deleteMiddleware, deleteFunction, deleteEndpointOp, handleMergeRoute, setRouteGroups]);

  // Memoize MiniMap nodeColor function to prevent recreation on every render
  const miniMapNodeColor = useCallback((node: Node) => {
    if (node.type === "backendModel") {
      const modelId = node.id.replace("model-", "");
      return getEntityColor("model", undefined, modelId);
    }
    if (node.type === "backendFunction") {
      const functionId = node.id.replace("function-", "");
      return getEntityColor("function", undefined, functionId);
    }
    if (node.type === "backendMiddleware") {
      return getEntityColor("middleware");
    }
    if (node.type === "backendService") {
      return getEntityColor("service");
    }
    if (node.type === "backendEndpoint") {
      const endpointData = node.data as any;
      const method = endpointData?.endpoint?.method || "GET";
      return getEntityColor("endpoint", method as any);
    }
    return colors.accent;
  }, [colors.accent]);

  const isLoading = commandLoading || isRefreshing;

  return (
    <div className="h-screen w-full" style={{ position: "relative" }}>
      {/* Backend Drawer */}
      <BackendDrawer
        backendData={null}
        backendEntitiesData={backendEntitiesData}
        onModelClick={navigateToModel}
        onFunctionClick={navigateToFunction}
        onMiddlewareClick={(id) => {
          navigateToMiddleware(id);
        }}
        onServiceClick={(id) => {
          navigateToService(id);
        }}
        onEndpointClick={(id) => {
          navigateToEndpoint(id);
        }}
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />

      {/* Entity Edit Drawer */}
      <EntityEditDrawer
        open={editDrawerOpen}
        onClose={() => {
          setEditDrawerOpen(false);
          setEditEntityType(null);
          setEditEntityId(null);
        }}
        entityType={editEntityType}
        entityId={editEntityId}
      />

      {/* Add Entity Button */}
      <EntityAddButton onAddEntity={handleAddEntity} />

      {/* Backend AI Chat Panel */}
      <BackendChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        projectId={searchParams.get("project") || "default"}
      />

      {/* Backend AI Chat Toggle Button */}
      <BackendChatToggle
        isOpen={isChatOpen}
        onClick={() => setIsChatOpen(true)}
      />

      {/* Merge Route Dialog */}
      {mergeDialogOpen && mergeDialogEndpointId && (() => {
        const endpoint = backendEntitiesData.endpoints.find(e => e.id === mergeDialogEndpointId);
        if (!endpoint) return null;

        const availableDepths = getAvailableDepths(endpoint);
        const depthOptions = availableDepths.map(depth => ({
          depth,
          label: getPathPrefixAtDepth(endpoint.path, depth),
          count: backendEntitiesData.endpoints.filter(e => {
            const epPrefix = getPathPrefixAtDepth(e.path, depth);
            const targetPrefix = getPathPrefixAtDepth(endpoint.path, depth);
            return epPrefix === targetPrefix && !routeGroups.some(rg => rg.endpointIds.includes(e.id));
          }).length,
        }));

        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000]" onClick={() => {
            setMergeDialogOpen(false);
            setMergeDialogEndpointId(null);
          }}>
            <div className="bg-[var(--primaryBackground)] border-2 border-[var(--primaryBorder)] rounded-lg p-6 max-w-md w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-[var(--primaryText)] mb-4">
                Merge Routes by Depth
              </h3>
              <p className="text-sm text-[var(--primaryText)] opacity-70 mb-4">
                Select the depth level to merge routes. Routes sharing the same path prefix at the selected depth will be grouped together.
              </p>
              <div className="space-y-2 mb-4">
                <div className="text-xs text-[var(--primaryText)] opacity-60 mb-2">
                  Endpoint: <span className="font-mono">{endpoint.path}</span>
                </div>
                {depthOptions.map((option) => (
                  <button
                    key={option.depth}
                    onClick={async () => {
                      await handleMergeRouteWithDepth(mergeDialogEndpointId, option.depth);
                    }}
                    className="w-full text-left p-3 rounded-md border border-[var(--primaryBorder)] hover:bg-[var(--hoverBackground)] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-[var(--primaryText)]">
                          Depth {option.depth}: {option.label}
                        </div>
                        <div className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                          {option.count} endpoint{option.count !== 1 ? 's' : ''} will be merged
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    setMergeDialogOpen(false);
                    setMergeDialogEndpointId(null);
                  }}
                  className="px-4 py-2 text-sm rounded-md border border-[var(--primaryBorder)] text-[var(--primaryText)] hover:bg-[var(--hoverBackground)] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Backend Action Buttons - Styled like database canvas toolbar */}
      <div className="absolute top-20 left-4 z-50">
        <div className="bg-[var(--hoverBackground)] flex flex-col items-center justify-between p-[2px] rounded-[.2rem] shadow-black/50 shadow">
          {/* Save Button */}
          <div
            onClick={handleSave}
            title="Save Backend State"
            className={`aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer ${isSaving ? "opacity-50 cursor-wait" : ""} ${!projectId ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <Save className={`w-6 h-6 ${isSaving ? "animate-pulse" : ""}`} />
          </div>

          {/* Reset Button (Full Sync) */}
          <div
            onClick={handleReset}
            title="Reset Backend View (Full Sync - Regenerates all entities)"
            className={`aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer ${isLoading || !extractedModels || extractedModels.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <RotateCcw className={`w-6 h-6 ${isLoading || isRefreshing ? "animate-spin" : ""}`} />
          </div>

          {/* Sync Models Only Button */}
          <div
            onClick={handleSyncModelsOnly}
            title="Sync Models Only (Updates database models without regenerating API routes)"
            className={`aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer ${isLoading || !extractedModels || extractedModels.length === 0 ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <RefreshCw className={`w-6 h-6 ${isRefreshing ? "animate-spin" : ""}`} />
          </div>

          {/* Model Group Toggle Removed (moved to node action) */}

          {/* All Items Button */}
          <div
            onClick={() => setIsDrawerOpen(!isDrawerOpen)}
            title="View all models, functions, services, middlewares, and endpoints"
            className="aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer"
          >
            <Rows3 className="w-6 h-6" />
          </div>

          {/* Ellipsis Separator */}
          <span className="w-full flex items-center h-2 justify-center rounded-[2px]">
            <span className="w-8 h-0.5 bg-[var(--primaryText)] opacity-30"></span>
          </span>
        </div>
      </div>

      {isLoading && backendEntitiesData.models.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 flex items-center justify-center bg-[var(--primaryBackground)] z-50"
        >
          <div className="flex flex-col items-center gap-4">
            <motion.div
              className="w-16 h-16 border-4 border-[var(--primaryText)] border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: "linear",
              }}
            />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-[var(--primaryText)] text-lg font-medium"
            >
              Loading Backend View...
            </motion.p>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="h-full w-full"
          style={{
            contain: 'layout style paint',
            willChange: isPanning ? 'transform' : 'auto'
          }}
        >
          <ReactFlow
            nodes={nodesWithExpansion}
            edges={memoizedEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            nodesDraggable={true}
            nodesConnectable={true}
            onConnect={onConnect}
            elementsSelectable={true}
            onlyRenderVisibleElements={true}
            elevateNodesOnSelect={false}
            elevateEdgesOnSelect={false}
            selectNodesOnDrag={false}
            zoomOnScroll={true}
            zoomOnPinch={true}
            nodesFocusable={false}
            edgesFocusable={false}
            autoPanOnConnect={false}
            autoPanOnNodeDrag={false}
            connectionRadius={20}
            deleteKeyCode={null}
            multiSelectionKeyCode={null}
            selectionKeyCode={null}
            proOptions={{ hideAttribution: true }}
            onMoveStart={() => setIsPanning(true)}
            onMoveEnd={() => setIsPanning(false)}
            defaultEdgeOptions={{
              type: "smoothstep",
              style: { strokeWidth: 3 },
              animated: false,
            }}
            connectionLineType={ConnectionLineType.SmoothStep}
            minZoom={0.1}
            maxZoom={2}
            defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
            nodeOrigin={[0.5, 0.5]}
            snapToGrid={false}
            snapGrid={[20, 20]}
            fitViewOptions={{ padding: 0.2, maxZoom: 1.5 }}
          >
            <Controls />
            <MiniMap
              position="bottom-right"
              bgColor="transparent"
              maskColor="#7c3aed33"
              pannable
              zoomable
              nodeColor={miniMapNodeColor}
            />
            <Background variant={BackgroundVariant.Dots} color={colors.text.primary} gap={16} />
          </ReactFlow>
        </motion.div>
      )}
      <ModelGroupCreationModal
        isOpen={isGroupCreationModalOpen}
        onClose={() => setIsGroupCreationModalOpen(false)}
        onConfirm={handleCreateModelGroup}
        availableModels={backendEntitiesData.models.filter(
          // Only show models that are not already in a group
          m => !modelGroups.some(g => g.modelIds.includes(m.id))
        )}
      />
    </div>
  );
}

export default function BackendView() {
  return (
    <ReactFlowProvider>
      <BackendViewCanvas />
    </ReactFlowProvider>
  );
}

