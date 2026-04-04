/**
 * Python Comprehensive Test Configuration Template
 * Generates the test configuration file for Python/FastAPI testing
 */

export interface PythonTestConfigOptions {
    authEnabled: boolean;
    fileStorageEnabled: boolean;
    rateLimiterEnabled: boolean;
}

export function pythonTestConfigTemplate({
    authEnabled,
    fileStorageEnabled,
    rateLimiterEnabled,
}: PythonTestConfigOptions): string {
    return `# =============================================================
# Comprehensive API Test Configuration
# =============================================================
# Configure test execution settings, authentication, and cleanup options.
# =============================================================

import os
from dataclasses import dataclass, field
from typing import Optional, List


@dataclass
class AuthConfig:
    """Authentication configuration"""
    enabled: bool = ${authEnabled ? "True" : "False"}
    register_endpoint: str = "/auth/register"
    login_endpoint: str = "/auth/login"
    email: str = "test.user@example.com"
    password: str = "TestP@ssw0rd123!"
    username: str = "testuser"
    token_header: str = "Authorization"
    token_prefix: str = "Bearer"


@dataclass
class ErrorTestingConfig:
    """Error/security testing configuration"""
    enabled: bool = True
    test_missing_auth: bool = ${authEnabled ? "True" : "False"}
    test_invalid_tokens: bool = ${authEnabled ? "True" : "False"}
    test_invalid_data_types: bool = True
    test_invalid_enum_values: bool = True
    test_boundary_violations: bool = True
    test_sql_injection: bool = True
    test_xss_attempts: bool = True
    test_missing_required_fields: bool = True
    test_invalid_references: bool = True


@dataclass
class CleanupConfig:
    """Cleanup configuration"""
    enabled: bool = True
    only_test_created_entities: bool = True
    respect_dependency_order: bool = True
    max_retries: int = 3
    cleanup_delay_ms: int = 50


@dataclass
class FileStorageConfig:
    """File storage testing configuration"""
    enabled: bool = ${fileStorageEnabled ? "True" : "False"}
    test_file_paths: List[str] = field(default_factory=lambda: [
        "test-assets/test-file.txt",
        "test-assets/test-image.png"
    ])


@dataclass
class TestRunnerConfig:
    """Main test runner configuration"""
    backend_base_url: str = os.getenv("BACKEND_URL", "http://localhost:8000/")
    api_prefix: str = "/api"  # Prefix for CRUD model routes (auth routes are at /auth)
    entities_per_model: int = 3
    verbose_logging: bool = True
    write_log_file: bool = True
    log_file_path: str = "test-logs/api-test.log"
    write_markdown_report: bool = True
    report_file_path: str = "test-logs/api-test-report.md"
    stop_on_first_failure: bool = False
    request_timeout: int = 30
    request_delay_ms: int = ${rateLimiterEnabled ? 100 : 0}
    
    auth: AuthConfig = field(default_factory=AuthConfig)
    error_testing: ErrorTestingConfig = field(default_factory=ErrorTestingConfig)
    cleanup: CleanupConfig = field(default_factory=CleanupConfig)
    file_storage: FileStorageConfig = field(default_factory=FileStorageConfig)


# Global configuration instance
config = TestRunnerConfig()
`;
}

