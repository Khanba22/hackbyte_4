/**
 * Expected Responses Module Template
 * Generates happy path tests for all CRUD operations
 */

export function testExpectedResponsesTemplate(): string {
  return `// =============================================================
// Expected Responses Module - Happy Path Testing
// =============================================================
// Tests all CRUD operations with valid data and expected responses
// =============================================================

import { testRunnerConfig } from "./test.config";
import { logger } from "./test.logger";
import {
  TestResult,
  TestContext,
  ModelTestConfig,
  TestPhase,
  TestCategory,
  EntityRecord,
} from "./test.types";
import {
  generateValidPayload,
  getModelsSortedByDependencies,
  models,
} from "./test.data-generator";
import { faker } from "@faker-js/faker";

// Generate unique suffix for test data
function generateUniqueSuffix(): string {
  return \`\${Date.now()}_\${faker.string.alphanumeric(6)}\`;
}

type FetchLike = typeof fetch;

/**
 * Base API URL
 */
function baseUrl(): string {
  return testRunnerConfig.backendBaseUrl.replace(/\\/$/, "");
}

/**
 * Build request headers
 */
function buildHeaders(context: TestContext, includeAuth: boolean = true): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept": "application/json",
  };

  if (includeAuth && context.authToken) {
    const prefix = testRunnerConfig.auth.tokenPrefix;
    headers[testRunnerConfig.auth.tokenHeader] = context.authToken.startsWith(prefix)
      ? context.authToken
      : \`\${prefix} \${context.authToken}\`;
  }

  return headers;
}

/**
 * Extract ID from response
 */
function extractId(data: unknown): string | number | undefined {
  if (!data || typeof data !== "object") return undefined;
  
  const obj = data as Record<string, unknown>;
  
  // Check common ID field names
  const idFields = ["id", "_id", "Id", "ID"];
  for (const field of idFields) {
    if (obj[field] !== undefined && obj[field] !== null) {
      return obj[field] as string | number;
    }
  }

  // Check nested data
  if (obj.data && typeof obj.data === "object") {
    return extractId(obj.data);
  }

  return undefined;
}

/**
 * Parse JSON response safely
 */
async function parseResponse(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Create a test result
 */
function createTestResult(
  params: Partial<TestResult> & {
    modelName: string;
    phase: TestPhase;
    category: TestCategory;
    httpMethod: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    url: string;
    status: number;
    success: boolean;
    message: string;
  }
): TestResult {
  return {
    testId: \`\${params.phase}_\${params.modelName}_\${Date.now()}\`,
    timestamp: new Date().toISOString(),
    ...params,
  };
}

/**
 * Register created entity in context
 */
function registerEntity(
  context: TestContext,
  modelName: string,
  id: string | number,
  record: Record<string, unknown>
): void {
  const key = modelName.toLowerCase();

  // Add to entity pool
  const entities = context.entityPool.get(key) || [];
  entities.push({
    id,
    modelName,
    record,
    createdAt: new Date().toISOString(),
    isTestCreated: true,
  });
  context.entityPool.set(key, entities);

  // Add to foreign key pool
  const fkIds = context.foreignKeyPool.get(key) || [];
  if (!fkIds.includes(id)) {
    fkIds.push(id);
  }
  context.foreignKeyPool.set(key, fkIds);

  // Track for cleanup
  const createdIds = context.createdEntityIds.get(key) || [];
  if (!createdIds.includes(id)) {
    createdIds.push(id);
  }
  context.createdEntityIds.set(key, createdIds);
}

/**
 * Test authentication (register and login)
 */
export async function testAuthentication(
  fetcher: FetchLike,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  
  if (!testRunnerConfig.auth.enabled) {
    logger.info("Authentication is disabled, skipping auth tests");
    return results;
  }

  logger.logSection("AUTHENTICATION TESTS");

  // Use faker to generate unique test credentials
  const uniqueSuffix = generateUniqueSuffix();
  const testEmail = faker.internet.email({ 
    firstName: "test",
    lastName: uniqueSuffix 
  });
  const testPassword = "TestP@ss" + faker.string.alphanumeric(8) + "1!";
  const testUsername = "testuser_" + uniqueSuffix;

  // Test Registration
  const registerPayload = {
    email: testEmail,
    password: testPassword,
    username: testUsername,
  };

  const startTime = Date.now();
  const registerResponse = await fetcher(baseUrl() + testRunnerConfig.auth.registerEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registerPayload),
  });

  const registerBody = await parseResponse(registerResponse);
  const registerSuccess = registerResponse.ok;

  // Try to extract token from registration response
  if (registerSuccess && registerBody) {
    const body = registerBody as Record<string, unknown>;
    const token = body.token || body.accessToken || 
      (body.data as Record<string, unknown>)?.token ||
      (body.data as Record<string, unknown>)?.accessToken;
    
    if (typeof token === "string") {
      context.authToken = token;
    }

    const userId = extractId(registerBody);
    if (userId) {
      context.testUserId = String(userId);
    }
    context.testUserEmail = testEmail;
  }

  results.push(createTestResult({
    modelName: "__auth__",
    phase: "AUTH_REGISTER",
    category: "AUTH",
    httpMethod: "POST",
    url: baseUrl() + testRunnerConfig.auth.registerEndpoint,
    status: registerResponse.status,
    success: registerSuccess,
    expectedStatus: 201,
    message: registerSuccess ? "Registration successful" : "Registration failed",
    requestBody: registerPayload,
    responseBody: registerBody,
    responseTime: Date.now() - startTime,
  }));

  logger.logTestResult(results[results.length - 1]);

  // Test Login if registration succeeded but no token was returned
  if (registerSuccess && !context.authToken) {
    const loginStartTime = Date.now();
    const loginResponse = await fetcher(baseUrl() + testRunnerConfig.auth.loginEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail, password: testPassword }),
    });

    const loginBody = await parseResponse(loginResponse);
    const loginSuccess = loginResponse.ok;

    if (loginSuccess && loginBody) {
      const body = loginBody as Record<string, unknown>;
      const token = body.token || body.accessToken ||
        (body.data as Record<string, unknown>)?.token ||
        (body.data as Record<string, unknown>)?.accessToken;
      
      if (typeof token === "string") {
        context.authToken = token;
      }
    }

    results.push(createTestResult({
      modelName: "__auth__",
      phase: "AUTH_LOGIN",
      category: "AUTH",
      httpMethod: "POST",
      url: baseUrl() + testRunnerConfig.auth.loginEndpoint,
      status: loginResponse.status,
      success: loginSuccess && !!context.authToken,
      expectedStatus: 200,
      message: loginSuccess && context.authToken ? "Login successful" : "Login failed",
      requestBody: { email: testEmail, password: testPassword },
      responseBody: loginBody,
      responseTime: Date.now() - loginStartTime,
    }));

    logger.logTestResult(results[results.length - 1]);
  }

  return results;
}

/**
 * Test CREATE operation for a model
 */
export async function testCreate(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext,
  iteration: number
): Promise<TestResult> {
  const payload = generateValidPayload(model, context, iteration, false);
  const url = \`\${baseUrl()}/\${model.route}\`;

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "POST",
    headers: buildHeaders(context),
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  const success = response.ok;

  if (success) {
    const id = extractId(body);
    if (id !== undefined) {
      const record = (body as Record<string, unknown>)?.data || body;
      registerEntity(context, model.name, id, record as Record<string, unknown>);
    }
  }

  const result = createTestResult({
    modelName: model.name,
    phase: "HAPPY_CREATE",
    category: "HAPPY_PATH",
    httpMethod: "POST",
    url,
    status: response.status,
    success,
    expectedStatus: 201,
    message: success
      ? \`Created \${model.name} successfully\`
      : \`Failed to create \${model.name}\`,
    requestBody: payload,
    responseBody: body,
    responseTime: Date.now() - startTime,
    errors: success ? undefined : body,
  });

  logger.logTestResult(result);
  return result;
}

/**
 * Test READ (list) operation for a model
 */
export async function testReadAll(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult> {
  const url = \`\${baseUrl()}/\${model.route}\`;

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "GET",
    headers: buildHeaders(context),
  });

  const body = await parseResponse(response);
  const success = response.ok;

  const result = createTestResult({
    modelName: model.name,
    phase: "HAPPY_READ",
    category: "HAPPY_PATH",
    httpMethod: "GET",
    url,
    status: response.status,
    success,
    expectedStatus: 200,
    message: success
      ? \`Retrieved \${model.name} list successfully\`
      : \`Failed to retrieve \${model.name} list\`,
    responseBody: body,
    responseTime: Date.now() - startTime,
    errors: success ? undefined : body,
  });

  logger.logTestResult(result);
  return result;
}

/**
 * Test READ (single) operation for a model
 */
export async function testReadOne(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext,
  entityId: string | number
): Promise<TestResult> {
  const url = \`\${baseUrl()}/\${model.route}/\${entityId}\`;

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "GET",
    headers: buildHeaders(context),
  });

  const body = await parseResponse(response);
  const success = response.ok;

  const result = createTestResult({
    id: entityId,
    modelName: model.name,
    phase: "HAPPY_READ_ONE",
    category: "HAPPY_PATH",
    httpMethod: "GET",
    url,
    status: response.status,
    success,
    expectedStatus: 200,
    message: success
      ? \`Retrieved \${model.name} by ID successfully\`
      : \`Failed to retrieve \${model.name} by ID\`,
    responseBody: body,
    responseTime: Date.now() - startTime,
    errors: success ? undefined : body,
  });

  logger.logTestResult(result);
  return result;
}

/**
 * Test UPDATE operation for a model
 */
export async function testUpdate(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext,
  entityId: string | number,
  iteration: number
): Promise<TestResult> {
  const payload = generateValidPayload(model, context, iteration, true);
  const url = \`\${baseUrl()}/\${model.route}/\${entityId}\`;

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "PUT",
    headers: buildHeaders(context),
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  const success = response.ok;

  const result = createTestResult({
    id: entityId,
    modelName: model.name,
    phase: "HAPPY_UPDATE",
    category: "HAPPY_PATH",
    httpMethod: "PUT",
    url,
    status: response.status,
    success,
    expectedStatus: 200,
    message: success
      ? \`Updated \${model.name} successfully\`
      : \`Failed to update \${model.name}\`,
    requestBody: payload,
    responseBody: body,
    responseTime: Date.now() - startTime,
    errors: success ? undefined : body,
  });

  logger.logTestResult(result);
  return result;
}

/**
 * Test DELETE operation for a model (used in cleanup phase only)
 */
export async function testDelete(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext,
  entityId: string | number
): Promise<TestResult> {
  const url = \`\${baseUrl()}/\${model.route}/\${entityId}\`;

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "DELETE",
    headers: buildHeaders(context),
  });

  const body = await parseResponse(response);
  const success = response.ok || response.status === 404;

  const result = createTestResult({
    id: entityId,
    modelName: model.name,
    phase: "HAPPY_DELETE",
    category: "HAPPY_PATH",
    httpMethod: "DELETE",
    url,
    status: response.status,
    success,
    expectedStatus: 200,
    message: success
      ? \`Deleted \${model.name} successfully\`
      : \`Failed to delete \${model.name}\`,
    responseBody: body,
    responseTime: Date.now() - startTime,
    errors: success ? undefined : body,
  });

  logger.logTestResult(result);
  return result;
}

/**
 * Run all happy path tests for all models
 */
export async function runHappyPathTests(
  fetcher: FetchLike,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const sortedModels = getModelsSortedByDependencies();

  logger.logSection("HAPPY PATH TESTS - CREATE");

  // CREATE phase
  for (const model of sortedModels) {
    logger.info(\`Testing CREATE for \${model.name}\`);
    
    for (let i = 0; i < testRunnerConfig.entitiesPerModel; i++) {
      try {
        const result = await testCreate(fetcher, model, context, i);
        results.push(result);

        if (!result.success && testRunnerConfig.stopOnFirstFailure) {
          return results;
        }

        // Delay between requests if configured
        if (testRunnerConfig.requestDelayMs > 0) {
          await new Promise((r) => setTimeout(r, testRunnerConfig.requestDelayMs));
        }
      } catch (error) {
        logger.error(\`Error during CREATE test for \${model.name}\`, error);
        results.push(createTestResult({
          modelName: model.name,
          phase: "HAPPY_CREATE",
          category: "HAPPY_PATH",
          httpMethod: "POST",
          url: \`\${baseUrl()}/\${model.route}\`,
          status: 0,
          success: false,
          message: \`Exception during CREATE: \${error instanceof Error ? error.message : String(error)}\`,
          errors: error,
        }));
      }
    }
  }

  logger.logSection("HAPPY PATH TESTS - READ");

  // READ phase
  for (const model of sortedModels) {
    logger.info(\`Testing READ for \${model.name}\`);

    try {
      // Test list endpoint
      const listResult = await testReadAll(fetcher, model, context);
      results.push(listResult);

      // Test get-by-id endpoint for created entities
      const entities = context.entityPool.get(model.name.toLowerCase()) || [];
      for (const entity of entities.slice(0, 2)) {
        const readOneResult = await testReadOne(fetcher, model, context, entity.id);
        results.push(readOneResult);
      }
    } catch (error) {
      logger.error(\`Error during READ test for \${model.name}\`, error);
    }
  }

  logger.logSection("HAPPY PATH TESTS - UPDATE");

  // UPDATE phase
  for (const model of sortedModels) {
    logger.info(\`Testing UPDATE for \${model.name}\`);

    const entities = context.entityPool.get(model.name.toLowerCase()) || [];
    for (let i = 0; i < Math.min(entities.length, testRunnerConfig.entitiesPerModel); i++) {
      try {
        const result = await testUpdate(fetcher, model, context, entities[i].id, i);
        results.push(result);

        if (!result.success && testRunnerConfig.stopOnFirstFailure) {
          return results;
        }

        if (testRunnerConfig.requestDelayMs > 0) {
          await new Promise((r) => setTimeout(r, testRunnerConfig.requestDelayMs));
        }
      } catch (error) {
        logger.error(\`Error during UPDATE test for \${model.name}\`, error);
      }
    }
  }

  return results;
}
`;
}

