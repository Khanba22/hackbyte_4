export interface TestConfigTemplateOptions {
  authEnabled: boolean;
}

export function testConfigTemplate({ authEnabled }: TestConfigTemplateOptions): string {
  return `// =============================================================
// Auto-generated Test Runner Configuration
// =============================================================
// Update these values to match your environment before running tests.
// =============================================================

export interface TestRunnerConfig {
  /**
   * Base URL for backend API requests (e.g. http://localhost:4000/api).
   * Trailing slashes will be trimmed automatically.
   */
  backendBaseUrl: string;

  /**
   * When true, the generated test runner writes a Markdown summary report.
   */
  writeMarkdownReport: boolean;

  /**
   * File name (relative to project root) for the Markdown report.
   */
  reportFileName: string;

  /**
   * Number of instances to create for each model.
   */
  entitiesPerModel: number;

  /**
   * Authentication workflow configuration.
   */
  auth: {
    enabled: boolean;
    /**
     * Endpoint (relative to backendBaseUrl) used to register the test account.
     * Only used when auth.enabled is true.
     */
    registerEndpoint: string;
    /**
     * Optional manual login endpoint. Leave empty to reuse registerEndpoint.
     */
    loginEndpoint?: string;
    /**
     * Default credentials used when creating the test account.
     * The runner automatically appends a timestamp to keep the email unique.
     */
    credentials: {
      email: string;
      password: string;
    };
  };
}

export const testRunnerConfig: TestRunnerConfig = {
  backendBaseUrl: process.env.BACKEND_URL ?? "http://localhost:4000/api",
  writeMarkdownReport: true,
  reportFileName: "api-test-report.md",
  entitiesPerModel: 10,
  auth: {
    enabled: ${authEnabled},
    registerEndpoint: "/auth/register",
    loginEndpoint: "/auth/login",
    credentials: {
      email: "test.user@example.com",
      password: "Test@123",
    },
  },
};
`;
}

