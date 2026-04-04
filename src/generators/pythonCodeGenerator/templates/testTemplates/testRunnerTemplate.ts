/**
 * Python Main Test Runner Template
 * Generates the orchestrator that runs all test modules
 */

export function pythonTestRunnerTemplate(): string {
    return `#!/usr/bin/env python3
# =============================================================
# Comprehensive API Test Runner
# =============================================================
# Main orchestrator that runs all test modules:
# - Authentication tests
# - Happy path CRUD tests
# - Error/Security tests
# - Cleanup phase
# =============================================================

import asyncio
import sys
import time
from datetime import datetime
from typing import Any, Dict, List
import httpx

from test_config import config
from test_logger import logger
from test_data_generator import initialize_faker
from test_expected_responses import test_authentication, run_happy_path_tests
from test_error_testing import run_error_tests
from test_cleanup import perform_cleanup, get_cleanup_summary


def create_test_context() -> Dict[str, Any]:
    """Initialize test context"""
    return {
        "auth_token": None,
        "test_user_id": None,
        "test_user_email": None,
        "entity_pool": {},
        "foreign_key_pool": {},
        "created_entity_ids": {},
        "results": [],
        "start_time": datetime.now(),
    }


def calculate_summary(
    results: List[Dict[str, Any]],
    start_time: datetime
) -> Dict[str, Any]:
    """Calculate test summary from results"""
    end_time = datetime.now()
    duration = int((end_time - start_time).total_seconds() * 1000)

    passed = sum(1 for r in results if r.get("success"))
    failed = sum(1 for r in results if not r.get("success"))
    skipped = 0

    # Group by category
    by_category = {
        "AUTH": {"passed": 0, "failed": 0, "skipped": 0},
        "HAPPY_PATH": {"passed": 0, "failed": 0, "skipped": 0},
        "ERROR_TESTING": {"passed": 0, "failed": 0, "skipped": 0},
        "CLEANUP": {"passed": 0, "failed": 0, "skipped": 0},
    }

    for result in results:
        category = result.get("category", "HAPPY_PATH")
        if category not in by_category:
            by_category[category] = {"passed": 0, "failed": 0, "skipped": 0}
        
        if result.get("success"):
            by_category[category]["passed"] += 1
        else:
            by_category[category]["failed"] += 1

    # Group by model
    by_model = {}
    for result in results:
        model_key = "Authentication" if result.get("model_name") == "__auth__" else result.get("model_name", "Unknown")
        
        if model_key not in by_model:
            by_model[model_key] = {"passed": 0, "failed": 0, "skipped": 0}

        if result.get("success"):
            by_model[model_key]["passed"] += 1
        else:
            by_model[model_key]["failed"] += 1

    # Get failed tests for report
    failed_tests = [r for r in results if not r.get("success")]

    return {
        "total_tests": len(results),
        "passed": passed,
        "failed": failed,
        "skipped": skipped,
        "duration": duration,
        "start_time": start_time.isoformat(),
        "end_time": end_time.isoformat(),
        "by_category": by_category,
        "by_model": by_model,
        "failed_tests": failed_tests,
    }


async def run() -> None:
    """Main test runner"""
    start_time = datetime.now()

    print("\\n")
    print("╔════════════════════════════════════════════════════════════╗")
    print("║         COMPREHENSIVE API TEST RUNNER                       ║")
    print("║                                                             ║")
    print("║  Testing: Happy Path | Error Handling | Security           ║")
    print("╚════════════════════════════════════════════════════════════╝")
    print("\\n")

    logger.info(f"Test run started at {start_time.isoformat()}")
    logger.info(f"Target API: {config.backend_base_url}")
    logger.info(f"Authentication: {'Enabled' if config.auth.enabled else 'Disabled'}")
    logger.info(f"Error Testing: {'Enabled' if config.error_testing.enabled else 'Disabled'}")
    logger.info(f"Cleanup: {'Enabled' if config.cleanup.enabled else 'Disabled'}")

    # Initialize
    context = create_test_context()
    all_results: List[Dict[str, Any]] = []

    # Initialize faker with optional seed for reproducibility
    initialize_faker()

    async with httpx.AsyncClient(follow_redirects=True) as client:
        try:
            # Phase 1: Authentication
            logger.log_section("PHASE 1: AUTHENTICATION")
            auth_results = await test_authentication(client, context)
            all_results.extend(auth_results)
            context["results"].extend(auth_results)

            # Check if auth failed and we need it
            if config.auth.enabled and not context.get("auth_token"):
                logger.error("Authentication failed - some tests may fail due to missing token")
                
                if config.stop_on_first_failure:
                    raise Exception("Authentication failed and stop_on_first_failure is enabled")

            # Phase 2: Happy Path Tests
            logger.log_section("PHASE 2: HAPPY PATH TESTS")
            happy_path_results = await run_happy_path_tests(client, context)
            all_results.extend(happy_path_results)
            context["results"].extend(happy_path_results)

            # Log cleanup summary before error tests
            pre_summary = get_cleanup_summary(context)
            logger.info(f"Entities created so far: {pre_summary['total_entities_created']}")

            # Phase 3: Error & Security Tests
            logger.log_section("PHASE 3: ERROR & SECURITY TESTS")
            error_results = await run_error_tests(client, context)
            all_results.extend(error_results)
            context["results"].extend(error_results)

            # Phase 4: Cleanup
            logger.log_section("PHASE 4: CLEANUP")
            cleanup_results = await perform_cleanup(client, context)
            all_results.extend(cleanup_results)
            context["results"].extend(cleanup_results)

        except Exception as e:
            logger.error("Test execution failed with exception:", str(e))
            
            # Still try to cleanup even if tests failed
            if config.cleanup.enabled:
                logger.warn("Attempting cleanup despite error...")
                try:
                    cleanup_results = await perform_cleanup(client, context)
                    all_results.extend(cleanup_results)
                except Exception as cleanup_error:
                    logger.error("Cleanup also failed:", str(cleanup_error))

    # Calculate and display summary
    summary = calculate_summary(all_results, start_time)
    
    logger.log_summary(summary)
    logger.write_markdown_report(summary, all_results)
    
    # Close logger
    logger.close()

    # Exit with appropriate code
    if summary["failed"] > 0:
        print("\\n❌ Test run completed with failures\\n")
        sys.exit(1)
    else:
        print("\\n✅ All tests passed!\\n")
        sys.exit(0)


if __name__ == "__main__":
    asyncio.run(run())
`;
}

