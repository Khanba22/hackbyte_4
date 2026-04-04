/**
 * Centralized Entity Colors Configuration
 * 
 * This is the SINGLE SOURCE OF TRUTH for all entity colors in the application.
 * All components, edges, handles, and UI elements should use colors from this file.
 * 
 * DO NOT define colors anywhere else. All colors must come from this file.
 */

/**
 * Entity Colors - Single source of truth for all entity colors
 */
export const EntityColors = {
  // Database Models – Rich Navy (authoritative, stable, reads well on light backgrounds)
  databaseModel: "#1E40AF",

  // Middleware – Charcoal (neutral, infrastructure, strong contrast)
  middleware: "#374151",

  // Services – Vivid Teal (active, networked, pops on light backgrounds)
  service: "#0891B2",

  // Functions – Deep Violet (logical, computational, distinct)
  function: "#7C3AED",

  // Route Groups – Slate Gray (structural, container, professional)
  routeGroup: "#475569",

  // API Endpoints (optimized for light backgrounds with semantic meaning)
  endpoint: {
    GET: "#16A34A",      // Emerald Green – safe, read operations
    POST: "#EA580C",     // Vivid Orange – create, new resources
    PUT: "#2563EB",      // Bright Blue – update, replace
    PATCH: "#FB923C",    // Rich Purple – modify, partial updates
    DELETE: "#DC2626",   // Bold Red – destructive, dangerous
  },

} as const;

/**
 * Get color for an entity type
 */
export function getEntityColor(
  type: "databaseModel" | "middleware" | "service" | "function" | "endpoint" | "routeGroup",
  endpointMethod?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
): string {
  switch (type) {
    case "databaseModel":
      return EntityColors.databaseModel;
    case "middleware":
      return EntityColors.middleware;
    case "service":
      return EntityColors.service;
    case "function":
      return EntityColors.function;
    case "endpoint":
      if (endpointMethod) {
        return EntityColors.endpoint[endpointMethod];
      }
      return EntityColors.endpoint.GET; // Default to GET
    case "routeGroup":
      return EntityColors.routeGroup;
    default:
      return EntityColors.databaseModel; // Fallback
  }
}

/**
 * Generate a simple color palette from a base color
 * Used for components that need multiple color variations
 */
export function generateColorPalette(baseColor: string) {
  // Simple palette generation - returns base color for all properties
  // Components can use opacity/transparency for variations
  return {
    primary: baseColor,
    secondary: baseColor,
    light: `${baseColor}20`, // 20% opacity
    dark: baseColor,
    border: baseColor,
    background: `${baseColor}10`, // 10% opacity
    text: "#1F2937", // Default dark text
  };
}