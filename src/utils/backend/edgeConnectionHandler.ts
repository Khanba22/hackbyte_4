/**
 * Edge Connection Handler Utility
 * 
 * Handles validation and state updates for edge connections in the backend workspace.
 * Uses a whitelist approach to validate handle combinations and updates entity state accordingly.
 */

import { Node, Connection } from "@xyflow/react";
import { ConnectionType } from "@/config/backendEdgeStyles";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";

/**
 * Handle type identifiers
 */
export type HandleType =
  | "model-source"
  | "model-target"
  | "function-source"
  | "function-target"
  | "middleware-source"
  | "middleware-target"
  | "service-source"
  | "service-target"
  | "service-function-source";

/**
 * Node type identifiers
 */
export type BackendNodeType =
  | "backendModel"
  | "backendFunction"
  | "backendMiddleware"
  | "backendService"
  | "backendEndpoint"
  | "backendEndpoint"
  | "backendRouteGroup"
  | "backendModelGroup";

/**
 * Connection validation result
 */
export interface ConnectionValidationResult {
  /** Whether the connection is valid */
  valid: boolean;
  /** Connection type if valid */
  connectionType?: ConnectionType;
  /** Error message if invalid */
  error?: string;
  /** Whether the source handle is disabled */
  sourceDisabled?: boolean;
  /** Whether the target handle is disabled */
  targetDisabled?: boolean;
}

/**
 * State update result
 */
export interface StateUpdateResult {
  /** Whether the update was successful */
  success: boolean;
  /** Error message if failed */
  error?: string;
  /** Updated entity IDs */
  updatedEntities?: string[];
}

/**
 * Connection handler configuration
 */
export interface ConnectionHandlerConfig {
  /** Function to get function by ID */
  getFunctionById?: (id: string) => FunctionInterface | undefined;
  /** Function to get endpoint by ID */
  getEndpointById?: (id: string) => EndPointInterface | undefined;
  /** Function to update function */
  updateFunction?: (functionId: string, updates: Partial<FunctionInterface>) => Promise<StateUpdateResult>;
  /** Function to update endpoint */
  updateEndpoint?: (endpointId: string, updates: Partial<EndPointInterface>) => Promise<StateUpdateResult>;
  /** Function to attach middleware to endpoint */
  attachMiddleware?: (endpointId: string, middlewareId: string) => Promise<StateUpdateResult>;
  /** Function to attach function to endpoint */
  attachFunction?: (endpointId: string, functionId: string) => Promise<StateUpdateResult>;
  /** Function to attach service to endpoint */
  attachService?: (endpointId: string, serviceId: string) => Promise<StateUpdateResult>;
  /** Function to update endpoint models */
  updateEndpointModels?: (endpoint: EndPointInterface, modelId: string, shouldAdd: boolean) => Promise<StateUpdateResult>;
  /** Function to update middleware */
  updateMiddleware?: (middlewareId: string, updates: Record<string, any>) => Promise<StateUpdateResult>;
}

/**
 * Valid connection configuration
 */
interface ValidConnection {
  /** Source node type */
  sourceType: BackendNodeType;
  /** Target node type */
  targetType: BackendNodeType;
  /** Required source handle pattern */
  sourceHandlePattern?: string;
  /** Required target handle pattern */
  targetHandlePattern?: string;
  /** Connection type */
  connectionType: ConnectionType;
  /** Priority for output (higher = more important) */
  outputPriority: number;
  /** Whether this connection is enabled */
  enabled: boolean;
}

/**
 * Whitelist of valid handle combinations
 * Maps source node type + target node type + handle patterns to connection types
 */
const CONNECTION_WHITELIST: ValidConnection[] = [
  // Model to Endpoint
  {
    sourceType: "backendModel",
    targetType: "backendEndpoint",
    targetHandlePattern: "model-target",
    connectionType: "model-to-endpoint",
    outputPriority: 3,
    enabled: true,
  },
  // Model to Route Group
  {
    sourceType: "backendModel",
    targetType: "backendRouteGroup",
    targetHandlePattern: "model-target",
    connectionType: "model-to-endpoint",
    outputPriority: 3,
    enabled: true,
  },
  // Model to Function
  {
    sourceType: "backendModel",
    targetType: "backendFunction",
    targetHandlePattern: "model-target",
    connectionType: "model-to-function",
    outputPriority: 2,
    enabled: true,
  },

  // Model Group to Endpoint
  {
    sourceType: "backendModelGroup",
    targetType: "backendEndpoint",
    targetHandlePattern: "model-target",
    connectionType: "model-to-endpoint",
    outputPriority: 3,
    enabled: true,
  },
  // Model Group to Function
  {
    sourceType: "backendModelGroup",
    targetType: "backendFunction",
    targetHandlePattern: "model-target",
    connectionType: "model-to-function",
    outputPriority: 2,
    enabled: true,
  },
  // Model Group to Service Function (Dependency)
  {
    sourceType: "backendModelGroup",
    targetType: "backendService",
    targetHandlePattern: "service-function-model-",
    connectionType: "model-to-function",
    outputPriority: 3,
    enabled: true,
  },
  // Middleware to Endpoint
  {
    sourceType: "backendMiddleware",
    targetType: "backendEndpoint",
    targetHandlePattern: "middleware-target",
    connectionType: "middleware-to-endpoint",
    outputPriority: 2,
    enabled: true,
  },
  // Middleware to Route Group
  {
    sourceType: "backendMiddleware",
    targetType: "backendRouteGroup",
    targetHandlePattern: "middleware-target",
    connectionType: "middleware-to-endpoint",
    outputPriority: 2,
    enabled: true,
  },
  // Function to Middleware
  {
    sourceType: "backendFunction",
    targetType: "backendMiddleware",
    sourceHandlePattern: "function-source",
    targetHandlePattern: "function-target",
    connectionType: "function-to-middleware",
    outputPriority: 1,
    enabled: true,
  },
  // Function to Service (Service Function External Dependency)
  {
    sourceType: "backendFunction",
    targetType: "backendService",
    sourceHandlePattern: "function-source",
    targetHandlePattern: "service-function-external-",
    connectionType: "function-to-function",
    outputPriority: 2,
    enabled: true,
  },
  // Service to Endpoint
  {
    sourceType: "backendService",
    targetType: "backendEndpoint",
    targetHandlePattern: "service-target",
    connectionType: "service-to-endpoint",
    outputPriority: 2,
    enabled: true,
  },
  // Service Function to Endpoint
  {
    sourceType: "backendService",
    targetType: "backendEndpoint",
    sourceHandlePattern: "service-function-",
    targetHandlePattern: "service-target",
    connectionType: "service-function-to-endpoint",
    outputPriority: 3,
    enabled: true,
  },
  // Service to Route Group
  {
    sourceType: "backendService",
    targetType: "backendRouteGroup",
    targetHandlePattern: "service-target",
    connectionType: "service-to-endpoint",
    outputPriority: 2,
    enabled: true,
  },
  // Service Function to Route Group
  {
    sourceType: "backendService",
    targetType: "backendRouteGroup",
    sourceHandlePattern: "service-function-",
    targetHandlePattern: "service-target",
    connectionType: "service-function-to-endpoint",
    outputPriority: 3,
    enabled: true,
  },
  // Service to Function
  {
    sourceType: "backendService",
    targetType: "backendFunction",
    targetHandlePattern: "function-",
    connectionType: "service-to-function",
    outputPriority: 1,
    enabled: true,
  },
  // Function to Function (Function A uses Function B)
  // Function A's bottom handle (source) connects to Function B's top handle (target)
  {
    sourceType: "backendFunction",
    targetType: "backendFunction",
    sourceHandlePattern: "function-source",
    targetHandlePattern: "function-target",
    connectionType: "function-to-function",
    outputPriority: 4, // High priority - function dependencies are critical
    enabled: true,
  },
  // Service to Middleware
  {
    sourceType: "backendService",
    targetType: "backendMiddleware",
    connectionType: "service-to-middleware",
    outputPriority: 1,
    enabled: true,
  },
  // Model to Service Function (Dependency)
  {
    sourceType: "backendModel",
    targetType: "backendService",
    targetHandlePattern: "service-function-model-",
    connectionType: "model-to-function", // Reusing logic
    outputPriority: 3,
    enabled: true,
  },
  // Service to Service Function (Dependency - Function needs Service)
  {
    sourceType: "backendService",
    targetType: "backendService",
    targetHandlePattern: "service-function-service-",
    connectionType: "service-to-service-function-dependency",
    outputPriority: 3,
    enabled: true,
  },
  // Function (External) to Service Function (Dependency)
  {
    sourceType: "backendFunction", // If source is standalone function
    targetType: "backendService",
    targetHandlePattern: "service-function-external-",
    connectionType: "function-to-function", // Reusing logic but target is Service Node
    outputPriority: 3,
    enabled: true,
  },
  // Service Function (via Service Node) to Service Function (via Service Node) - External Function Dependency
  {
    sourceType: "backendService",
    targetType: "backendService",
    sourceHandlePattern: "service-function-",
    targetHandlePattern: "service-function-external-",
    connectionType: "service-function-to-service-function-dependency",
    outputPriority: 3,
    enabled: true,
  },
  // Service Function (via Service Node) to Service Function's SERVICE handle (via Service Node) - Service Dependency
  {
    sourceType: "backendService",
    targetType: "backendService",
    sourceHandlePattern: "service-function-",
    targetHandlePattern: "service-function-service-",
    connectionType: "service-function-to-service-function-service-dependency",
    outputPriority: 3,
    enabled: true,
  },
  // Service to Service (Generic - Low Priority)
  {
    sourceType: "backendService",
    targetType: "backendService",
    connectionType: "service-to-service",
    outputPriority: 1,
    enabled: true,
  }
];

/**
 * Disabled handle patterns (handles that should not accept connections)
 */
const DISABLED_HANDLE_PATTERNS: string[] = [
  // Add patterns for handles that should be disabled
  // Example: "locked-", "readonly-"
];

/**
 * Invalid connection combinations
 */
const INVALID_COMBINATIONS: Array<{
  sourceType: BackendNodeType;
  targetType: BackendNodeType;
  reason: string;
}> = [
    // Add invalid combinations here
    // Example: { sourceType: "backendModel", targetType: "backendMiddleware", reason: "Models cannot connect to middlewares" }
  ];

/**
 * Check if a handle is disabled
 */
function isHandleDisabled(handleId: string | null | undefined): boolean {
  if (!handleId) return false;
  return DISABLED_HANDLE_PATTERNS.some(pattern => handleId.includes(pattern));
}

/**
 * Check if a connection combination is invalid
 */
function isInvalidCombination(
  sourceType: BackendNodeType | undefined,
  targetType: BackendNodeType | undefined
): { invalid: boolean; reason?: string } {
  if (!sourceType || !targetType) {
    return { invalid: false };
  }

  const invalid = INVALID_COMBINATIONS.find(
    combo => combo.sourceType === sourceType && combo.targetType === targetType
  );

  return invalid ? { invalid: true, reason: invalid.reason } : { invalid: false };
}

/**
 * Check if handle matches pattern
 */
function matchesHandlePattern(handleId: string | null | undefined, pattern?: string): boolean {
  if (!pattern) return true; // No pattern means any handle is valid
  if (!handleId) return false;
  return handleId.includes(pattern);
}

/**
 * Extract entity ID from node ID
 */
function extractEntityId(nodeId: string, nodeType: BackendNodeType): string {
  const prefixMap: Record<BackendNodeType, string> = {
    backendModel: "model-",
    backendFunction: "function-",
    backendMiddleware: "middleware-",
    backendService: "service-",
    backendEndpoint: "endpoint-",
    backendRouteGroup: "route-group-",
    backendModelGroup: "model-group-",
  };

  const prefix = prefixMap[nodeType];
  if (prefix && nodeId.startsWith(prefix)) {
    return nodeId.replace(prefix, "");
  }
  return nodeId;
}

/**
 * Extract endpoint ID from route group handle
 */
function extractEndpointIdFromHandle(handleId: string | null | undefined): string | null {
  if (!handleId) return null;

  // Pattern: route-group-{id}-{endpointId}-{handleType}
  const match = handleId.match(/-([a-zA-Z0-9-]+)-(model|middleware|service)-target$/);
  return match ? match[1] : null;
}

/**
 * Extract function ID from service function handle
 */
function extractFunctionIdFromHandle(handleId: string | null | undefined): string | null {
  if (!handleId) return null;

  // Specific patterns first (longest match)
  if (handleId.includes("service-function-model-")) {
    return handleId.replace("service-function-model-", "");
  }
  if (handleId.includes("service-function-service-")) {
    return handleId.replace("service-function-service-", "");
  }
  if (handleId.includes("service-function-external-")) {
    return handleId.replace("service-function-external-", "");
  }

  // Pattern: service-function-{functionId} (Generic source)
  if (handleId.includes("service-function-")) {
    return handleId.replace("service-function-", "");
  }
  return null;
}

/**
 * Validate a connection between two handles
 */
export function validateConnection(
  sourceNode: Node | null,
  targetNode: Node | null,
  sourceHandle?: string | null,
  targetHandle?: string | null
): ConnectionValidationResult {
  console.log(`[EdgeHandler] Validating connection: ${sourceNode?.type} -> ${targetNode?.type} handles: ${sourceHandle} -> ${targetHandle}`);

  // Check if nodes exist
  if (!sourceNode || !targetNode) {
    return {
      valid: false,
      error: "Source or target node is missing",
    };
  }

  const sourceType = sourceNode.type as BackendNodeType;
  const targetType = targetNode.type as BackendNodeType;

  // Check for invalid combinations
  const invalidCheck = isInvalidCombination(sourceType, targetType);
  if (invalidCheck.invalid) {
    return {
      valid: false,
      error: invalidCheck.reason || "Invalid connection combination",
    };
  }

  // Check if handles are disabled
  const sourceDisabled = isHandleDisabled(sourceHandle);
  const targetDisabled = isHandleDisabled(targetHandle);

  if (sourceDisabled || targetDisabled) {
    return {
      valid: false,
      error: "One or more handles are disabled",
      sourceDisabled,
      targetDisabled,
    };
  }

  // Find matching connection in whitelist
  const validConnection = CONNECTION_WHITELIST.find(conn => {
    if (conn.sourceType !== sourceType || conn.targetType !== targetType) {
      return false;
    }

    const sourceMatches = matchesHandlePattern(sourceHandle, conn.sourceHandlePattern);
    const targetMatches = matchesHandlePattern(targetHandle, conn.targetHandlePattern);

    if (sourceMatches && targetMatches && conn.enabled) {
      console.log(`[EdgeHandler] Matched rule: ${conn.connectionType}`);
      return true;
    }
    return false;
  });

  if (!validConnection) {
    console.warn(`[EdgeHandler] No matching rule found for ${sourceType} -> ${targetType}`);
    return {
      valid: false,
      error: `Invalid connection: ${sourceType} → ${targetType} with handles (${sourceHandle || "none"} → ${targetHandle || "none"})`,
    };
  }

  return {
    valid: true,
    connectionType: validConnection.connectionType,
  };
}

// ... (rest of file until updateStateForConnection)

/**
 * Update state based on connection type
 */
export async function updateStateForConnection(
  connection: Connection,
  sourceNode: Node,
  targetNode: Node,
  connectionType: ConnectionType,
  config: ConnectionHandlerConfig
): Promise<StateUpdateResult> {
  console.log(`[EdgeHandler] Updating state for connection type: ${connectionType}`);
  // ... (rest of function implementation)
  const sourceType = sourceNode.type as BackendNodeType;
  const targetType = targetNode.type as BackendNodeType;

  let sourceId = extractEntityId(sourceNode.id, sourceType);
  const targetId = extractEntityId(targetNode.id, targetType);

  // Special handling for Model Group: Extract real model ID from handle
  if (sourceType === "backendModelGroup") {
    // Handle format: {modelId}-model-source
    if (connection.sourceHandle && connection.sourceHandle.endsWith("-model-source")) {
      sourceId = connection.sourceHandle.replace("-model-source", "").replace("model-", "");
    }
  }

  try {
    switch (connectionType) {
      case "function-to-function": {
        // Function A uses Function B → Add Function A's ID to Function B's externalFunctionsNeeded
        // Special handling: If target is a Service node, extract function ID from handle
        let actualTargetId = targetId;

        if (targetType === "backendService") {
          const extractedId = extractFunctionIdFromHandle(connection.targetHandle || null);
          if (extractedId) {
            actualTargetId = extractedId;
          } else {
            return { success: false, error: "Could not extract target function ID from service handle" };
          }
        }

        const targetFunction = config.getFunctionById?.(actualTargetId);
        if (!targetFunction) {
          return { success: false, error: `Target function ${actualTargetId} not found` };
        }

        const sourceFunction = config.getFunctionById?.(sourceId);
        if (!sourceFunction) {
          return { success: false, error: `Source function ${sourceId} not found` };
        }

        const currentExternalFunctions = targetFunction.externalFunctionsNeeded || [];
        if (!currentExternalFunctions.includes(sourceId)) {
          const updated = [...currentExternalFunctions, sourceId];
          const result = await config.updateFunction?.(actualTargetId, {
            externalFunctionsNeeded: updated,
          });

          if (!result?.success) {
            return { success: false, error: result?.error || "Failed to update function" };
          }

          return {
            success: true,
            updatedEntities: [actualTargetId],
          };
        }

        return { success: true, updatedEntities: [] };
      }

      case "model-to-function": {
        // Model to Function → Add model ID to function's modelsRequired
        let functionId = targetId;

        // If target is a Service node, extract function ID from handle
        if (targetType === "backendService") {
          const extractedId = extractFunctionIdFromHandle(connection.targetHandle || null);
          if (extractedId) {
            functionId = extractedId;
          } else {
            return { success: false, error: "Could not extract function ID from handle on service node" };
          }
        }

        const targetFunction = config.getFunctionById?.(functionId);
        if (!targetFunction) {
          return { success: false, error: `Target function ${functionId} not found` };
        }

        const currentModels = targetFunction.modelsRequired || [];
        if (!currentModels.includes(sourceId)) {
          const updated = [...currentModels, sourceId];
          // Use functionId (which may differ from targetId if target is a Service node)
          const result = await config.updateFunction?.(functionId, {
            modelsRequired: updated,
          });

          if (!result?.success) {
            return { success: false, error: result?.error || "Failed to update function" };
          }

          return {
            success: true,
            updatedEntities: [functionId],
          };
        }

        return { success: true, updatedEntities: [] };
      }

      case "model-to-endpoint": {
        // Model to Endpoint → Add model ID to endpoint's modelsRequired
        const endpointId = extractEndpointIdFromHandle(connection.targetHandle || null) || targetId;
        const endpoint = config.getEndpointById?.(endpointId);

        if (!endpoint) {
          return { success: false, error: `Endpoint ${endpointId} not found` };
        }

        const result = await config.updateEndpointModels?.(endpoint, sourceId, true);

        if (!result?.success) {
          return { success: false, error: result?.error || "Failed to update endpoint models" };
        }

        return {
          success: true,
          updatedEntities: [endpointId],
        };
      }

      case "middleware-to-endpoint": {
        // Middleware to Endpoint → Attach middleware to endpoint
        const endpointId = extractEndpointIdFromHandle(connection.targetHandle || null) || targetId;
        const result = await config.attachMiddleware?.(endpointId, sourceId);

        if (!result?.success) {
          return { success: false, error: result?.error || "Failed to attach middleware" };
        }

        return {
          success: true,
          updatedEntities: [endpointId],
        };
      }

      case "service-to-endpoint": {
        // Service to Endpoint → Attach service to endpoint
        const endpointId = extractEndpointIdFromHandle(connection.targetHandle || null) || targetId;
        const result = await config.attachService?.(endpointId, sourceId);

        if (!result?.success) {
          return { success: false, error: result?.error || "Failed to attach service" };
        }

        return {
          success: true,
          updatedEntities: [endpointId],
        };
      }

      case "service-function-to-endpoint": {
        // Service Function to Endpoint → Attach function to endpoint
        const functionId = extractFunctionIdFromHandle(connection.sourceHandle || null);
        if (!functionId) {
          return { success: false, error: "Could not extract function ID from handle" };
        }

        const endpointId = extractEndpointIdFromHandle(connection.targetHandle || null) || targetId;
        const result = await config.attachFunction?.(endpointId, functionId);

        if (!result?.success) {
          return { success: false, error: result?.error || "Failed to attach function" };
        }

        return {
          success: true,
          updatedEntities: [endpointId],
        };
      }

      case "function-to-middleware": {
        // Function to Middleware → Add function ID to middleware's functionIds
        // Source is the Function, Target is the Middleware
        const middlewareId = targetId;

        console.log(`[EdgeHandler] Connecting function ${sourceId} to middleware ${middlewareId}`);

        // Get current middleware data to append function ID
        // We use 'any' cast here as Node data is generic but we know structure
        const middleware = targetNode?.data?.middleware as any;
        const currentFunctionIds: string[] = middleware?.functionIds ||
          (middleware?.functionId ? [middleware.functionId] : []);

        // Prevent duplicates
        if (currentFunctionIds.includes(sourceId)) {
          return { success: true, updatedEntities: [middlewareId] };
        }

        const updatedFunctionIds = [...currentFunctionIds, sourceId];

        const result = await config.updateMiddleware?.(middlewareId, {
          functionIds: updatedFunctionIds,
          // Clear deprecated field if migrating, or leave it. 
          // We'll leave it alone as deprecated field might be read-only in some views
        });

        if (!result?.success) {
          return { success: false, error: result?.error || "Failed to update middleware with function" };
        }

        return {
          success: true,
          updatedEntities: [middlewareId]
        };
      }

      case "service-to-function": {
        // Service to Function → This is typically handled by service's functionIds
        // No state update needed as service already has functionIds
        return { success: true, updatedEntities: [] };
      }

      case "service-to-service": {
        // These connections don't require state updates
        return { success: true, updatedEntities: [] };
      }

      case "service-to-service-function-dependency": {
        // Service A connected to Service B's function handle (Service B's function needs Service A)
        const functionId = extractFunctionIdFromHandle(connection.targetHandle || null);
        if (!functionId) {
          return { success: false, error: "Could not extract target function ID from handle" };
        }

        // Target is the Service Node containing the function
        // But we need to update the FUNCTION.
        // config.updateFunction should handle finding the function even if it's in a service (we'll ensure that in BackendView)

        const targetFunction = config.getFunctionById?.(functionId);
        if (!targetFunction) {
          return { success: false, error: `Target function ${functionId} not found` };
        }

        const currentServices = targetFunction.servicesNeeded || [];
        if (!currentServices.includes(sourceId)) {
          const updated = [...currentServices, sourceId];
          const result = await config.updateFunction?.(functionId, {
            servicesNeeded: updated,
          });

          if (!result?.success) {
            return { success: false, error: result?.error || "Failed to update function services" };
          }

          // Return updated service entity ID (targetId is the service ID)
          return {
            success: true,
            updatedEntities: [targetId],
          };
        }
        return { success: true, updatedEntities: [] };
      }

      case "service-function-to-service-function-dependency": {
        // Service Function 1 (Source) -> Service Function 2 (Target) (External Function Dep)

        const sourceFunctionId = extractFunctionIdFromHandle(connection.sourceHandle || null);
        const targetFunctionId = extractFunctionIdFromHandle(connection.targetHandle || null);

        if (!sourceFunctionId || !targetFunctionId) {
          return { success: false, error: "Could not extract function IDs" };
        }

        const targetFunction = config.getFunctionById?.(targetFunctionId);
        if (!targetFunction) {
          return { success: false, error: `Target function ${targetFunctionId} not found` };
        }

        const currentExternal = targetFunction.externalFunctionsNeeded || [];
        if (!currentExternal.includes(sourceFunctionId)) {
          const updated = [...currentExternal, sourceFunctionId];
          const result = await config.updateFunction?.(targetFunctionId, {
            externalFunctionsNeeded: updated
          });

          if (!result?.success) {
            return { success: false, error: result?.error || "Failed to update function external dependencies" };
          }

          return {
            success: true,
            updatedEntities: [targetId],
          };
        }
        return { success: true, updatedEntities: [] };
      }

      case "service-function-to-service-function-service-dependency": {
        // Service Function 1 (from Service A) -> Service Function 2's SERVICE handle (from Service B)
        // This adds Service A's ID to Service Function 2's servicesNeeded

        const targetFunctionId = extractFunctionIdFromHandle(connection.targetHandle || null);

        if (!targetFunctionId) {
          return { success: false, error: "Could not extract target function ID from handle" };
        }

        const targetFunction = config.getFunctionById?.(targetFunctionId);
        if (!targetFunction) {
          return { success: false, error: `Target function ${targetFunctionId} not found` };
        }

        // sourceId is the service ID (extracted from the source node which is a backendService)
        const currentServices = targetFunction.servicesNeeded || [];
        if (!currentServices.includes(sourceId)) {
          const updated = [...currentServices, sourceId];
          console.log(`[EdgeHandler] Adding service dependency: Function ${targetFunctionId} needs Service ${sourceId}`);
          const result = await config.updateFunction?.(targetFunctionId, {
            servicesNeeded: updated,
          });

          if (!result?.success) {
            console.error(`[EdgeHandler] Failed to update function services: ${result?.error}`);
            return { success: false, error: result?.error || "Failed to update function services" };
          }

          return {
            success: true,
            updatedEntities: [targetFunctionId],
          };
        }
        return { success: true, updatedEntities: [] };
      }

      default: {
        return {
          success: false,
          error: `Unhandled connection type: ${connectionType}`,
        };
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during state update",
    };
  }
}

/**
 * Main function to handle edge connection
 * Validates the connection and updates state accordingly
 */
export async function handleEdgeConnection(
  connection: Connection,
  sourceNode: Node | null,
  targetNode: Node | null,
  config: ConnectionHandlerConfig
): Promise<{
  valid: boolean;
  connectionType?: ConnectionType;
  error?: string;
  stateUpdate?: StateUpdateResult;
}> {
  // Validate connection
  const validation = validateConnection(
    sourceNode,
    targetNode,
    connection.sourceHandle || null,
    connection.targetHandle || null
  );

  if (!validation.valid) {
    return {
      valid: false,
      error: validation.error,
    };
  }

  // Update state if validation passed
  if (validation.connectionType && sourceNode && targetNode) {
    const stateUpdate = await updateStateForConnection(
      connection,
      sourceNode,
      targetNode,
      validation.connectionType,
      config
    );

    return {
      valid: true,
      connectionType: validation.connectionType,
      stateUpdate,
    };
  }

  return {
    valid: true,
    connectionType: validation.connectionType,
  };
}

