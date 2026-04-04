/**
 * Python Error Testing Module Template
 * Generates security and validation error tests
 */

export function pythonTestErrorTestingTemplate(): string {
    return `# =============================================================
# Error Testing Module - Security & Validation Testing
# =============================================================
# Tests API endpoints with invalid/malicious data to verify proper
# error handling and security measures
# =============================================================

import asyncio
import time
from datetime import datetime
from typing import Any, Dict, List, Optional
import httpx

from test_config import config
from test_logger import logger
from test_data_generator import (
    generate_valid_payload,
    get_models_sorted_by_dependencies,
    invalid_generators,
    MODELS,
)


def base_url() -> str:
    """Get base API URL (without api prefix)"""
    return config.backend_base_url.rstrip("/")


def model_url(route: str) -> str:
    """Get full URL for a model route (with api prefix)"""
    prefix = config.api_prefix.strip("/")
    return f"{base_url()}/{prefix}/{route}"


def build_headers(
    context: Dict[str, Any],
    include_auth: bool = True,
    custom_token: Optional[str] = None
) -> Dict[str, str]:
    """Build request headers with optional auth manipulation"""
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    if custom_token:
        token = custom_token
        if not token.startswith(config.auth.token_prefix):
            token = f"{config.auth.token_prefix} {token}"
        headers[config.auth.token_header] = token
    elif include_auth and context.get("auth_token"):
        token = context["auth_token"]
        if not token.startswith(config.auth.token_prefix):
            token = f"{config.auth.token_prefix} {token}"
        headers[config.auth.token_header] = token

    return headers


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


async def test_missing_auth(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> Dict[str, Any]:
    """Test: Missing Authentication Token"""
    url = model_url(model['route'])
    payload = generate_valid_payload(model, context, 0, False)

    start_time = time.time()
    try:
        response = await client.post(
            url,
            json=payload,
            headers=build_headers(context, include_auth=False),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0})()

    # Expected: 401 Unauthorized
    success = response.status_code in (401, 403)

    return create_test_result(
        model_name=model["name"],
        phase="ERROR_NO_AUTH",
        category="ERROR_TESTING",
        http_method="POST",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=401,
        message="Correctly rejected request without auth token" if success else f"Should have rejected request without auth (got {response.status_code})",
        request_body=payload,
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
    )


async def test_invalid_token(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> Dict[str, Any]:
    """Test: Invalid/Fabricated Token"""
    url = model_url(model['route'])
    payload = generate_valid_payload(model, context, 0, False)
    fake_token = invalid_generators.fabricated_token()

    start_time = time.time()
    try:
        response = await client.post(
            url,
            json=payload,
            headers=build_headers(context, custom_token=fake_token),
            timeout=config.request_timeout,
        )
        body = response.json() if response.status_code < 500 else None
    except Exception as e:
        body = {"error": str(e)}
        response = type("Response", (), {"status_code": 0})()

    # Expected: 401 Unauthorized
    success = response.status_code in (401, 403)

    return create_test_result(
        model_name=model["name"],
        phase="ERROR_INVALID_TOKEN",
        category="ERROR_TESTING",
        http_method="POST",
        url=url,
        status=response.status_code,
        success=success,
        expected_status=401,
        message="Correctly rejected fabricated token" if success else f"Should have rejected fabricated token (got {response.status_code})",
        request_body=payload,
        request_headers={"Authorization": "Bearer [FABRICATED]"},
        response_body=body,
        response_time=int((time.time() - start_time) * 1000),
    )


async def test_invalid_data_types(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: Invalid Data Types"""
    results = []
    url = model_url(model['route'])

    for prop in model.get("properties", []):
        # Skip optional fields
        if not prop.get("required"):
            continue

        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.wrong_type(prop)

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
            response = type("Response", (), {"status_code": 0})()

        # Expected: 400 Bad Request or 422 Unprocessable Entity
        success = response.status_code in (400, 422)

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_INVALID_TYPE",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"Correctly rejected invalid type for {prop['name']}" if success else f"Should have rejected invalid type for {prop['name']} (got {response.status_code})",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
            details=f"Property: {prop['name']}, Expected type: {prop['type']}, Sent: {type(payload[prop['name']]).__name__}",
        ))

    return results


async def test_invalid_enum_values(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: Invalid Enum Values"""
    results = []
    url = model_url(model['route'])

    enum_props = [p for p in model.get("properties", []) if p.get("enumValues")]

    for prop in enum_props:
        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.invalid_enum(prop)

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
            response = type("Response", (), {"status_code": 0})()

        success = response.status_code in (400, 422)

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_INVALID_ENUM",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"Correctly rejected invalid enum for {prop['name']}" if success else f"Should have rejected invalid enum for {prop['name']} (got {response.status_code})",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
            details=f"Valid values: {prop['enumValues']}, Sent: {payload[prop['name']]}",
        ))

    return results


async def test_boundary_violations(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: Boundary Violations (min/max)"""
    results = []
    url = model_url(model['route'])

    # Test min violations
    props_with_min = [p for p in model.get("properties", []) if p.get("min") is not None or p.get("minLength") is not None]

    for prop in props_with_min:
        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.below_min(prop)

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
            response = type("Response", (), {"status_code": 0})()

        success = response.status_code in (400, 422)

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_BOUNDARY",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"Correctly rejected below-min value for {prop['name']}" if success else f"Should have rejected below-min value for {prop['name']} (got {response.status_code})",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
            details=f"Min: {prop.get('min') or prop.get('minLength')}, Sent: {payload[prop['name']]}",
        ))

    # Test max violations
    props_with_max = [p for p in model.get("properties", []) if p.get("max") is not None or p.get("maxLength") is not None]

    for prop in props_with_max:
        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.above_max(prop)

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
            response = type("Response", (), {"status_code": 0})()

        success = response.status_code in (400, 422)

        val = payload[prop["name"]]
        val_info = len(val) if isinstance(val, str) else val

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_BOUNDARY",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"Correctly rejected above-max value for {prop['name']}" if success else f"Should have rejected above-max value for {prop['name']} (got {response.status_code})",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
            details=f"Max: {prop.get('max') or prop.get('maxLength')}, Sent value length/value: {val_info}",
        ))

    return results


async def test_missing_required_fields(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: Missing Required Fields"""
    results = []
    url = model_url(model['route'])

    required_props = [p for p in model.get("properties", []) if p.get("required")]

    for prop in required_props:
        payload = generate_valid_payload(model, context, 0, False)
        del payload[prop["name"]]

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
            response = type("Response", (), {"status_code": 0})()

        success = response.status_code in (400, 422)

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_MISSING_REQUIRED",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"Correctly rejected missing required field: {prop['name']}" if success else f"Should have rejected missing required field: {prop['name']} (got {response.status_code})",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
        ))

    return results


async def test_invalid_references(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: Invalid References (Foreign Keys)"""
    results = []
    url = model_url(model['route'])

    ref_props = [p for p in model.get("properties", []) if p.get("type") == "Reference" and p.get("reference")]

    for prop in ref_props:
        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.invalid_reference()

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
            response = type("Response", (), {"status_code": 0})()

        # Expected: 400, 404, or 422
        success = response.status_code in (400, 404, 422)

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_INVALID_REFERENCE",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"Correctly rejected invalid reference for {prop['name']}" if success else f"Should have rejected invalid reference for {prop['name']} (got {response.status_code})",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
            details=f"Reference to: {prop['reference']}, Sent: {payload[prop['name']]}",
        ))

    return results


async def test_sql_injection(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: SQL Injection Attempts"""
    results = []
    url = model_url(model['route'])

    string_props = [p for p in model.get("properties", []) if p.get("type") == "String"]

    for prop in string_props[:2]:
        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.sql_injection()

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
            response = type("Response", (), {"status_code": 0})()

        # Should NOT return 500 (server error) which would indicate vulnerability
        success = response.status_code != 500

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_SQL_INJECTION",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=f"SQL injection attempt handled safely for {prop['name']}" if success else f"Potential SQL injection vulnerability in {prop['name']} (got 500 error)",
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
        ))

    return results


async def test_xss_attempts(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Test: XSS Attempts"""
    results = []
    url = model_url(model['route'])

    string_props = [p for p in model.get("properties", []) if p.get("type") == "String"]

    for prop in string_props[:2]:
        payload = generate_valid_payload(model, context, 0, False)
        payload[prop["name"]] = invalid_generators.xss_attempt()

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
            response = type("Response", (), {"status_code": 0})()

        # For backend API testing:
        # - 500 error = failure (server crashed)
        # - 400/422 = success (input was rejected)
        # - 200/201 = success (input was accepted - XSS sanitization is a frontend concern)
        success = response.status_code != 500

        if response.status_code == 500:
            message = f"XSS payload caused server error for {prop['name']}"
        elif 400 <= response.status_code < 500:
            message = f"XSS payload correctly rejected for {prop['name']}"
        else:
            message = f"XSS payload handled (accepted) for {prop['name']} - verify frontend sanitization"

        results.append(create_test_result(
            model_name=model["name"],
            phase="ERROR_XSS",
            category="ERROR_TESTING",
            http_method="POST",
            url=url,
            status=response.status_code,
            success=success,
            expected_status=400,
            message=message,
            request_body=payload,
            response_body=body,
            response_time=int((time.time() - start_time) * 1000),
        ))

    return results


async def run_error_tests_for_model(
    client: httpx.AsyncClient,
    model: Dict[str, Any],
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Run all error tests for a model"""
    results = []
    error_config = config.error_testing

    logger.info(f"Running error tests for {model['name']}")

    # Authentication tests (only if auth is enabled)
    if error_config.test_missing_auth and config.auth.enabled:
        logger.debug(f"Testing missing auth for {model['name']}")
        result = await test_missing_auth(client, model, context)
        results.append(result)
        logger.log_test_result(result)

    if error_config.test_invalid_tokens and config.auth.enabled:
        logger.debug(f"Testing invalid token for {model['name']}")
        result = await test_invalid_token(client, model, context)
        results.append(result)
        logger.log_test_result(result)

    # Data validation tests
    if error_config.test_invalid_data_types:
        logger.debug(f"Testing invalid data types for {model['name']}")
        type_results = await test_invalid_data_types(client, model, context)
        for result in type_results:
            results.append(result)
            logger.log_test_result(result)

    if error_config.test_invalid_enum_values:
        logger.debug(f"Testing invalid enum values for {model['name']}")
        enum_results = await test_invalid_enum_values(client, model, context)
        for result in enum_results:
            results.append(result)
            logger.log_test_result(result)

    if error_config.test_boundary_violations:
        logger.debug(f"Testing boundary violations for {model['name']}")
        boundary_results = await test_boundary_violations(client, model, context)
        for result in boundary_results:
            results.append(result)
            logger.log_test_result(result)

    if error_config.test_missing_required_fields:
        logger.debug(f"Testing missing required fields for {model['name']}")
        missing_results = await test_missing_required_fields(client, model, context)
        for result in missing_results:
            results.append(result)
            logger.log_test_result(result)

    if error_config.test_invalid_references:
        logger.debug(f"Testing invalid references for {model['name']}")
        ref_results = await test_invalid_references(client, model, context)
        for result in ref_results:
            results.append(result)
            logger.log_test_result(result)

    # Security tests
    if error_config.test_sql_injection:
        logger.debug(f"Testing SQL injection for {model['name']}")
        sql_results = await test_sql_injection(client, model, context)
        for result in sql_results:
            results.append(result)
            logger.log_test_result(result)

    if error_config.test_xss_attempts:
        logger.debug(f"Testing XSS attempts for {model['name']}")
        xss_results = await test_xss_attempts(client, model, context)
        for result in xss_results:
            results.append(result)
            logger.log_test_result(result)

    return results


async def run_error_tests(
    client: httpx.AsyncClient,
    context: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Run all error tests for all models"""
    if not config.error_testing.enabled:
        logger.info("Error testing is disabled, skipping")
        return []

    logger.log_section("ERROR & SECURITY TESTS")

    results = []
    sorted_models = get_models_sorted_by_dependencies()

    for model in sorted_models:
        try:
            model_results = await run_error_tests_for_model(client, model, context)
            results.extend(model_results)

            # Add delay between models if rate limiting is enabled
            if config.request_delay_ms > 0:
                await asyncio.sleep(config.request_delay_ms / 1000)
        except Exception as e:
            logger.error(f"Error during error testing for {model['name']}", str(e))

    return results
`;
}

