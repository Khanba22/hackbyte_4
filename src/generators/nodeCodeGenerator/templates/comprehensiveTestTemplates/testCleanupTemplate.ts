/**
 * Cleanup Module Template
 * Generates test data cleanup functionality
 */

export function testCleanupTemplate(): string {
  return `// =============================================================
// Cleanup Module - Test Data Cleanup
// =============================================================
// Cleans up only the test-created entities in reverse dependency order
// =============================================================

import { testRunnerConfig } from "./test.config";
import { logger } from "./test.logger";
import {
  TestResult,
  TestContext,
  ModelTestConfig,
  CleanupResult,
} from "./test.types";
import { getModelsSortedByDependencies } from "./test.data-generator";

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
function buildHeaders(context: TestContext): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept": "application/json",
  };

  if (context.authToken) {
    const prefix = testRunnerConfig.auth.tokenPrefix;
    headers[testRunnerConfig.auth.tokenHeader] = context.authToken.startsWith(prefix)
      ? context.authToken
      : \`\${prefix} \${context.authToken}\`;
  }

  return headers;
}

/**
 * Delete a single entity with retries
 */
async function deleteEntity(
  fetcher: FetchLike,
  model: ModelTestConfig,
  entityId: string | number,
  context: TestContext
): Promise<CleanupResult> {
  const url = \`\${baseUrl()}/\${model.route}/\${entityId}\`;
  const maxRetries = testRunnerConfig.cleanup.maxRetries;
  
  let lastError: string | undefined;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetcher(url, {
        method: "DELETE",
        headers: buildHeaders(context),
      });

      // 200, 204, or 404 all mean the entity is gone
      if (response.ok || response.status === 404) {
        return {
          modelName: model.name,
          entityId,
          success: true,
          retries: attempt - 1,
        };
      }

      lastError = \`HTTP \${response.status}\`;
      
      // Don't retry for 4xx errors (except 404 which we consider success)
      if (response.status >= 400 && response.status < 500 && response.status !== 404) {
        break;
      }

      // Wait before retry
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, testRunnerConfig.cleanup.cleanupDelayMs * attempt));
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, testRunnerConfig.cleanup.cleanupDelayMs * attempt));
      }
    }
  }

  return {
    modelName: model.name,
    entityId,
    success: false,
    error: lastError,
    retries: maxRetries,
  };
}

/**
 * Clean up test user if auth was used
 */
async function cleanupTestUser(
  fetcher: FetchLike,
  context: TestContext
): Promise<CleanupResult | null> {
  if (!testRunnerConfig.auth.enabled || !context.testUserId) {
    return null;
  }

  logger.info("Cleaning up test user account");

  // Try common user deletion endpoints
  const deleteEndpoints = [
    \`/users/\${context.testUserId}\`,
    \`/auth/user/\${context.testUserId}\`,
    \`/auth/users/\${context.testUserId}\`,
    \`/user/\${context.testUserId}\`,
  ];

  for (const endpoint of deleteEndpoints) {
    try {
      const response = await fetcher(baseUrl() + endpoint, {
        method: "DELETE",
        headers: buildHeaders(context),
      });

      if (response.ok || response.status === 404) {
        logger.success("Test user cleaned up successfully");
        return {
          modelName: "__auth__",
          entityId: context.testUserId,
          success: true,
          retries: 0,
        };
      }
    } catch {
      // Try next endpoint
    }
  }

  // Also try to delete by email if user ID didn't work
  if (context.testUserEmail) {
    try {
      const response = await fetcher(baseUrl() + "/auth/delete-account", {
        method: "POST",
        headers: buildHeaders(context),
        body: JSON.stringify({ email: context.testUserEmail }),
      });

      if (response.ok) {
        logger.success("Test user cleaned up via email");
        return {
          modelName: "__auth__",
          entityId: context.testUserEmail,
          success: true,
          retries: 0,
        };
      }
    } catch {
      // Ignore
    }
  }

  logger.warn("Could not cleanup test user - may need manual deletion");
  return {
    modelName: "__auth__",
    entityId: context.testUserId,
    success: false,
    error: "No deletion endpoint found",
    retries: 0,
  };
}

/**
 * Perform cleanup of all test-created entities
 */
export async function performCleanup(
  fetcher: FetchLike,
  context: TestContext
): Promise<TestResult[]> {
  if (!testRunnerConfig.cleanup.enabled) {
    logger.info("Cleanup is disabled, skipping");
    return [];
  }

  logger.logSection("CLEANUP PHASE");

  const results: TestResult[] = [];
  const cleanupResults: CleanupResult[] = [];

  // Get models in reverse dependency order for cleanup
  const sortedModels = getModelsSortedByDependencies();
  const reversedModels = [...sortedModels].reverse();

  logger.info(\`Cleaning up entities for \${reversedModels.length} models in reverse dependency order\`);

  // Cleanup entities in reverse order (dependent entities first)
  for (const model of reversedModels) {
    const key = model.name.toLowerCase();
    const createdIds = context.createdEntityIds.get(key);

    if (!createdIds || createdIds.length === 0) {
      logger.debug(\`No test entities to cleanup for \${model.name}\`);
      continue;
    }

    logger.info(\`Cleaning up \${createdIds.length} \${model.name} entities\`);

    // Process in reverse order (last created first)
    const idsToDelete = [...createdIds].reverse();

    for (const entityId of idsToDelete) {
      const result = await deleteEntity(fetcher, model, entityId, context);
      cleanupResults.push(result);

      const testResult: TestResult = {
        testId: \`CLEANUP_\${model.name}_\${entityId}_\${Date.now()}\`,
        modelName: model.name,
        phase: "CLEANUP",
        category: "CLEANUP",
        httpMethod: "DELETE",
        url: \`\${baseUrl()}/\${model.route}/\${entityId}\`,
        status: result.success ? 200 : 500,
        success: result.success,
        message: result.success
          ? \`Deleted \${model.name} entity \${entityId}\`
          : \`Failed to delete \${model.name} entity \${entityId}: \${result.error}\`,
        timestamp: new Date().toISOString(),
      };

      results.push(testResult);

      if (result.success) {
        logger.success(\`Deleted \${model.name} #\${entityId}\`);
      } else {
        logger.error(\`Failed to delete \${model.name} #\${entityId}\`, result.error);
      }

      // Small delay between deletes
      if (testRunnerConfig.cleanup.cleanupDelayMs > 0) {
        await new Promise((r) => setTimeout(r, testRunnerConfig.cleanup.cleanupDelayMs));
      }
    }

    // Clear from tracking
    context.createdEntityIds.delete(key);
    context.entityPool.delete(key);
    context.foreignKeyPool.delete(key);
  }

  // Cleanup test user last
  const userCleanupResult = await cleanupTestUser(fetcher, context);
  if (userCleanupResult) {
    results.push({
      testId: \`CLEANUP_auth_\${Date.now()}\`,
      modelName: "__auth__",
      phase: "CLEANUP",
      category: "CLEANUP",
      httpMethod: "DELETE",
      url: \`\${baseUrl()}/auth/user\`,
      status: userCleanupResult.success ? 200 : 500,
      success: userCleanupResult.success,
      message: userCleanupResult.success
        ? "Test user account cleaned up"
        : \`Failed to cleanup test user: \${userCleanupResult.error}\`,
      timestamp: new Date().toISOString(),
    });
  }

  // Summary
  const successCount = cleanupResults.filter((r) => r.success).length;
  const failCount = cleanupResults.filter((r) => !r.success).length;

  logger.info(\`Cleanup complete: \${successCount} succeeded, \${failCount} failed\`);

  if (failCount > 0) {
    logger.warn("Some entities could not be cleaned up:");
    for (const result of cleanupResults.filter((r) => !r.success)) {
      logger.warn(\`  - \${result.modelName} #\${result.entityId}: \${result.error}\`);
    }
  }

  return results;
}

/**
 * Get cleanup status summary
 */
export function getCleanupSummary(context: TestContext): {
  totalEntitiesCreated: number;
  entitiesPendingCleanup: number;
  byModel: Record<string, number>;
} {
  const byModel: Record<string, number> = {};
  let total = 0;

  for (const [model, ids] of context.createdEntityIds) {
    byModel[model] = ids.length;
    total += ids.length;
  }

  return {
    totalEntitiesCreated: total,
    entitiesPendingCleanup: total,
    byModel,
  };
}
`;
}

