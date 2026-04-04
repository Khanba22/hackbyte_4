export const rbacAccessMiddlewareTemplate = `from fastapi import Request, HTTPException, status
from fastapi.responses import JSONResponse
import json
import os
from pathlib import Path
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)

def load_rbac_config() -> Optional[Dict]:
    """Load RBAC configuration from JSON file"""
    try:
        config_path = Path(__file__).parent.parent.parent / "data" / "rbac.json"
        with open(config_path, "r") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to load RBAC configuration: {e}")
        return None

def matches_endpoint(request_path: str, config_path: str) -> bool:
    """Check if a path matches an endpoint pattern"""
    # Exact match
    if request_path == config_path:
        return True
    
    # Prefix match
    if request_path.startswith(config_path + "/") or request_path.startswith(config_path + "?"):
        return True
    
    # Pattern match with parameters
    import re
    config_pattern = config_path.replace(":[^/]+", "[^/]+")
    regex = re.compile(f"^{config_pattern}(?:/|$|?)")
    return bool(regex.match(request_path))

async def rbac_access_middleware(request: Request, call_next):
    """RBAC Access Control Middleware"""
    try:
        config = load_rbac_config()
        
        # If no config, allow access (fail open for development)
        if not config:
            logger.warning("RBAC config not found, allowing access")
            return await call_next(request)

        # Get user role from request (set by auth middleware)
        user_role = getattr(request.state, "user_role", None)
        
        if not user_role:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "success": False,
                    "error": "Access denied",
                    "message": "User role not found. Authentication required."
                }
            )

        request_path = request.url.path
        request_method = request.method.upper()

        # Check endpoint restrictions
        endpoint_restrictions = config.get("endpoints", {})
        has_access = False

        # Check each configured endpoint path
        for config_path, methods in endpoint_restrictions.items():
            if matches_endpoint(request_path, config_path):
                allowed_roles = methods.get(request_method)
                
                # If method has restrictions
                if allowed_roles and isinstance(allowed_roles, list):
                    # Check if user role is in allowed roles
                    if user_role in allowed_roles or "*" in allowed_roles:
                        has_access = True
                        break
                else:
                    # No restrictions for this method, allow access
                    has_access = True
                    break

        # If endpoint not in config, allow access (no restrictions)
        if not has_access and endpoint_restrictions:
            # Check if any path matches
            any_match = any(
                matches_endpoint(request_path, config_path)
                for config_path in endpoint_restrictions.keys()
            )
            
            if not any_match:
                # Endpoint not in config, allow access
                has_access = True

        if not has_access:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={
                    "success": False,
                    "error": "Access denied",
                    "message": f"Your role '{user_role}' does not have permission to access this endpoint"
                }
            )

        return await call_next(request)
    except Exception as e:
        logger.error(f"RBAC access middleware error: {e}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": "Authorization check failed",
                "message": str(e)
            }
        )
`;

