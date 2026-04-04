/**
 * Edge Style Configuration for Backend View
 * Defines visual styles for different types of connections between entities
 */

import { EntityColors } from "@/constants/backend/entityColors";

/**
 * React Flow edge type options
 */
export type EdgeType = "default" | "straight" | "step" | "smoothstep" | "bezier";

export type ConnectionType =
    | "model-to-endpoint"
    | "middleware-to-endpoint"
    | "service-to-endpoint"
    | "service-to-middleware"
    | "service-to-service"
    | "service-function-to-endpoint"
    | "service-to-function"
    | "middleware-to-function"
    | "function-to-middleware"
    | "model-to-function"
    | "function-to-function"
    | "service-to-service-function-dependency"
    | "service-function-to-service-function-dependency"
    | "service-function-to-service-function-service-dependency";

/**
 * Edge style configuration
 */
export interface EdgeStyleConfig {
    /** React Flow edge type */
    type: EdgeType;
    /** Stroke color */
    stroke: string;
    /** Stroke width */
    strokeWidth: number;
    /** Stroke dash array for dashed/jagged lines (e.g., [5, 5] for dashed) */
    strokeDasharray?: string | number;
    /** Animation enabled */
    animated?: boolean;
    /** Additional style properties */
    style?: Record<string, unknown>;
}

/**
 * Edge style configuration map
 */
export const EDGE_STYLE_CONFIG: Record<ConnectionType, EdgeStyleConfig> = {
    // Model to Endpoint: Solid line (default smoothstep)
    "model-to-endpoint": {
        type: "smoothstep",
        stroke: EntityColors.databaseModel,
        strokeWidth: 2,
        animated: false,
    },

    // Middleware to Endpoint: Dashed line
    "middleware-to-endpoint": {
        type: "smoothstep",
        stroke: EntityColors.middleware,
        strokeWidth: 2,
        strokeDasharray: "5 5", // Dashed pattern
        animated: false,
    },

    // Service to Endpoint: Solid line
    "service-to-endpoint": {
        type: "smoothstep",
        stroke: EntityColors.service,
        strokeWidth: 2,
        animated: false,
    },

    // Service Function to Endpoint: Dotted line (more detailed than service-to-endpoint)
    "service-function-to-endpoint": {
        type: "smoothstep",
        stroke: EntityColors.service,
        strokeWidth: 2,
        strokeDasharray: "2 4", // Dotted pattern
        animated: false,
    },

    // Service to Middleware: Jagged/stepped line
    "service-to-middleware": {
        type: "step", // Stepped/zigzag appearance
        stroke: EntityColors.service,
        strokeWidth: 2,
        strokeDasharray: "8 4", // Jagged pattern
        animated: false,
    },

    // Service to Service: Wavy/dashed line for orchestration
    "service-to-service": {
        type: "smoothstep",
        stroke: EntityColors.service,
        strokeWidth: 2,
        strokeDasharray: "10 5 2 5", // Wavy pattern
        animated: false,
    },

    // Service to Function: Solid line connecting service to its function
    "service-to-function": {
        type: "smoothstep",
        stroke: EntityColors.service,
        strokeWidth: 2,
        strokeDasharray: "3 3", // Light dashed pattern
        animated: false,
    },

    // Middleware to Function: Dashed line connecting middleware to its function
    "middleware-to-function": {
        type: "smoothstep",
        stroke: EntityColors.middleware,
        strokeWidth: 2,
        strokeDasharray: "4 4", // Dashed pattern
        animated: false,
    },

    // Function to Middleware: Dashed line connecting function to middleware (Dependency)
    "function-to-middleware": {
        type: "smoothstep",
        stroke: EntityColors.function,
        strokeWidth: 2,
        strokeDasharray: "2 2", // Light dashed pattern
        animated: false,
    },

    // Model to Function: Solid line for database model ingress to function
    "model-to-function": {
        type: "smoothstep",
        stroke: EntityColors.databaseModel,
        strokeWidth: 2,
        animated: false,
    },

    // Function to Function: Solid line for function-to-function connections (DRY operations)
    // Function A uses Function B: Function A's top handle connects to Function B's bottom handle
    "function-to-function": {
        type: "smoothstep",
        stroke: EntityColors.function,
        strokeWidth: 2,
        strokeDasharray: "2 2", // Light dashed pattern to distinguish from model connections
        animated: false,
    },

    // Service to Service Function Dependency: Service A -> Service B Function
    "service-to-service-function-dependency": {
        type: "smoothstep",
        stroke: EntityColors.service,
        strokeWidth: 2,
        strokeDasharray: "2 2", // Fine dots
        animated: false,
    },

    // Service Function to Service Function Dependency: Func A -> Func B
    "service-function-to-service-function-dependency": {
        type: "smoothstep",
        stroke: EntityColors.function,
        strokeWidth: 2,
        strokeDasharray: "4 2", // Dash-dot
        animated: false,
    },

    // Service Function to Service Function SERVICE Dependency: Func A -> Func B's servicesNeeded
    "service-function-to-service-function-service-dependency": {
        type: "smoothstep",
        stroke: EntityColors.service,
        strokeWidth: 2,
        strokeDasharray: "4 2", // Dash-dot
        animated: false,
    },
};

/**
 * Get edge style configuration for a connection type
 */
export function getEdgeStyle(connectionType: ConnectionType): EdgeStyleConfig {
    return EDGE_STYLE_CONFIG[connectionType] || EDGE_STYLE_CONFIG["model-to-endpoint"];
}

/**
 * Helper to determine connection type from source and target node types
 */
export function determineConnectionType(
    sourceType: string,
    targetType: string,
    sourceHandle?: string | null,
    targetHandle?: string | null
): ConnectionType {
    // Service function to endpoint (identified by handle)
    if (sourceHandle?.includes("service-function-") && targetType === "backendEndpoint") {
        return "service-function-to-endpoint";
    }

    // Service to endpoint
    if (sourceType === "backendService" && targetType === "backendEndpoint") {
        return "service-to-endpoint";
    }

    // Model to endpoint
    if (sourceType === "backendModel" && targetType === "backendEndpoint") {
        return "model-to-endpoint";
    }

    // Middleware to endpoint
    if (sourceType === "backendMiddleware" && targetType === "backendEndpoint") {
        return "middleware-to-endpoint";
    }

    // Service to middleware
    if (sourceType === "backendService" && targetType === "backendMiddleware") {
        return "service-to-middleware";
    }

    // Service to service
    if (sourceType === "backendService" && targetType === "backendService") {
        return "service-to-service";
    }

    // Model to Function (via model-target handle)
    if (sourceType === "backendModel" && targetType === "backendFunction" && targetHandle?.includes("model-target")) {
        return "model-to-function";
    }

    // Function to Middleware: Function A -> Middleware
    if (sourceType === "backendFunction" && targetType === "backendMiddleware") {
        return "function-to-middleware";
    }

    // Function to Function: Function A uses Function B
    // Function A's top handle (target) connects to Function B's bottom handle (source)
    if (sourceType === "backendFunction" && targetType === "backendFunction" && sourceHandle?.includes("function-source") && targetHandle?.includes("function-target")) {
        return "function-to-function";
    }

    // Default fallback
    return "model-to-endpoint";
}

