/**
 * Comprehensive Test Configuration Template
 * Generates the test configuration file with all necessary settings
 */

export interface ComprehensiveTestConfigOptions {
  authEnabled: boolean;
  fileStorageEnabled: boolean;
  rateLimiterEnabled: boolean;
}

export function comprehensiveTestConfigTemplate({
  authEnabled,
  fileStorageEnabled,
  rateLimiterEnabled,
}: ComprehensiveTestConfigOptions): string {
  return `// =============================================================
// Comprehensive API Test Configuration
// =============================================================
// Configure test execution settings, authentication, and cleanup options.
// =============================================================

export interface TestRunnerConfig {
  /** Base URL for backend API requests (e.g. http://localhost:4000/api) */
  backendBaseUrl: string;

  /** Number of entities to create per model during happy path tests */
  entitiesPerModel: number;

  /** Enable verbose console logging during test execution */
  verboseLogging: boolean;

  /** Write detailed logs to a file */
  writeLogFile: boolean;

  /** Log file path (relative to project root) */
  logFilePath: string;

  /** Write markdown summary report */
  writeMarkdownReport: boolean;

  /** Markdown report file path */
  reportFilePath: string;

  /** Stop test execution on first failure */
  stopOnFirstFailure: boolean;

  /** Request timeout in milliseconds */
  requestTimeout: number;

  /** Delay between requests in milliseconds (for rate limiting) */
  requestDelayMs: number;

  /** Authentication configuration */
  auth: AuthConfig;

  /** Error testing configuration */
  errorTesting: ErrorTestingConfig;

  /** Cleanup configuration */
  cleanup: CleanupConfig;

  /** File storage testing configuration */
  fileStorage: FileStorageConfig;
}

export interface AuthConfig {
  /** Whether authentication is enabled */
  enabled: boolean;

  /** Registration endpoint path */
  registerEndpoint: string;

  /** Login endpoint path */
  loginEndpoint: string;

  /** Test user credentials */
  credentials: {
    email: string;
    password: string;
    username?: string;
  };

  /** Token header name (default: Authorization) */
  tokenHeader: string;

  /** Token prefix (default: Bearer) */
  tokenPrefix: string;
}

export interface ErrorTestingConfig {
  /** Enable error/security testing */
  enabled: boolean;

  /** Test missing authentication tokens */
  testMissingAuth: boolean;

  /** Test invalid/fabricated tokens */
  testInvalidTokens: boolean;

  /** Test invalid data types */
  testInvalidDataTypes: boolean;

  /** Test non-enum values */
  testInvalidEnumValues: boolean;

  /** Test boundary violations (min/max) */
  testBoundaryViolations: boolean;

  /** Test SQL injection attempts */
  testSqlInjection: boolean;

  /** Test XSS attempts */
  testXssAttempts: boolean;

  /** Test missing required fields */
  testMissingRequiredFields: boolean;

  /** Test invalid references/foreign keys */
  testInvalidReferences: boolean;
}

export interface CleanupConfig {
  /** Enable automatic cleanup after tests */
  enabled: boolean;

  /** Only cleanup entities created during test run */
  onlyTestCreatedEntities: boolean;

  /** Cleanup order (reverse of creation order) */
  respectDependencyOrder: boolean;

  /** Maximum cleanup retries */
  maxRetries: number;

  /** Delay between cleanup operations in ms */
  cleanupDelayMs: number;
}

export interface FileStorageConfig {
  /** Whether file storage testing is enabled */
  enabled: boolean;

  /** Test file paths for upload tests */
  testFilePaths: string[];
}

export const testRunnerConfig: TestRunnerConfig = {
  backendBaseUrl: process.env.BACKEND_URL ?? "http://localhost:4000/api",
  entitiesPerModel: 3,
  verboseLogging: true,
  writeLogFile: true,
  logFilePath: "test-logs/api-test.log",
  writeMarkdownReport: true,
  reportFilePath: "test-logs/api-test-report.md",
  stopOnFirstFailure: false,
  requestTimeout: 30000,
  requestDelayMs: ${rateLimiterEnabled ? 100 : 0},

  auth: {
    enabled: ${authEnabled},
    registerEndpoint: "/auth/register",
    loginEndpoint: "/auth/login",
    credentials: {
      email: "test.user@example.com",
      password: "TestP@ssw0rd123!",
      username: "testuser",
    },
    tokenHeader: "Authorization",
    tokenPrefix: "Bearer",
  },

  errorTesting: {
    enabled: true,
    testMissingAuth: ${authEnabled},
    testInvalidTokens: ${authEnabled},
    testInvalidDataTypes: true,
    testInvalidEnumValues: true,
    testBoundaryViolations: true,
    testSqlInjection: true,
    testXssAttempts: true,
    testMissingRequiredFields: true,
    testInvalidReferences: true,
  },

  cleanup: {
    enabled: true,
    onlyTestCreatedEntities: true,
    respectDependencyOrder: true,
    maxRetries: 3,
    cleanupDelayMs: 50,
  },

  fileStorage: {
    enabled: ${fileStorageEnabled},
    testFilePaths: ["test-assets/test-file.txt", "test-assets/test-image.png"],
  },
};
`;
}

