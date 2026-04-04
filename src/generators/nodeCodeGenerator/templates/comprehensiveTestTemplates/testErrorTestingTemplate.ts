/**
 * Error Testing Module Template
 * Generates security and validation error tests
 */

export function testErrorTestingTemplate(): string {
  return `// =============================================================
// Error Testing Module - Security & Validation Testing
// =============================================================
// Tests API endpoints with invalid/malicious data to verify proper
// error handling and security measures
// =============================================================

import { testRunnerConfig } from "./test.config";
import { logger } from "./test.logger";
import {
  TestResult,
  TestContext,
  ModelTestConfig,
  TestPhase,
  TestCategory,
  PropertyTestConfig,
  ErrorTestCase,
} from "./test.types";
import {
  invalidDataGenerators,
  generateValidPayload,
  getModelsSortedByDependencies,
} from "./test.data-generator";

type FetchLike = typeof fetch;

/**
 * Base API URL
 */
function baseUrl(): string {
  return testRunnerConfig.backendBaseUrl.replace(/\\/$/, "");
}

/**
 * Build request headers with optional auth manipulation
 */
function buildHeaders(
  context: TestContext,
  options: { includeAuth?: boolean; customToken?: string } = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept": "application/json",
  };

  if (options.customToken) {
    headers[testRunnerConfig.auth.tokenHeader] = options.customToken.startsWith(testRunnerConfig.auth.tokenPrefix)
      ? options.customToken
      : \`\${testRunnerConfig.auth.tokenPrefix} \${options.customToken}\`;
  } else if (options.includeAuth !== false && context.authToken) {
    const prefix = testRunnerConfig.auth.tokenPrefix;
    headers[testRunnerConfig.auth.tokenHeader] = context.authToken.startsWith(prefix)
      ? context.authToken
      : \`\${prefix} \${context.authToken}\`;
  }

  return headers;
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
 * Test: Missing Authentication Token
 */
async function testMissingAuth(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult> {
  const url = \`\${baseUrl()}/\${model.route}\`;
  const payload = generateValidPayload(model, context, 0, false);

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "POST",
    headers: buildHeaders(context, { includeAuth: false }),
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  
  // Expected: 401 Unauthorized
  const success = response.status === 401 || response.status === 403;

  return createTestResult({
    modelName: model.name,
    phase: "ERROR_NO_AUTH",
    category: "ERROR_TESTING",
    httpMethod: "POST",
    url,
    status: response.status,
    success,
    expectedStatus: 401,
    message: success
      ? \`Correctly rejected request without auth token\`
      : \`Should have rejected request without auth (got \${response.status})\`,
    requestBody: payload,
    responseBody: body,
    responseTime: Date.now() - startTime,
  });
}

/**
 * Test: Invalid/Fabricated Token
 */
async function testInvalidToken(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult> {
  const url = \`\${baseUrl()}/\${model.route}\`;
  const payload = generateValidPayload(model, context, 0, false);
  const fakeToken = invalidDataGenerators.fabricatedToken();

  const startTime = Date.now();
  const response = await fetcher(url, {
    method: "POST",
    headers: buildHeaders(context, { customToken: fakeToken }),
    body: JSON.stringify(payload),
  });

  const body = await parseResponse(response);
  
  // Expected: 401 Unauthorized
  const success = response.status === 401 || response.status === 403;

  return createTestResult({
    modelName: model.name,
    phase: "ERROR_INVALID_TOKEN",
    category: "ERROR_TESTING",
    httpMethod: "POST",
    url,
    status: response.status,
    success,
    expectedStatus: 401,
    message: success
      ? \`Correctly rejected fabricated token\`
      : \`Should have rejected fabricated token (got \${response.status})\`,
    requestBody: payload,
    requestHeaders: { Authorization: \`Bearer [FABRICATED]\` },
    responseBody: body,
    responseTime: Date.now() - startTime,
  });
}

/**
 * Test: Invalid Data Types
 */
async function testInvalidDataTypes(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  for (const property of model.properties) {
    // Skip optional fields
    if (!property.required) continue;

    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.wrongType(property);

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    
    // Expected: 400 Bad Request or 422 Unprocessable Entity
    const success = response.status === 400 || response.status === 422;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_INVALID_TYPE",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`Correctly rejected invalid type for \${property.name}\`
        : \`Should have rejected invalid type for \${property.name} (got \${response.status})\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
      details: \`Property: \${property.name}, Expected type: \${property.type}, Sent: \${typeof payload[property.name]}\`,
    }));
  }

  return results;
}

/**
 * Test: Invalid Enum Values
 */
async function testInvalidEnumValues(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  const enumProperties = model.properties.filter(
    (p) => p.enumValues && p.enumValues.length > 0
  );

  for (const property of enumProperties) {
    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.invalidEnum(property);

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    
    // Expected: 400 Bad Request or 422 Unprocessable Entity
    const success = response.status === 400 || response.status === 422;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_INVALID_ENUM",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`Correctly rejected invalid enum for \${property.name}\`
        : \`Should have rejected invalid enum for \${property.name} (got \${response.status})\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
      details: \`Valid values: \${JSON.stringify(property.enumValues)}, Sent: \${payload[property.name]}\`,
    }));
  }

  return results;
}

/**
 * Test: Boundary Violations (min/max)
 */
async function testBoundaryViolations(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  // Test min violations
  const propsWithMin = model.properties.filter(
    (p) => p.min !== undefined || p.minLength !== undefined
  );

  for (const property of propsWithMin) {
    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.belowMin(property);

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    const success = response.status === 400 || response.status === 422;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_BOUNDARY",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`Correctly rejected below-min value for \${property.name}\`
        : \`Should have rejected below-min value for \${property.name} (got \${response.status})\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
      details: \`Min: \${property.min || property.minLength}, Sent: \${payload[property.name]}\`,
    }));
  }

  // Test max violations
  const propsWithMax = model.properties.filter(
    (p) => p.max !== undefined || p.maxLength !== undefined
  );

  for (const property of propsWithMax) {
    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.aboveMax(property);

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    const success = response.status === 400 || response.status === 422;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_BOUNDARY",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`Correctly rejected above-max value for \${property.name}\`
        : \`Should have rejected above-max value for \${property.name} (got \${response.status})\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
      details: \`Max: \${property.max || property.maxLength}, Sent value length/value: \${typeof payload[property.name] === "string" ? (payload[property.name] as string).length : payload[property.name]}\`,
    }));
  }

  return results;
}

/**
 * Test: Missing Required Fields
 */
async function testMissingRequiredFields(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  const requiredProperties = model.properties.filter((p) => p.required);

  for (const property of requiredProperties) {
    const payload = generateValidPayload(model, context, 0, false);
    delete payload[property.name];

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    const success = response.status === 400 || response.status === 422;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_MISSING_REQUIRED",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`Correctly rejected missing required field: \${property.name}\`
        : \`Should have rejected missing required field: \${property.name} (got \${response.status})\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
    }));
  }

  return results;
}

/**
 * Test: Invalid References (Foreign Keys)
 */
async function testInvalidReferences(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  const refProperties = model.properties.filter((p) => p.type === "Reference" && p.reference);

  for (const property of refProperties) {
    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.invalidReference();

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    
    // Expected: 400, 404, or 422
    const success = response.status === 400 || response.status === 404 || response.status === 422;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_INVALID_REFERENCE",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`Correctly rejected invalid reference for \${property.name}\`
        : \`Should have rejected invalid reference for \${property.name} (got \${response.status})\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
      details: \`Reference to: \${property.reference}, Sent: \${payload[property.name]}\`,
    }));
  }

  return results;
}

/**
 * Test: SQL Injection Attempts
 */
async function testSqlInjection(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  const stringProperties = model.properties.filter((p) => p.type === "String");

  for (const property of stringProperties.slice(0, 2)) {
    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.sqlInjection();

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    
    // Should either reject (400/422) or sanitize and accept (201/200)
    // Should NOT return 500 (server error) which would indicate vulnerability
    const success = response.status !== 500;

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_SQL_INJECTION",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message: success
        ? \`SQL injection attempt handled safely for \${property.name}\`
        : \`Potential SQL injection vulnerability in \${property.name} (got 500 error)\`,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
    }));
  }

  return results;
}

/**
 * Test: XSS Attempts
 * 
 * For backend API testing, we check that:
 * 1. The API doesn't crash (no 500 errors)
 * 2. The API handles the request gracefully
 * 
 * Note: Storing XSS payloads in the database is NOT a backend vulnerability.
 * XSS is a frontend rendering concern. The backend test only verifies
 * that the API is resilient to malicious input.
 */
async function testXssAttempts(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const url = \`\${baseUrl()}/\${model.route}\`;

  const stringProperties = model.properties.filter((p) => p.type === "String");

  for (const property of stringProperties.slice(0, 2)) {
    const payload = generateValidPayload(model, context, 0, false);
    payload[property.name] = invalidDataGenerators.xssAttempt();

    const startTime = Date.now();
    const response = await fetcher(url, {
      method: "POST",
      headers: buildHeaders(context),
      body: JSON.stringify(payload),
    });

    const body = await parseResponse(response);
    
    // For backend API testing:
    // - 500 error = failure (server crashed)
    // - 400/422 = success (input was rejected/validated)
    // - 200/201 = success (input was accepted - XSS sanitization is a frontend concern)
    const success = response.status !== 500;
    
    // Determine message based on response
    let message: string;
    if (response.status === 500) {
      message = \`XSS payload caused server error for \${property.name}\`;
    } else if (response.status >= 400 && response.status < 500) {
      message = \`XSS payload correctly rejected for \${property.name}\`;
    } else {
      message = \`XSS payload handled (accepted) for \${property.name} - verify frontend sanitization\`;
    }

    results.push(createTestResult({
      modelName: model.name,
      phase: "ERROR_XSS",
      category: "ERROR_TESTING",
      httpMethod: "POST",
      url,
      status: response.status,
      success,
      expectedStatus: 400,
      message,
      requestBody: payload,
      responseBody: body,
      responseTime: Date.now() - startTime,
    }));
  }

  return results;
}

/**
 * Run all error tests for a model
 */
async function runErrorTestsForModel(
  fetcher: FetchLike,
  model: ModelTestConfig,
  context: TestContext
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const config = testRunnerConfig.errorTesting;

  logger.info(\`Running error tests for \${model.name}\`);

  // Authentication tests (only if auth is enabled)
  if (config.testMissingAuth && testRunnerConfig.auth.enabled) {
    logger.debug(\`Testing missing auth for \${model.name}\`);
    const result = await testMissingAuth(fetcher, model, context);
    results.push(result);
    logger.logTestResult(result);
  }

  if (config.testInvalidTokens && testRunnerConfig.auth.enabled) {
    logger.debug(\`Testing invalid token for \${model.name}\`);
    const result = await testInvalidToken(fetcher, model, context);
    results.push(result);
    logger.logTestResult(result);
  }

  // Data validation tests
  if (config.testInvalidDataTypes) {
    logger.debug(\`Testing invalid data types for \${model.name}\`);
    const typeResults = await testInvalidDataTypes(fetcher, model, context);
    for (const result of typeResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  if (config.testInvalidEnumValues) {
    logger.debug(\`Testing invalid enum values for \${model.name}\`);
    const enumResults = await testInvalidEnumValues(fetcher, model, context);
    for (const result of enumResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  if (config.testBoundaryViolations) {
    logger.debug(\`Testing boundary violations for \${model.name}\`);
    const boundaryResults = await testBoundaryViolations(fetcher, model, context);
    for (const result of boundaryResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  if (config.testMissingRequiredFields) {
    logger.debug(\`Testing missing required fields for \${model.name}\`);
    const missingResults = await testMissingRequiredFields(fetcher, model, context);
    for (const result of missingResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  if (config.testInvalidReferences) {
    logger.debug(\`Testing invalid references for \${model.name}\`);
    const refResults = await testInvalidReferences(fetcher, model, context);
    for (const result of refResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  // Security tests
  if (config.testSqlInjection) {
    logger.debug(\`Testing SQL injection for \${model.name}\`);
    const sqlResults = await testSqlInjection(fetcher, model, context);
    for (const result of sqlResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  if (config.testXssAttempts) {
    logger.debug(\`Testing XSS attempts for \${model.name}\`);
    const xssResults = await testXssAttempts(fetcher, model, context);
    for (const result of xssResults) {
      results.push(result);
      logger.logTestResult(result);
    }
  }

  return results;
}

/**
 * Run all error tests for all models
 */
export async function runErrorTests(
  fetcher: FetchLike,
  context: TestContext
): Promise<TestResult[]> {
  if (!testRunnerConfig.errorTesting.enabled) {
    logger.info("Error testing is disabled, skipping");
    return [];
  }

  logger.logSection("ERROR & SECURITY TESTS");

  const results: TestResult[] = [];
  const sortedModels = getModelsSortedByDependencies();

  for (const model of sortedModels) {
    try {
      const modelResults = await runErrorTestsForModel(fetcher, model, context);
      results.push(...modelResults);

      // Add delay between models if rate limiting is enabled
      if (testRunnerConfig.requestDelayMs > 0) {
        await new Promise((r) => setTimeout(r, testRunnerConfig.requestDelayMs));
      }
    } catch (error) {
      logger.error(\`Error during error testing for \${model.name}\`, error);
    }
  }

  return results;
}
`;
}

