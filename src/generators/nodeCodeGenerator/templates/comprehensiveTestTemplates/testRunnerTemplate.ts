/**
 * Main Test Runner Template
 * Generates the orchestrator that runs all test modules
 */

export function testRunnerTemplate(): string {
  return `// =============================================================
// Comprehensive API Test Runner
// =============================================================
// Main orchestrator that runs all test modules:
// - Authentication tests
// - Happy path CRUD tests
// - Error/Security tests
// - Cleanup phase
// =============================================================

import { testRunnerConfig } from "./test.config";
import { logger } from "./test.logger";
import {
  TestResult,
  TestSummary,
  TestContext,
  TestCategory,
} from "./test.types";
import { initializeFaker } from "./test.data-generator";
import { testAuthentication, runHappyPathTests } from "./test.expected-responses";
import { runErrorTests } from "./test.error-testing";
import { performCleanup, getCleanupSummary } from "./test.cleanup";

type FetchLike = typeof fetch;

let fetchImpl: FetchLike | null = null;

/**
 * Ensure fetch is available (Node.js or browser)
 */
async function ensureFetch(): Promise<FetchLike> {
  if (fetchImpl) {
    return fetchImpl;
  }

  if (typeof fetch !== "undefined") {
    fetchImpl = fetch;
    return fetchImpl;
  }

  const { default: nodeFetch } = await import("node-fetch");
  fetchImpl = nodeFetch as unknown as FetchLike;
  return fetchImpl!;
}

/**
 * Initialize test context
 */
function createTestContext(): TestContext {
  return {
    authToken: null,
    testUserId: null,
    testUserEmail: null,
    entityPool: new Map(),
    foreignKeyPool: new Map(),
    createdEntityIds: new Map(),
    results: [],
    startTime: new Date(),
  };
}

/**
 * Calculate test summary from results
 */
function calculateSummary(
  results: TestResult[],
  startTime: Date
): TestSummary {
  const endTime = new Date();
  const duration = endTime.getTime() - startTime.getTime();

  const passed = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;
  const skipped = 0; // We don't skip tests in this implementation

  // Group by category
  const byCategory: Record<TestCategory, { passed: number; failed: number; skipped: number }> = {
    AUTH: { passed: 0, failed: 0, skipped: 0 },
    HAPPY_PATH: { passed: 0, failed: 0, skipped: 0 },
    ERROR_TESTING: { passed: 0, failed: 0, skipped: 0 },
    CLEANUP: { passed: 0, failed: 0, skipped: 0 },
  };

  for (const result of results) {
    if (result.success) {
      byCategory[result.category].passed++;
    } else {
      byCategory[result.category].failed++;
    }
  }

  // Group by model
  const byModel: Record<string, { passed: number; failed: number; skipped: number }> = {};
  
  for (const result of results) {
    const modelKey = result.modelName === "__auth__" ? "Authentication" : result.modelName;
    
    if (!byModel[modelKey]) {
      byModel[modelKey] = { passed: 0, failed: 0, skipped: 0 };
    }

    if (result.success) {
      byModel[modelKey].passed++;
    } else {
      byModel[modelKey].failed++;
    }
  }

  // Get failed tests for report
  const failedTests = results.filter((r) => !r.success);

  return {
    totalTests: results.length,
    passed,
    failed,
    skipped,
    duration,
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    byCategory,
    byModel,
    failedTests,
  };
}

/**
 * Main test runner
 */
async function run(): Promise<void> {
  const startTime = new Date();
  
  console.log("\\n");
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║         COMPREHENSIVE API TEST RUNNER                       ║");
  console.log("║                                                             ║");
  console.log("║  Testing: Happy Path | Error Handling | Security           ║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  console.log("\\n");

  logger.info(\`Test run started at \${startTime.toISOString()}\`);
  logger.info(\`Target API: \${testRunnerConfig.backendBaseUrl}\`);
  logger.info(\`Authentication: \${testRunnerConfig.auth.enabled ? "Enabled" : "Disabled"}\`);
  logger.info(\`Error Testing: \${testRunnerConfig.errorTesting.enabled ? "Enabled" : "Disabled"}\`);
  logger.info(\`Cleanup: \${testRunnerConfig.cleanup.enabled ? "Enabled" : "Disabled"}\`);

  // Initialize
  const fetcher = await ensureFetch();
  const context = createTestContext();
  const allResults: TestResult[] = [];

  // Initialize faker with optional seed for reproducibility
  initializeFaker();

  try {
    // Phase 1: Authentication
    logger.logSection("PHASE 1: AUTHENTICATION");
    const authResults = await testAuthentication(fetcher, context);
    allResults.push(...authResults);
    context.results.push(...authResults);

    // Check if auth failed and we need it
    if (testRunnerConfig.auth.enabled && !context.authToken) {
      logger.error("Authentication failed - some tests may fail due to missing token");
      
      if (testRunnerConfig.stopOnFirstFailure) {
        throw new Error("Authentication failed and stopOnFirstFailure is enabled");
      }
    }

    // Phase 2: Happy Path Tests
    logger.logSection("PHASE 2: HAPPY PATH TESTS");
    const happyPathResults = await runHappyPathTests(fetcher, context);
    allResults.push(...happyPathResults);
    context.results.push(...happyPathResults);

    // Log cleanup summary before error tests
    const preSummary = getCleanupSummary(context);
    logger.info(\`Entities created so far: \${preSummary.totalEntitiesCreated}\`);

    // Phase 3: Error & Security Tests
    logger.logSection("PHASE 3: ERROR & SECURITY TESTS");
    const errorResults = await runErrorTests(fetcher, context);
    allResults.push(...errorResults);
    context.results.push(...errorResults);

    // Phase 4: Cleanup
    logger.logSection("PHASE 4: CLEANUP");
    const cleanupResults = await performCleanup(fetcher, context);
    allResults.push(...cleanupResults);
    context.results.push(...cleanupResults);

  } catch (error) {
    logger.error("Test execution failed with exception:", error);
    
    // Still try to cleanup even if tests failed
    if (testRunnerConfig.cleanup.enabled) {
      logger.warn("Attempting cleanup despite error...");
      try {
        const cleanupResults = await performCleanup(fetcher, context);
        allResults.push(...cleanupResults);
      } catch (cleanupError) {
        logger.error("Cleanup also failed:", cleanupError);
      }
    }
  }

  // Calculate and display summary
  const summary = calculateSummary(allResults, startTime);
  
  logger.logSummary(summary);
  logger.writeMarkdownReport(summary, allResults);
  
  // Close logger
  logger.close();

  // Exit with appropriate code
  if (summary.failed > 0) {
    console.log("\\n❌ Test run completed with failures\\n");
    process.exitCode = 1;
  } else {
    console.log("\\n✅ All tests passed!\\n");
    process.exitCode = 0;
  }
}

// Execute
run().catch((error) => {
  console.error("\\n💥 Test runner crashed:", error);
  process.exitCode = 1;
});
`;
}

