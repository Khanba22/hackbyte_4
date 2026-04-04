/**
 * Color scheme for backend entities
 * Each entity type has distinct colors and visual styles
 * Base colors come from EntityColors - this file generates palettes from them
 */

import { EntityColors } from "./entityColors";
import { VisualDesignSchema, getEndpointVisualConfig, type ComponentVisualConfig } from "./visualDesignSchema";
import {
  getServiceColor,
  getMiddlewareColor,
  getFunctionColor,
  getEndpointColor,
  getModelColor,
  SERVICE_COLOR_POOL,
  MIDDLEWARE_COLOR_POOL,
  FUNCTION_COLOR_POOL,
  MODEL_COLOR_POOL,
  ENDPOINT_COLOR_POOLS,
} from "./entityColorPools";

/**
 * Generate color palette from base color
 * All colors come from EntityColors - this function generates variations
 */
function generateColorPalette(baseColor: string) {
  // Map of EntityColors to their palettes
  const colorPalettes: Record<string, {
    primary: string;
    secondary: string;
    light: string;
    dark: string;
    border: string;
    background: string;
    text: string;
  }> = {
    // Database Model - Deep Indigo
    [EntityColors.databaseModel]: {
      primary: EntityColors.databaseModel,
      secondary: "#3B82F6", // Lighter blue
      light: "#DBEAFE", // Very light blue
      dark: "#1E40AF", // Darker indigo
      border: EntityColors.databaseModel,
      background: "#EFF6FF",
      text: "#1E3A8A",
    },
    // Middleware - Neutral Dark Slate
    [EntityColors.middleware]: {
      primary: EntityColors.middleware,
      secondary: "#64748B", // Lighter slate
      light: "#F1F5F9", // Very light slate
      dark: "#1E293B", // Darker slate
      border: EntityColors.middleware,
      background: "#F8FAFC",
      text: "#334155",
    },
    // Service - Bright Cyan
    [EntityColors.service]: {
      primary: EntityColors.service,
      secondary: "#22D3EE", // Lighter cyan
      light: "#CFFAFE", // Very light cyan
      dark: "#0891B2", // Darker cyan
      border: EntityColors.service,
      background: "#ECFEFF",
      text: "#164E63",
    },
    // Function - Strong Purple
    [EntityColors.function]: {
      primary: EntityColors.function,
      secondary: "#A855F7", // Lighter purple
      light: "#F3E8FF", // Very light purple
      dark: "#7E22CE", // Darker purple
      border: EntityColors.function,
      background: "#FAF5FF",
      text: "#6B21A8",
    },
    // Endpoint GET - Emerald Green
    [EntityColors.endpoint.GET]: {
      primary: EntityColors.endpoint.GET,
      secondary: "#22C55E", // Lighter green
      light: "#D1FAE5", // Very light green
      dark: "#15803D", // Darker green
      border: EntityColors.endpoint.GET,
      background: "#ECFDF5",
      text: "#166534",
    },
    // Endpoint POST - Orange
    [EntityColors.endpoint.POST]: {
      primary: EntityColors.endpoint.POST,
      secondary: "#FB923C", // Lighter orange
      light: "#FFEDD5", // Very light orange
      dark: "#C2410C", // Darker orange
      border: EntityColors.endpoint.POST,
      background: "#FFF7ED",
      text: "#9A3412",
    },
    // Endpoint PUT - Blue
    [EntityColors.endpoint.PUT]: {
      primary: EntityColors.endpoint.PUT,
      secondary: "#60A5FA", // Lighter blue
      light: "#DBEAFE", // Very light blue
      dark: "#1D4ED8", // Darker blue
      border: EntityColors.endpoint.PUT,
      background: "#EFF6FF",
      text: "#1E40AF",
    },
    // Endpoint PATCH - Crimson
    [EntityColors.endpoint.PATCH]: {
      primary: EntityColors.endpoint.PATCH,
      secondary: "#F43F5E", // Lighter crimson
      light: "#FCE7F3", // Very light crimson
      dark: "#BE123C", // Darker crimson
      border: EntityColors.endpoint.PATCH,
      background: "#FDF2F8",
      text: "#9F1239",
    },
    // Endpoint DELETE - Black
    [EntityColors.endpoint.DELETE]: {
      primary: EntityColors.endpoint.DELETE,
      secondary: "#374151", // Dark gray
      light: "#F3F4F6", // Very light gray
      dark: "#000000", // Pure black
      border: EntityColors.endpoint.DELETE,
      background: "#F9FAFB",
      text: "#111827",
    },
    // Route Group - Slate Blue (container)
    [EntityColors.routeGroup]: {
      primary: EntityColors.routeGroup,
      secondary: "#64748B", // Slate 500
      light: "#F1F5F9", // Slate 100
      dark: "#334155", // Slate 700
      border: EntityColors.routeGroup,
      background: "#F8FAFC",
      text: "#334155",
    },
  };

  // Return palette if exists, otherwise generate a simple fallback
  return colorPalettes[baseColor] || {
    primary: baseColor,
    secondary: baseColor,
    light: `${baseColor}20`,
    dark: baseColor,
    border: baseColor,
    background: `${baseColor}10`,
    text: "#000000",
  };
}

// Generate palettes from EntityColors (single source of truth)
const databaseModelPalette = generateColorPalette(EntityColors.databaseModel);
const middlewarePalette = generateColorPalette(EntityColors.middleware);
const servicePalette = generateColorPalette(EntityColors.service);
const functionPalette = generateColorPalette(EntityColors.function);
const routeGroupPalette = generateColorPalette(EntityColors.routeGroup);

// Endpoint colors by method - from EntityColors
const endpointPalettes = {
  GET: generateColorPalette(EntityColors.endpoint.GET),
  POST: generateColorPalette(EntityColors.endpoint.POST),
  PUT: generateColorPalette(EntityColors.endpoint.PUT),
  PATCH: generateColorPalette(EntityColors.endpoint.PATCH),
  DELETE: generateColorPalette(EntityColors.endpoint.DELETE),
};

export const BackendEntityColors = {
  // BackendModel - Using standardized purple
  MODEL: databaseModelPalette,

  // Service - Using standardized blue
  SERVICE: servicePalette,

  // Middleware - Using standardized gray
  MIDDLEWARE: middlewarePalette,

  // Endpoint - Method-specific colors
  ENDPOINT: {
    GET: endpointPalettes.GET,
    POST: endpointPalettes.POST,
    PUT: endpointPalettes.PUT,
    PATCH: endpointPalettes.PATCH,
    DELETE: endpointPalettes.DELETE,
    // Default fallback
    default: endpointPalettes.GET,
  },

  // Function - Using standardized violet
  FUNCTION: functionPalette,

  // Route Group - Using slate blue
  ROUTE_GROUP: routeGroupPalette,

} as const;

/**
 * Get color scheme for entity type
 * Supports endpoint method-specific colors
 * Note: entityId is ignored for service, middleware, and endpoint types
 */
export function getEntityColors(
  type: "model" | "service" | "middleware" | "endpoint" | "function" | "routeGroup",
  endpointMethod?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  entityId?: string
) {
  // Get base color from pool
  let baseColor: string;

  switch (type) {
    case "model":
      baseColor = getModelColor(entityId);
      break;
    case "service":
      baseColor = getServiceColor(); // Single color for all services
      break;
    case "middleware":
      baseColor = getMiddlewareColor(); // Single color for all middlewares
      break;
    case "endpoint":
      if (endpointMethod) {
        baseColor = getEndpointColor(endpointMethod); // Fixed color per method
      } else {
        baseColor = getEndpointColor("GET");
      }
      break;
    case "function":
      baseColor = getFunctionColor(entityId);
      break;
    case "routeGroup":
      baseColor = EntityColors.routeGroup;
      break;
    default:
      baseColor = getModelColor(entityId);
  }

  // Generate palette from the selected color
  return generateColorPalette(baseColor);
}

/**
 * Get a single color for an entity (without full palette)
 * Useful for simple color assignments
 * Note: entityId is ignored for service, middleware, and endpoint types
 */
export function getEntityColor(
  type: "model" | "service" | "middleware" | "endpoint" | "function" | "routeGroup",
  endpointMethod?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  entityId?: string
): string {
  switch (type) {
    case "model":
      return getModelColor(entityId);
    case "service":
      return getServiceColor(); // Single color for all services
    case "middleware":
      return getMiddlewareColor(); // Single color for all middlewares
    case "endpoint":
      if (endpointMethod) {
        return getEndpointColor(endpointMethod); // Fixed color per method
      }
      return getEndpointColor("GET");
    case "function":
      return getFunctionColor(entityId);
    case "routeGroup":
      return EntityColors.routeGroup;
    default:
      return getModelColor(entityId);
  }
}

// Re-export visual design schema
export { VisualDesignSchema, getComponentVisualConfig, getEndpointVisualConfig, VisualDesignSchemaJSON, VisualDesignSchemaTS } from "./visualDesignSchema";
export type { ComponentVisualConfig } from "./visualDesignSchema";

