/**
 * Standardized Visual Design Schema for Backend Components
 * 
 * This schema defines icons and tokens for all backend system components.
 * Colors are defined in entityColors.ts - this file only references them.
 * Used for consistent styling across the application and code generation.
 */

import {
  Database,
  Layers,
  ArrowDownCircle,
  PlusCircle,
  Pencil,
  Edit3,
  Trash2,
  Cog,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { EntityColors } from "./entityColors";

/**
 * Visual design configuration for a component
 */
export interface ComponentVisualConfig {
  /** HEX color code */
  color: string;
  /** Lucide React icon component */
  icon: LucideIcon;
  /** Reusable token name for referencing */
  token: string;
  /** Display name */
  name: string;
}

/**
 * HTTP Method types for endpoints
 */
export enum HttpMethodType {
  GET = "GET",
  POST = "POST",
  PUT = "PUT",
  PATCH = "PATCH",
  DELETE = "DELETE",
}

/**
 * Standardized Visual Design Schema
 * 
 * Maps each backend component to its visual configuration
 */
export const VisualDesignSchema = {
  // Database Models - color from EntityColors
  databaseModel: {
    color: EntityColors.databaseModel,
    icon: Database,
    token: "color.databaseModel",
    name: "Database Model",
  } as ComponentVisualConfig,

  // Middleware - color from EntityColors
  middleware: {
    color: EntityColors.middleware,
    icon: Layers,
    token: "color.middleware",
    name: "Middleware",
  } as ComponentVisualConfig,

  // API Endpoints - GET - color from EntityColors
  apiGet: {
    color: EntityColors.endpoint.GET,
    icon: ArrowDownCircle,
    token: "color.api.get",
    name: "GET Endpoint",
  } as ComponentVisualConfig,

  // API Endpoints - POST - color from EntityColors
  apiPost: {
    color: EntityColors.endpoint.POST,
    icon: PlusCircle,
    token: "color.api.post",
    name: "POST Endpoint",
  } as ComponentVisualConfig,

  // API Endpoints - PUT - color from EntityColors
  apiPut: {
    color: EntityColors.endpoint.PUT,
    icon: Pencil,
    token: "color.api.put",
    name: "PUT Endpoint",
  } as ComponentVisualConfig,

  // API Endpoints - PATCH - color from EntityColors
  apiPatch: {
    color: EntityColors.endpoint.PATCH,
    icon: Edit3,
    token: "color.api.patch",
    name: "PATCH Endpoint",
  } as ComponentVisualConfig,

  // API Endpoints - DELETE - color from EntityColors
  apiDelete: {
    color: EntityColors.endpoint.DELETE,
    icon: Trash2,
    token: "color.api.delete",
    name: "DELETE Endpoint",
  } as ComponentVisualConfig,

  // Services - color from EntityColors
  service: {
    color: EntityColors.service,
    icon: Cog,
    token: "color.service",
    name: "Service",
  } as ComponentVisualConfig,

  // Functions - color from EntityColors
  function: {
    color: EntityColors.function,
    icon: Terminal,
    token: "color.function",
    name: "Function",
  } as ComponentVisualConfig,
} as const;

/**
 * Get visual config for HTTP method
 */
export function getEndpointVisualConfig(method: string): ComponentVisualConfig {
  const upperMethod = method.toUpperCase();
  switch (upperMethod) {
    case HttpMethodType.GET:
      return VisualDesignSchema.apiGet;
    case HttpMethodType.POST:
      return VisualDesignSchema.apiPost;
    case HttpMethodType.PUT:
      return VisualDesignSchema.apiPut;
    case HttpMethodType.PATCH:
      return VisualDesignSchema.apiPatch;
    case HttpMethodType.DELETE:
      return VisualDesignSchema.apiDelete;
    default:
      // Default to GET if unknown method
      return VisualDesignSchema.apiGet;
  }
}

/**
 * Get visual config for component type
 */
export function getComponentVisualConfig(
  type: "databaseModel" | "middleware" | "service" | "function" | "endpoint",
  endpointMethod?: string
): ComponentVisualConfig {
  if (type === "endpoint" && endpointMethod) {
    return getEndpointVisualConfig(endpointMethod);
  }

  switch (type) {
    case "databaseModel":
      return VisualDesignSchema.databaseModel;
    case "middleware":
      return VisualDesignSchema.middleware;
    case "service":
      return VisualDesignSchema.service;
    case "function":
      return VisualDesignSchema.function;
    default:
      return VisualDesignSchema.databaseModel;
  }
}

/**
 * Export schema as JSON configuration for code generators
 * This format can be consumed by code generation tools
 */
export const VisualDesignSchemaJSON = {
  databaseModel: {
    color: VisualDesignSchema.databaseModel.color,
    icon: "database-outline",
    token: VisualDesignSchema.databaseModel.token,
    name: VisualDesignSchema.databaseModel.name,
  },
  middleware: {
    color: VisualDesignSchema.middleware.color,
    icon: "layers-outline",
    token: VisualDesignSchema.middleware.token,
    name: VisualDesignSchema.middleware.name,
  },
  api: {
    get: {
      color: VisualDesignSchema.apiGet.color,
      icon: "arrow-down-circle-outline",
      token: VisualDesignSchema.apiGet.token,
      name: VisualDesignSchema.apiGet.name,
    },
    post: {
      color: VisualDesignSchema.apiPost.color,
      icon: "plus-circle-outline",
      token: VisualDesignSchema.apiPost.token,
      name: VisualDesignSchema.apiPost.name,
    },
    put: {
      color: VisualDesignSchema.apiPut.color,
      icon: "pencil-outline",
      token: VisualDesignSchema.apiPut.token,
      name: VisualDesignSchema.apiPut.name,
    },
    patch: {
      color: VisualDesignSchema.apiPatch.color,
      icon: "edit-3-outline",
      token: VisualDesignSchema.apiPatch.token,
      name: VisualDesignSchema.apiPatch.name,
    },
    delete: {
      color: VisualDesignSchema.apiDelete.color,
      icon: "trash-2-outline",
      token: VisualDesignSchema.apiDelete.token,
      name: VisualDesignSchema.apiDelete.name,
    },
  },
  service: {
    color: VisualDesignSchema.service.color,
    icon: "cog-outline",
    token: VisualDesignSchema.service.token,
    name: VisualDesignSchema.service.name,
  },
  function: {
    color: VisualDesignSchema.function.color,
    icon: "terminal-outline",
    token: VisualDesignSchema.function.token,
    name: VisualDesignSchema.function.name,
  },
} as const;

/**
 * Export as TypeScript configuration object
 * This can be imported and used in TypeScript/JavaScript code
 */
export const VisualDesignSchemaTS = `/**
 * Visual Design Schema Configuration
 * Auto-generated from standardized schema
 */

export const VisualDesignSchema = ${JSON.stringify(VisualDesignSchemaJSON, null, 2)} as const;

export type ComponentType = keyof typeof VisualDesignSchema;
export type EndpointMethodType = keyof typeof VisualDesignSchema.api;

/**
 * Get color for component type
 */
export function getComponentColor(
  component: ComponentType,
  method?: EndpointMethodType
): string {
  if (component === 'api' && method) {
    return VisualDesignSchema.api[method].color;
  }
  return VisualDesignSchema[component].color;
}

/**
 * Get icon name for component type
 */
export function getComponentIcon(
  component: ComponentType,
  method?: EndpointMethodType
): string {
  if (component === 'api' && method) {
    return VisualDesignSchema.api[method].icon;
  }
  return VisualDesignSchema[component].icon;
}

/**
 * Get token for component type
 */
export function getComponentToken(
  component: ComponentType,
  method?: EndpointMethodType
): string {
  if (component === 'api' && method) {
    return VisualDesignSchema.api[method].token;
  }
  return VisualDesignSchema[component].token;
}
`;

