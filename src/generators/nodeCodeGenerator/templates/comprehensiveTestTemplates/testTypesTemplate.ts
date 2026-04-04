/**
 * Comprehensive Test Types Template
 * Generates TypeScript types for all test scenarios
 */

export function comprehensiveTestTypesTemplate(): string {
  return `// =============================================================
// Comprehensive API Test Types
// =============================================================

export type PropertyKind =
  | "String"
  | "Number"
  | "Boolean"
  | "Date"
  | "File"
  | "Reference";

export interface PropertyTestConfig {
  name: string;
  type: PropertyKind;
  required: boolean;
  isArray?: boolean;
  reference?: string;
  enumValues?: unknown[];
  defaultValue?: unknown;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  match?: string;
  unique?: boolean;
  index?: boolean;
}

export interface ModelDependency {
  property: string;
  model: string;
  required: boolean;
  isArray: boolean;
}

export interface ModelTestConfig {
  name: string;
  route: string;
  properties: PropertyTestConfig[];
  dependencies: ModelDependency[];
}

export type TestPhase =
  | "AUTH_REGISTER"
  | "AUTH_LOGIN"
  | "HAPPY_CREATE"
  | "HAPPY_READ"
  | "HAPPY_READ_ONE"
  | "HAPPY_UPDATE"
  | "HAPPY_DELETE"
  | "ERROR_NO_AUTH"
  | "ERROR_INVALID_TOKEN"
  | "ERROR_INVALID_TYPE"
  | "ERROR_INVALID_ENUM"
  | "ERROR_BOUNDARY"
  | "ERROR_MISSING_REQUIRED"
  | "ERROR_INVALID_REFERENCE"
  | "ERROR_SQL_INJECTION"
  | "ERROR_XSS"
  | "CLEANUP";

export type TestCategory = "AUTH" | "HAPPY_PATH" | "ERROR_TESTING" | "CLEANUP";

export interface TestResult {
  id?: string | number;
  testId: string;
  modelName: string;
  phase: TestPhase;
  category: TestCategory;
  httpMethod: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  status: number;
  success: boolean;
  expectedStatus?: number;
  message: string;
  details?: string;
  errors?: unknown;
  requestHeaders?: Record<string, string>;
  requestBody?: unknown;
  responseBody?: unknown;
  responseTime?: number;
  timestamp: string;
}

export interface TestSummary {
  totalTests: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
  startTime: string;
  endTime: string;
  byCategory: Record<TestCategory, { passed: number; failed: number; skipped: number }>;
  byModel: Record<string, { passed: number; failed: number; skipped: number }>;
  failedTests: TestResult[];
}

export interface EntityRecord {
  id: string | number;
  modelName: string;
  record: Record<string, unknown>;
  createdAt: string;
  isTestCreated: boolean;
}

export interface TestContext {
  authToken: string | null;
  testUserId: string | null;
  testUserEmail: string | null;
  entityPool: Map<string, EntityRecord[]>;
  foreignKeyPool: Map<string, Array<string | number>>;
  createdEntityIds: Map<string, Array<string | number>>;
  results: TestResult[];
  startTime: Date;
}

export interface DataGeneratorOptions {
  property: PropertyTestConfig;
  modelName: string;
  iteration: number;
  isUpdate: boolean;
  context: TestContext;
}

export interface ErrorTestCase {
  name: string;
  description: string;
  phase: TestPhase;
  generatePayload: (model: ModelTestConfig, context: TestContext) => Record<string, unknown>;
  expectedStatus: number[];
  requiresAuth: boolean;
  skipIfNoAuth?: boolean;
}

export interface CleanupResult {
  modelName: string;
  entityId: string | number;
  success: boolean;
  error?: string;
  retries: number;
}
`;
}

