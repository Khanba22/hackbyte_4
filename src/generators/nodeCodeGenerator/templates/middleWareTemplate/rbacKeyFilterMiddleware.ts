export const rbacKeyFilterMiddlewareTemplate = `import { Request, Response, NextFunction } from "express";
import * as fs from "fs";
import * as path from "path";
import logger from "../utils/logger";
import { AuthenticatedRequest } from "./authMiddleware";

/**
 * RBAC Configuration Interface
 */
interface RBACConfig {
  endpoints: {
    [path: string]: {
      [method: string]: string[];
    };
  };
  modelKeys: {
    [modelName: string]: {
      [role: string]: string[];
    };
  };
}

/**
 * Extended Request interface with restricted keys
 */
export interface RBACRequest extends AuthenticatedRequest {
  restrictedKeys?: {
    [modelName: string]: string[];
  };
}

/**
 * Load RBAC configuration from JSON file
 */
function loadRBACConfig(): RBACConfig | null {
  try {
    const configPath = path.join(process.cwd(), "src", "data", "rbac.json");
    const configData = fs.readFileSync(configPath, "utf-8");
    return JSON.parse(configData) as RBACConfig;
  } catch (error) {
    logger.error("Failed to load RBAC configuration:", error);
    return null;
  }
}

/**
 * RBAC Key Filtering Middleware
 * Adds restricted keys to request object based on user role
 * Controllers will use this to filter response data
 */
export const rbacKeyFilterMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const config = loadRBACConfig();
    
    // If no config, continue without restrictions
    if (!config) {
      logger.warn("RBAC config not found, no key filtering applied");
      next();
      return;
    }

    // Get user role from request (set by auth middleware)
    const authenticatedReq = req as AuthenticatedRequest;
    const userRole = authenticatedReq.user?.role;

    // If no user role, continue without restrictions
    if (!userRole) {
      logger.warn("User role not found, no key filtering applied");
      next();
      return;
    }

    const rbacReq = req as RBACRequest;
    rbacReq.restrictedKeys = {};

    // Get model key restrictions from config
    const modelKeys = config.modelKeys || {};

    // For each model, get allowed keys for user role
    for (const [modelName, roleKeys] of Object.entries(modelKeys)) {
      const allowedKeys = roleKeys[userRole];
      
      if (allowedKeys) {
        // If "*" is in allowed keys, no restrictions (all keys allowed)
        if (allowedKeys.includes("*")) {
          // No restrictions for this model
          continue;
        }
        
        // Get all possible keys for this model (we'll need to filter these out)
        // For now, we'll store the allowed keys and controllers will filter
        // Store as restricted (keys NOT in allowed list will be filtered)
        rbacReq.restrictedKeys[modelName] = allowedKeys;
      }
    }

    next();
  } catch (error) {
    logger.error("RBAC key filter middleware error:", error);
    // Don't block request on error, continue without filtering
    next();
  }
};

/**
 * Helper function to filter keys from an object based on allowed keys
 * Recursively filters nested objects and arrays
 */
export function filterKeysByRole(
  data: any,
  modelName: string,
  restrictedKeys: { [modelName: string]: string[] } | undefined
): any {
  if (!restrictedKeys || !restrictedKeys[modelName]) {
    return data;
  }

  const allowedKeys = restrictedKeys[modelName];
  
  // If "*" is in allowed keys, return all data
  if (allowedKeys.includes("*")) {
    return data;
  }

  if (data === null || data === undefined) {
    return data;
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map((item: any) => filterKeysByRole(item, modelName, restrictedKeys));
  }

  // Handle objects
  if (typeof data === "object") {
    const filtered: any = {};
    
    for (const key of allowedKeys) {
      if (key in data) {
        const value = data[key];
        
        // If value is an object, recursively filter
        if (value && typeof value === "object" && !Array.isArray(value)) {
          // Check if this is a relation (would need model name)
          // For now, apply same filtering
          filtered[key] = filterKeysByRole(value, modelName, restrictedKeys);
        } else if (Array.isArray(value)) {
          filtered[key] = value.map((item: any) => 
            filterKeysByRole(item, modelName, restrictedKeys)
          );
        } else {
          filtered[key] = value;
        }
      }
    }
    
    return filtered;
  }

  return data;
}
`;

