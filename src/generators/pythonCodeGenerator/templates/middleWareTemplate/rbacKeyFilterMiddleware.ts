export const rbacKeyFilterMiddlewareTemplate = `from fastapi import Request
from typing import Dict, List, Optional, Any
import json
from pathlib import Path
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

async def rbac_key_filter_middleware(request: Request, call_next):
    """RBAC Key Filtering Middleware"""
    try:
        config = load_rbac_config()
        
        # If no config, continue without restrictions
        if not config:
            logger.warning("RBAC config not found, no key filtering applied")
            return await call_next(request)

        # Get user role from request (set by auth middleware)
        user_role = getattr(request.state, "user_role", None)

        # If no user role, continue without restrictions
        if not user_role:
            logger.warning("User role not found, no key filtering applied")
            return await call_next(request)

        restricted_keys = {}

        # Get model key restrictions from config
        model_keys = config.get("modelKeys", {})

        # For each model, get allowed keys for user role
        for model_name, role_keys in model_keys.items():
            allowed_keys = role_keys.get(user_role)
            
            if allowed_keys:
                # If "*" is in allowed keys, no restrictions (all keys allowed)
                if "*" in allowed_keys:
                    # No restrictions for this model
                    continue
                
                # Store the allowed keys
                restricted_keys[model_name] = allowed_keys

        # Add restricted keys to request state
        request.state.restricted_keys = restricted_keys

        return await call_next(request)
    except Exception as e:
        logger.error(f"RBAC key filter middleware error: {e}")
        # Don't block request on error, continue without filtering
        return await call_next(request)

def filter_keys_by_role(
    data: Any,
    model_name: str,
    restricted_keys: Optional[Dict[str, List[str]]]
) -> Any:
    """Helper function to filter keys from an object based on allowed keys"""
    if not restricted_keys or model_name not in restricted_keys:
        return data

    allowed_keys = restricted_keys[model_name]
    
    # If "*" is in allowed keys, return all data
    if "*" in allowed_keys:
        return data

    if data is None:
        return data

    # Handle lists
    if isinstance(data, list):
        return [filter_keys_by_role(item, model_name, restricted_keys) for item in data]

    # Handle dictionaries
    if isinstance(data, dict):
        filtered = {}
        
        for key in allowed_keys:
            if key in data:
                value = data[key]
                
                # If value is a dict, recursively filter
                if isinstance(value, dict):
                    filtered[key] = filter_keys_by_role(value, model_name, restricted_keys)
                elif isinstance(value, list):
                    filtered[key] = [
                        filter_keys_by_role(item, model_name, restricted_keys)
                        for item in value
                    ]
                else:
                    filtered[key] = value
        
        return filtered

    return data
`;

