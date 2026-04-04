/**
 * Entity Color Pools
 * Centralized color pools for all entity types
 * Colors are selected randomly from these pools to ensure consistency
 * Base colors come from EntityColors
 */

import { EntityColors } from "./entityColors";

/**
 * Service Color Pool
 * Blue tones for services
 */
export const SERVICE_COLOR_POOL: string[] = [
  "#3b82f6", // Blue 500
  "#2563eb", // Blue 600
  "#1d4ed8", // Blue 700
  "#0ea5e9", // Sky 500
  "#0284c7", // Sky 600
  "#0369a1", // Sky 700
  "#60a5fa", // Blue 400
  "#38bdf8", // Sky 400
];

/**
 * Middleware Color Pool
 * Amber/Orange tones for middlewares
 */
export const MIDDLEWARE_COLOR_POOL: string[] = [
  "#f59e0b", // Amber 500
  "#d97706", // Amber 600
  "#b45309", // Amber 700
  "#f97316", // Orange 500
  "#ea580c", // Orange 600
  "#c2410c", // Orange 700
  "#fb923c", // Orange 400
  "#fbbf24", // Amber 400
];

/**
 * Function Color Pool
 * Purple/Violet tones for functions
 */
export const FUNCTION_COLOR_POOL: string[] = [
  "#8b5cf6", // Violet 500
  "#7c3aed", // Violet 600
  "#6d28d9", // Violet 700
  "#a855f7", // Fuchsia 500
  "#9333ea", // Fuchsia 600
  "#7e22ce", // Fuchsia 700
  "#a78bfa", // Violet 400
  "#c084fc", // Fuchsia 400
];

/**
 * Endpoint Color Pool
 * Method-specific color pools
 */
export const ENDPOINT_COLOR_POOLS = {
  GET: [
    "#10b981", // Emerald 500
    "#059669", // Emerald 600
    "#047857", // Emerald 700
    "#22c55e", // Green 500
    "#16a34a", // Green 600
    "#15803d", // Green 700
  ],
  POST: [
    "#3b82f6", // Blue 500
    "#2563eb", // Blue 600
    "#1d4ed8", // Blue 700
    "#0ea5e9", // Sky 500
    "#0284c7", // Sky 600
  ],
  PUT: [
    "#f59e0b", // Amber 500
    "#d97706", // Amber 600
    "#b45309", // Amber 700
    "#f97316", // Orange 500
    "#ea580c", // Orange 600
  ],
  PATCH: [
    "#8b5cf6", // Violet 500
    "#7c3aed", // Violet 600
    "#6d28d9", // Violet 700
    "#a855f7", // Fuchsia 500
    "#9333ea", // Fuchsia 600
  ],
  DELETE: [
    "#ef4444", // Red 500
    "#dc2626", // Red 600
    "#b91c1c", // Red 700
    "#f87171", // Red 400
    "#fb7185", // Rose 400
  ],
  OPTIONS: [
    "#6b7280", // Gray 500
    "#4b5563", // Gray 600
    "#374151", // Gray 700
  ],
  HEAD: [
    "#6366f1", // Indigo 500
    "#4f46e5", // Indigo 600
    "#4338ca", // Indigo 700
  ],
};

/**
 * Model Color Pool
 * Purple/Indigo tones for database models
 */
export const MODEL_COLOR_POOL: string[] = [
  "#7b61ff", // Custom purple
  "#6366f1", // Indigo 500
  "#4f46e5", // Indigo 600
  "#4338ca", // Indigo 700
  "#818cf8", // Indigo 400
  "#8b5cf6", // Violet 500
  "#7c3aed", // Violet 600
];


/**
 * Get a random color from a color pool
 * Uses entity ID as seed for consistent color assignment
 */
export function getColorFromPool(
  pool: string[],
  entityId?: string
): string {
  if (pool.length === 0) {
    return "#6b7280"; // Default gray
  }

  if (entityId) {
    // Use entity ID as seed for consistent color assignment
    // This ensures the same entity always gets the same color
    let hash = 0;
    for (let i = 0; i < entityId.length; i++) {
      const char = entityId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    const index = Math.abs(hash) % pool.length;
    return pool[index];
  }

  // Random selection if no ID provided
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Get color for a service entity
 * All services use the same color
 */
export function getServiceColor(serviceId?: string): string {
  // Return single color for all services (ignore serviceId)
  return EntityColors.service;
}

/**
 * Get color for a middleware entity
 * All middlewares use the same color
 */
export function getMiddlewareColor(middlewareId?: string): string {
  // Return single color for all middlewares (ignore middlewareId)
  return EntityColors.middleware;
}

/**
 * Get color for a function entity
 */
export function getFunctionColor(functionId?: string): string {
  return getColorFromPool(FUNCTION_COLOR_POOL, functionId);
}

/**
 * Get color for an endpoint entity based on HTTP method
 * Each method has a single fixed color (ignore endpointId)
 */
export function getEndpointColor(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS" | "HEAD",
  endpointId?: string
): string {
  // Return single fixed color per method (ignore endpointId) - from EntityColors
  const methodColors: Record<string, string> = {
    GET: EntityColors.endpoint.GET,
    POST: EntityColors.endpoint.POST,
    PUT: EntityColors.endpoint.PUT,
    PATCH: EntityColors.endpoint.PATCH,
    DELETE: EntityColors.endpoint.DELETE,
    OPTIONS: EntityColors.middleware, // Use middleware color as fallback
    HEAD: EntityColors.databaseModel, // Use database model color as fallback
  };

  return methodColors[method] || methodColors.GET;
}

/**
 * Get color for a model entity
 */
export function getModelColor(modelId?: string): string {
  return getColorFromPool(MODEL_COLOR_POOL, modelId);
}


/**
 * Get all color pools (for reference/debugging)
 */
export const ALL_COLOR_POOLS = {
  service: SERVICE_COLOR_POOL,
  middleware: MIDDLEWARE_COLOR_POOL,
  function: FUNCTION_COLOR_POOL,
  endpoint: ENDPOINT_COLOR_POOLS,
  model: MODEL_COLOR_POOL,
} as const;



