export const rbacAccessMiddlewareTemplate = `import { Request, Response, NextFunction } from "express";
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
 * Check if a path matches an endpoint pattern
 * Supports exact matches and prefix matching
 */
function matchesEndpoint(requestPath: string, configPath: string): boolean {
  // Exact match
  if (requestPath === configPath) {
    return true;
  }
  
  // Prefix match (e.g., /api/users matches /api/users/:id)
  if (requestPath.startsWith(configPath + "/") || requestPath.startsWith(configPath + "?")) {
    return true;
  }
  
  // Pattern match with parameters (e.g., /api/users/:id matches /api/users/123)
  const configPattern = configPath.replace(/:[^/]+/g, "[^/]+");
  const regex = new RegExp(\`^\${configPattern}(?:/|$|?)\`);
  return regex.test(requestPath);
}

/**
 * RBAC Access Control Middleware
 * Checks if the user's role has permission to access the endpoint
 */
export const rbacAccessMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const config = loadRBACConfig();
    
    // If no config, allow access (fail open for development)
    if (!config) {
      logger.warn("RBAC config not found, allowing access");
      next();
      return;
    }

    // Get user role from request (set by auth middleware)
    const authenticatedReq = req as AuthenticatedRequest;
    const userRole = authenticatedReq.user?.role;

    // If no user role, deny access (should not happen if auth middleware ran)
    if (!userRole) {
      res.status(403).json({
        success: false,
        error: "Access denied",
        message: "User role not found. Authentication required."
      });
      return;
    }

    const requestPath = req.path;
    const requestMethod = req.method.toUpperCase();

    // Check endpoint restrictions
    const endpointRestrictions = config.endpoints;
    let hasAccess = false;

    // Check each configured endpoint path
    for (const [configPath, methods] of Object.entries(endpointRestrictions)) {
      if (matchesEndpoint(requestPath, configPath)) {
        const allowedRoles = methods[requestMethod];
        
        // If method has restrictions
        if (allowedRoles && Array.isArray(allowedRoles)) {
          // Check if user role is in allowed roles
          if (allowedRoles.includes(userRole) || allowedRoles.includes("*")) {
            hasAccess = true;
            break;
          }
        } else {
          // No restrictions for this method, allow access
          hasAccess = true;
          break;
        }
      }
    }

    // If endpoint not in config, allow access (no restrictions)
    if (!hasAccess && Object.keys(endpointRestrictions).length > 0) {
      // Check if any path matches
      const anyMatch = Object.keys(endpointRestrictions).some(configPath => 
        matchesEndpoint(requestPath, configPath)
      );
      
      if (!anyMatch) {
        // Endpoint not in config, allow access
        hasAccess = true;
      }
    }

    if (!hasAccess) {
      res.status(403).json({
        success: false,
        error: "Access denied",
        message: \`Your role '\${userRole}' does not have permission to access this endpoint\`
      });
      return;
    }

    next();
  } catch (error) {
    logger.error("RBAC access middleware error:", error);
    res.status(500).json({
      success: false,
      error: "Authorization check failed",
      message: error instanceof Error ? error.message : "Unknown error occurred"
    });
  }
};
`;

