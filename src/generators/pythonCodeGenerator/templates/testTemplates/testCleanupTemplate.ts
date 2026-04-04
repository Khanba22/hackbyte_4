/**
 * Python Cleanup Module Template
 * Generates test data cleanup functionality
 */

export function pythonTestCleanupTemplate(): string {
    return `# =============================================================
# Cleanup Module - Test Data Cleanup
# =============================================================
# Cleans up only the test-created entities in reverse dependency order
# =============================================================

import asyncio
import time
from datetime import datetime
from typing import Any, Dict, List, Optional
import httpx

from test_config import config
from test_logger import logger
from test_data_generator import get_models_sorted_by_dependencies


def base_url() -> str:
    """Get base API URL (without api prefix)"""
    return config.backend_base_url.rstrip("/")


def model_url(route: str) -> str:
    """Get full URL for a model route (with api prefix)"""
    prefix = config.api_prefix.strip("/")
    return f"{base_url()}/{prefix}/{route}"


def build_headers(context: Dict[str, Any]) -> Dict[str, str]:
    """Build request headers"""
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    if context.get("auth_token"):
        token = context["auth_token"]
        prefix = config.auth.token_prefix
        if not token.startswith(prefix):
            token = f"{prefix} {token}"
        headers[config.auth.token_header] = token

    return headers


async def delete_entity(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    entity_id: str,
    context: Dict[str, Any]
) -> Dict[str, Any]:
    """Delete a single entity with retries"""
    url = f"{model_url(model['route'])}/{entity_id}"
    max_retries = config.cleanup.max_retries
    
    last_error = None
    
    for attempt in range(1, max_retries + 1):
        try:
            response = await client.delete(
                url,
                headers=build_headers(context),
                timeout=config.request_timeout,
            )

            # 200, 204, or 404 all mean the entity is gone
            if response.status_code in (200, 204, 404):
                return {
                    "model_name": model["name"],
                    "entity_id": entity_id,
                    "success": True,
                    "retries": attempt - 1,
                }

            last_error = f"HTTP {response.status_code}"
            
            # Don't retry for 4xx errors (except 404 which we consider success)
            if 400 <= response.status_code < 500 and response.status_code != 404:
                break

            # Wait before retry
            if attempt < max_retries:
                await asyncio.sleep(config.cleanup.cleanup_delay_ms * attempt / 1000)
        except Exception as e:
            last_error = str(e)
            
            if attempt < max_retries:
                await asyncio.sleep(config.cleanup.cleanup_delay_ms * attempt / 1000)

    return {
        "model_name": model["name"],
        "entity_id": entity_id,
        "success": False,
        "error": last_error,
        "retries": max_retries,
    }


async def cleanup_test_user(
    client: httpx.AsyncClient,
    context: Dict[str, Any]
) -> Optional[Dict[str, Any]]:
    """Clean up test user if auth was used"""
    if not config.auth.enabled or not context.get("test_user_id"):
        return None

    logger.info("Cleaning up test user account")

    # Try common user deletion endpoints
    delete_endpoints = [
        f"/users/{context['test_user_id']}",
        f"/auth/user/{context['test_user_id']}",
        f"/auth/users/{context['test_user_id']}",
        f"/user/{context['test_user_id']}",
    ]

    for endpoint in delete_endpoints:
        try:
            response = await client.delete(
                f"{base_url()}{endpoint}",
                headers=build_headers(context),
                timeout=config.request_timeout,
            )

            if response.status_code in (200, 204, 404):
                logger.success("Test user cleaned up successfully")
                return {
                    "model_name": "__auth__",
                    "entity_id": context["test_user_id"],
                    "success": True,
                    "retries": 0,
                }
        except Exception:
            pass

    # Also try to delete by email if user ID didn't work
    if context.get("test_user_email"):
        try:
            response = await client.post(
                f"{base_url()}/auth/delete-account",
                json={"email": context["test_user_email"]},
                headers=build_headers(context),
                timeout=config.request_timeout,
            )

            if response.status_code in (200, 204):
                logger.success("Test user cleaned up via email")
                return {
                    "model_name": "__auth__",
                    "entity_id": context["test_user_email"],
                    "success": True,
                    "retries": 0,
                }
        except Exception:
            pass

    logger.warn("Could not cleanup test user - may need manual deletion")
    return {
        "model_name": "__auth__",
        "entity_id": context["test_user_id"],
        "success": False,
        "error": "No deletion endpoint found",
        "retries": 0,
    }


async def perform_cleanup(
    client: httpx.AsyncClient,
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Perform cleanup of all test-created entities"""
    if not config.cleanup.enabled:
        logger.info("Cleanup is disabled, skipping")
        return []

    logger.log_section("CLEANUP PHASE")

    results = []
    cleanup_results = []

    # Get models in reverse dependency order for cleanup
    sorted_models = get_models_sorted_by_dependencies()
    reversed_models = list(reversed(sorted_models))

    logger.info(f"Cleaning up entities for {len(reversed_models)} models in reverse dependency order")

    # Cleanup entities in reverse order (dependent entities first)
    for model in reversed_models:
        key = model["name"].lower()
        created_ids = context.get("created_entity_ids", {}).get(key, [])

        if not created_ids:
            logger.debug(f"No test entities to cleanup for {model['name']}")
            continue

        logger.info(f"Cleaning up {len(created_ids)} {model['name']} entities")

        # Process in reverse order (last created first)
        ids_to_delete = list(reversed(created_ids))

        for entity_id in ids_to_delete:
            result = await delete_entity(client, model, entity_id, context)
            cleanup_results.append(result)

            test_result = {
                "test_id": f"CLEANUP_{model['name']}_{entity_id}_{int(time.time() * 1000)}",
                "model_name": model["name"],
                "phase": "CLEANUP",
                "category": "CLEANUP",
                "http_method": "DELETE",
                "url": f"{model_url(model['route'])}/{entity_id}",
                "status": 200 if result["success"] else 500,
                "success": result["success"],
                "message": f"Deleted {model['name']} entity {entity_id}" if result["success"] else f"Failed to delete {model['name']} entity {entity_id}: {result.get('error')}",
                "timestamp": datetime.now().isoformat(),
            }

            results.append(test_result)

            if result["success"]:
                logger.success(f"Deleted {model['name']} #{entity_id}")
            else:
                logger.error(f"Failed to delete {model['name']} #{entity_id}", result.get("error"))

            # Small delay between deletes
            if config.cleanup.cleanup_delay_ms > 0:
                await asyncio.sleep(config.cleanup.cleanup_delay_ms / 1000)

        # Clear from tracking
        if key in context.get("created_entity_ids", {}):
            del context["created_entity_ids"][key]
        if key in context.get("entity_pool", {}):
            del context["entity_pool"][key]
        if key in context.get("foreign_key_pool", {}):
            del context["foreign_key_pool"][key]

    # Cleanup test user last
    user_cleanup_result = await cleanup_test_user(client, context)
    if user_cleanup_result:
        results.append({
            "test_id": f"CLEANUP_auth_{int(time.time() * 1000)}",
            "model_name": "__auth__",
            "phase": "CLEANUP",
            "category": "CLEANUP",
            "http_method": "DELETE",
            "url": f"{base_url()}/auth/user",
            "status": 200 if user_cleanup_result["success"] else 500,
            "success": user_cleanup_result["success"],
            "message": "Test user account cleaned up" if user_cleanup_result["success"] else f"Failed to cleanup test user: {user_cleanup_result.get('error')}",
            "timestamp": datetime.now().isoformat(),
        })

    # Summary
    success_count = sum(1 for r in cleanup_results if r["success"])
    fail_count = sum(1 for r in cleanup_results if not r["success"])

    logger.info(f"Cleanup complete: {success_count} succeeded, {fail_count} failed")

    if fail_count > 0:
        logger.warn("Some entities could not be cleaned up:")
        for result in cleanup_results:
            if not result["success"]:
                logger.warn(f"  - {result['model_name']} #{result['entity_id']}: {result.get('error')}")

    return results


def get_cleanup_summary(context: Dict[str, Any]) -> Dict[str, Any]:
    """Get cleanup status summary"""
    by_model = {}
    total = 0

    for model, ids in context.get("created_entity_ids", {}).items():
        by_model[model] = len(ids)
        total += len(ids)

    return {
        "total_entities_created": total,
        "entities_pending_cleanup": total,
        "by_model": by_model,
    }
`;
}

