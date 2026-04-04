import { RBACRole } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

/**
 * Generate auth middleware template with dynamic role enum support.
 * When RBAC roles are provided, the template imports `RoleEnum` from the interfaces folder 
 * and validates user roles against it, rejecting non-existent roles.
 */
export function authMiddlewareTemplate(rbacRoles?: RBACRole[]): string {
  const hasRoles = rbacRoles && rbacRoles.length > 0;

  // Generate RoleEnum import line
  const roleEnumImport = hasRoles
    ? `import { RoleEnum } from "../interfaces/RoleEnum";`
    : '';

  // Generate the VALID_ROLES set from enum
  const validRolesDeclaration = hasRoles
    ? `\n/**\n * Valid roles derived from RoleEnum\n */\nconst VALID_ROLES: Set<string> = new Set(Object.values(RoleEnum));\n`
    : '';

  // Generate role validation block inside the middleware
  const roleValidationBlock = hasRoles
    ? `
    // Validate that the user's embedded role is a recognized role
    const tokenRole = decoded.role;
    if (tokenRole && !VALID_ROLES.has(tokenRole)) {
      logger.warn(\`User \${decoded.id} has unrecognized role: \${tokenRole}\`);
      res.status(403).json({
        success: false,
        error: "Invalid role",
        message: "Your account has an unrecognized role. Please contact an administrator."
      });
      return;
    }`
    : '';

  return `import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import logger from "../utils/logger";
import db from "../lib/db";
${roleEnumImport}

/**
 * JWT payload interface
 */
interface JWTPayload {
  id: string;
  email: string;
  role?: string;
  role_fk?: number;
  [key: string]: any;
}

/**
 * Extended Request interface with user property
 */
export interface AuthenticatedRequest extends Request {
  user?: JWTPayload & {
    role?: ${hasRoles ? 'RoleEnum' : 'string'};
    role_fk?: number;
  };
}
${validRolesDeclaration}
/**
 * Authentication middleware
 * Validates JWT token from Authorization header and fetches user role
 */
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.header("Authorization");
    
    if (!authHeader) {
      res.status(401).json({ 
        success: false,
        error: "Access denied",
        message: "No authorization header provided" 
      });
      return;
    }

    const token = authHeader.split(" ")[1];
    
    if (!token) {
      res.status(401).json({ 
        success: false,
        error: "Access denied",
        message: "No token provided" 
      });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    
    if (!jwtSecret) {
      logger.error("JWT_SECRET is not defined in environment variables");
      res.status(500).json({ 
        success: false,
        error: "Server configuration error",
        message: "Authentication system is not properly configured" 
      });
      return;
    }

    const decoded = jwt.verify(token, jwtSecret) as JWTPayload;
${roleValidationBlock}

    // Attach user data with role to request directly from the token
    (req as AuthenticatedRequest).user = {
      ...decoded,
      role: decoded.role as ${hasRoles ? 'RoleEnum | undefined' : 'string | undefined'},
      role_fk: decoded.role_fk ?? undefined
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ 
        success: false,
        error: "Token expired",
        message: "Your session has expired. Please login again" 
      });
      return;
    }
    
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ 
        success: false,
        error: "Invalid token",
        message: "The provided token is invalid" 
      });
      return;
    }
    
    res.status(500).json({ 
      success: false,
      error: "Authentication failed",
      message: error instanceof Error ? error.message : "Unknown error occurred" 
    });
  }
};

/**
 * Optional authentication middleware
 * Does not reject requests without tokens, but attaches user if valid token exists
 */
export const optionalAuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.header("Authorization");
    
    if (!authHeader) {
      next();
      return;
    }

    const token = authHeader.split(" ")[1];
    
    if (!token) {
      next();
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    
    if (!jwtSecret) {
      next();
      return;
    }

    const decoded = jwt.verify(token, jwtSecret) as JWTPayload;
    (req as AuthenticatedRequest).user = {
      ...decoded,
      role: decoded.role as ${hasRoles ? 'RoleEnum | undefined' : 'string | undefined'},
      role_fk: decoded.role_fk ?? undefined
    };
  } catch (error) {
    // Silently fail for optional auth
    logger.warn("Optional auth failed:", error instanceof Error ? error.message : "Unknown error");
  }
  
  next();
};
`;
}
