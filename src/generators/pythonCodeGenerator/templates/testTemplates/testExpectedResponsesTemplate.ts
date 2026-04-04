/**
 * Python Expected Responses Module Template
 * Generates happy path tests for all CRUD operations
 */

export function pythonTestExpectedResponsesTemplate(): string {
    return `# =============================================================
# Expected Responses Module - Happy Path Testing
# =============================================================
# Tests all CRUD operations with valid data and expected responses
# =============================================================

import time
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
import httpx
from faker import Faker

from test_config import config
from test_logger import logger
from test_data_generator import (
    generate_valid_payload,
    get_models_sorted_by_dependencies,
    MODELS,
)

fake = Faker()


def base_url() -> str:
    """Get base API URL (without api prefix)"""
    return config.backend_base_url.rstrip("/")


def model_url(route: str) -> str:
    """Get full URL for a model route (with api prefix)"""
    prefix = config.api_prefix.strip("/")
    return f"{base_url()}/{prefix}/{route}"


def build_headers(context: Dict[str, Any], include_auth: bool = True) -> Dict[str, str]:
    """Build request headers"""
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    if include_auth and context.get("auth_token"):
        token = context["auth_token"]
        prefix = config.auth.token_prefix
        if not token.startswith(prefix):
            token = f"{prefix} {token}"
        headers[config.auth.token_header] = token

    return headers


def extract_id(data: Any) -> Optional[str]:
    """Extract ID from response"""
    if not data or not isinstance(data, dict):
        return None

    # Check common ID field names
    id_fields = ["id", "_id", "Id", "ID"]
    for field in id_fields:
        if data.get(field) is not None:
            return str(data[field])

    # Check nested data
    if data.get("data") and isinstance(data["data"], dict):
        return extract_id(data["data"])

    return None


def create_test_result(
    model_name: str,
    phase: str,
    category: str,
    http_method: str,
    url: str,
    status: int,
    success: bool,
    message: str,
    **kwargs
) -> Dict[str, Any]:
    """Create a test result dictionary"""
    result = {
        "test_id": f"{phase}_{model_name}_{int(time.time() * 1000)}",
        "model_name": model_name,
        "phase": phase,
        "category": category,
        "http_method": http_method,
        "url": url,
        "status": status,
        "success": success,
        "message": message,
        "timestamp": datetime.now().isoformat(),
    }
    result.update(kwargs)
    return result


def register_entity(
    context: Dict[str, Any],
    model_name: str,
    entity_id: str,
    record: Dict[str, Any]
) -> None:
    """Register created entity in context"""
    key = model_name.lower()

    # Add to entity pool
    if key not in context["entity_pool"]:
        context["entity_pool"][key] = []
    context["entity_pool"][key].append({
        "id": entity_id,
        "model_name": model_name,
        "record": record,
        "created_at": datetime.now().isoformat(),
        "is_test_created": True,
    })

    # Add to foreign key pool
    if key not in context["foreign_key_pool"]:
        context["foreign_key_pool"][key] = []
    if entity_id not in context["foreign_key_pool"][key]:
        context["foreign_key_pool"][key].append(entity_id)

    # Track for cleanup
    if key not in context["created_entity_ids"]:
        context["created_entity_ids"][key] = []
    if entity_id not in context["created_entity_ids"][key]:
        context["created_entity_ids"][key].append(entity_id)


async def test_authentication(
    client: httpx.AsyncClient,
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test authentication (register and login)"""
    results = []

    if not config.auth.enabled:
        logger.info("Authentication is disabled, skipping auth tests")
        return results

    logger.log_section("AUTHENTICATION TESTS")

    # Use faker to generate unique test credentials
    unique_suffix = f"{int(time.time() * 1000)}_{fake.pystr(min_chars=6, max_chars=6)}"
    test_email = fake.email().replace("@", f"+test{unique_suffix}@")
    test_password = f"TestP@ss{fake.pystr(min_chars=8, max_chars=8)}1!"
    test_username = f"testuser_{unique_suffix}"

    # Test Registration
    register_payload = {
        "email": test_email,
        "password": test_password,
        "username": test_username,
    }

    start_time = time.time()
    try:
        response = await client.post(
            f"{base_url()}{config.auth.register_endpoint}",
            json=register_payload,
            headers={"Content-Type": "application/json"},
        )
        register_body = response.json() if response.status_code < 500 else None
    except Exception as e:
        register_body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0, "is_success": False})()

    register_success = response.status_code in (200, 201)

    # Try to extract token from registration response
    if register_success and register_body:
        token = (
            register_body.get("token") or
            register_body.get("accessToken") or
            register_body.get("data", {}).get("token") or
            register_body.get("data", {}).get("accessToken")
        )
        if token:
            context["auth_token"] = token

        user_id = extract_id(register_body)
        if user_id:
            context["test_user_id"] = user_id
        context["test_user_email"] = test_email

    results.append(create_test_result(
        model_name="__auth__",
        phase="AUTH_REGISTER",
        category="AUTH",
        http_method="POST",
        url=f"{base_url()}{config.auth.register_endpoint}",
        status=response.status_code,
        success=register_success,
        expected_status=201,
        message="Registration successful" if register_success else "Registration failed",
        request_body=register_payload,
        response_body=register_body,
        response_time=int((time.time() - start_time) * 1000),
    ))

    logger.log_test_result(results[-1])

    # Test Login if registration succeeded but no token was returned
    if register_success and not context.get("auth_token"):
        login_start = time.time()
        try:
            response = await client.post(
                f"{base_url()}{config.auth.login_endpoint}",
                json={"email": test_email, "password": test_password},
                headers={"Content-Type": "application/json"},
            )
            login_body = response.json() if response.status_code < 500 else None
        except Exception as e:
            login_body = {"error": str(e)}
            response = type("Response", (), {"status_code": 0})()

        login_success = response.status_code in (200, 201)

        if login_success and login_body:
            token = (
                login_body.get("token") or
                login_body.get("accessToken") or
                login_body.get("data", {}).get("token") or
                login_body.get("data", {}).get("accessToken")
            )
            if token:
                context["auth_token"] = token

        results.append(create_test_result(
            model_name="__auth__",
            phase="AUTH_LOGIN",
            category="AUTH",
            http_method="POST",
            url=f"{base_url()}{config.auth.login_endpoint}",
            status=response.status_code,
            success=login_success and context.get("auth_token") is not None,
            expected_status=200,
            message="Login successful" if login_success and context.get("auth_token") else "Login failed",
            request_body={"email": test_email, "password": test_password},
            response_body=login_body,
            response_time=int((time.time() - login_start) * 1000),
        ))

        logger.log_test_result(results[-1])

    return results


async def test_create(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any],
    iteration: int
) -> Dict[str, Any]:
    """Test CREATE operation for a model"""
    payload = generate_valid_payload(model, context, iteration, False)
    url = model_url(model['route'])

    start_time = time.time()
    try:
        response = await client.post(
            url,
            json=payload,
            headers=build_headers(context),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0, "is_success": False})()

    success = response.status_code in (200, 201)

    if success and body:
        entity_id = extract_id(body)
        if entity_id:
            record = body.get("data", body) if isinstance(body, dict) else body
            register_entity(context, model["name"], entity_id, record)

    result = create_test_result(
        model_name=model["name"],
        phase="HAPPY_CREATE",
        category="HAPPY_PATH",
        http_method="POST",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=201,
        message=f"Created {model['name']} successfully" if success else f"Failed to create {model['name']}",
        request_body=payload,
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
        errors=None if success else body,
    )

    logger.log_test_result(result)
    return result


async def test_read_all(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> Dict[str, Any]:
    """Test READ (list) operation for a model"""
    url = model_url(model['route'])

    start_time = time.time()
    try:
        response = await client.get(
            url,
            headers=build_headers(context),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0})()

    success = response.status_code == 200

    result = create_test_result(
        model_name=model["name"],
        phase="HAPPY_READ",
        category="HAPPY_PATH",
        http_method="GET",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=200,
        message=f"Retrieved {model['name']} list successfully" if success else f"Failed to retrieve {model['name']} list",
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
        errors=None if success else body,
    )

    logger.log_test_result(result)
    return result


async def test_read_one(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any],
    entity_id: str
) -> Dict[str, Any]:
    """Test READ (single) operation for a model"""
    url = f"{model_url(model['route'])}/{entity_id}"

    start_time = time.time()
    try:
        response = await client.get(
            url,
            headers=build_headers(context),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0})()

    success = response.status_code == 200

    result = create_test_result(
        model_name=model["name"],
        phase="HAPPY_READ_ONE",
        category="HAPPY_PATH",
        http_method="GET",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=200,
        message=f"Retrieved {model['name']} by ID successfully" if success else f"Failed to retrieve {model['name']} by ID",
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
        errors=None if success else body,
        id=entity_id,
    )

    logger.log_test_result(result)
    return result


async def test_update(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any],
    entity_id: str,
    iteration: int
) -> Dict[str, Any]:
    """Test UPDATE operation for a model"""
    payload = generate_valid_payload(model, context, iteration, True)
    url = f"{model_url(model['route'])}/{entity_id}"

    start_time = time.time()
    try:
        response = await client.put(
            url,
            json=payload,
            headers=build_headers(context),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0})()

    success = response.status_code == 200

    result = create_test_result(
        model_name=model["name"],
        phase="HAPPY_UPDATE",
        category="HAPPY_PATH",
        http_method="PUT",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=200,
        message=f"Updated {model['name']} successfully" if success else f"Failed to update {model['name']}",
        request_body=payload,
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
        errors=None if success else body,
        id=entity_id,
    )

    logger.log_test_result(result)
    return result


async def test_delete(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any],
    entity_id: str
) -> Dict[str, Any]:
    """Test DELETE operation for a model"""
    url = f"{model_url(model['route'])}/{entity_id}"

    start_time = time.time()
    try:
        response = await client.delete(
            url,
            headers=build_headers(context),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0})()

    success = response.status_code in (200, 204, 404)

    result = create_test_result(
        model_name=model["name"],
        phase="HAPPY_DELETE",
        category="HAPPY_PATH",
        http_method="DELETE",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=200,
        message=f"Deleted {model['name']} successfully" if success else f"Failed to delete {model['name']}",
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
        errors=None if success else body,
        id=entity_id,
    )

    logger.log_test_result(result)
    return result


async def run_happy_path_tests(
    client: httpx.AsyncClient,
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Run all happy path tests for all models"""
    results = []
    sorted_models = get_models_sorted_by_dependencies()

    logger.log_section("HAPPY PATH TESTS - CREATE")

    # CREATE phase
    for model in sorted_models:
        logger.info(f"Testing CREATE for {model['name']}")

        for i in range(config.entities_per_model):
            try:
                result = await test_create(client, model, context, i)
                results.append(result)

                if not result["success"] and config.stop_on_first_failure:
                    return results

                if config.request_delay_ms > 0:
                    await asyncio.sleep(config.request_delay_ms / 1000)
            except Exception as e:
                logger.error(f"Error during CREATE test for {model['name']}", str(e))
                results.append(create_test_result(
                    model_name=model["name"],
                    phase="HAPPY_CREATE",
                    category="HAPPY_PATH",
                    http_method="POST",
                    url=model_url(model['route']),
                    status=0,
                    success=False,
                    message=f"Exception during CREATE: {str(e)}",
                    errors=str(e),
                ))

    logger.log_section("HAPPY PATH TESTS - READ")

    # READ phase
    for model in sorted_models:
        logger.info(f"Testing READ for {model['name']}")

        try:
            # Test list endpoint
            list_result = await test_read_all(client, model, context)
            results.append(list_result)

            # Test get-by-id endpoint for created entities
            entities = context["entity_pool"].get(model["name"].lower(), [])
            for entity in entities[:2]:
                read_one_result = await test_read_one(client, model, context, entity["id"])
                results.append(read_one_result)
        except Exception as e:
            logger.error(f"Error during READ test for {model['name']}", str(e))

    logger.log_section("HAPPY PATH TESTS - UPDATE")

    # UPDATE phase
    for model in sorted_models:
        logger.info(f"Testing UPDATE for {model['name']}")

        entities = context["entity_pool"].get(model["name"].lower(), [])
        for i, entity in enumerate(entities[:config.entities_per_model]):
            try:
                result = await test_update(client, model, context, entity["id"], i)
                results.append(result)

                if not result["success"] and config.stop_on_first_failure:
                    return results

                if config.request_delay_ms > 0:
                    await asyncio.sleep(config.request_delay_ms / 1000)
            except Exception as e:
                logger.error(f"Error during UPDATE test for {model['name']}", str(e))

    return results


# Need to import asyncio at the top for sleep
import asyncio
`;
}

