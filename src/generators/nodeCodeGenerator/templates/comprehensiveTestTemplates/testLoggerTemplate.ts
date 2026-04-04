/**
 * Test Logger Template
 * Generates a logger module for test execution with file and console output
 */

export function testLoggerTemplate(): string {
  return `// =============================================================
// Test Logger Module
// =============================================================
// Handles logging to console and file with formatted output
// =============================================================

import fs from "fs";
import path from "path";
import { TestResult, TestSummary, TestCategory, TestPhase } from "./test.types";
import { testRunnerConfig } from "./test.config";

type LogLevel = "info" | "success" | "warn" | "error" | "debug";

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: unknown;
}

class TestLogger {
  private logBuffer: LogEntry[] = [];
  private logStream: fs.WriteStream | null = null;
  private logFilePath: string;

  constructor() {
    this.logFilePath = testRunnerConfig.logFilePath;
    this.initializeLogFile();
  }

  private initializeLogFile(): void {
    if (!testRunnerConfig.writeLogFile) return;

    try {
      const logDir = path.dirname(this.logFilePath);
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      this.logStream = fs.createWriteStream(this.logFilePath, { flags: "w" });
      this.logStream.write(\`=== API Test Log - \${new Date().toISOString()} ===\\n\\n\`);
    } catch (error) {
      console.error("Failed to initialize log file:", error);
    }
  }

  private formatTimestamp(): string {
    return new Date().toISOString();
  }

  private colorize(text: string, level: LogLevel): string {
    const colors: Record<LogLevel, string> = {
      info: "\\x1b[36m",     // Cyan
      success: "\\x1b[32m",  // Green
      warn: "\\x1b[33m",     // Yellow
      error: "\\x1b[31m",    // Red
      debug: "\\x1b[35m",    // Magenta
    };
    const reset = "\\x1b[0m";
    return \`\${colors[level]}\${text}\${reset}\`;
  }

  private getLevelIcon(level: LogLevel): string {
    const icons: Record<LogLevel, string> = {
      info: "ℹ️ ",
      success: "✅",
      warn: "⚠️ ",
      error: "❌",
      debug: "🔍",
    };
    return icons[level];
  }

  private writeToFile(entry: LogEntry): void {
    if (!this.logStream) return;

    const line = \`[\${entry.timestamp}] [\${entry.level.toUpperCase()}] \${entry.message}\`;
    this.logStream.write(line + "\\n");
    
    if (entry.data) {
      this.logStream.write(\`  Data: \${JSON.stringify(entry.data, null, 2)}\\n\`);
    }
  }

  private log(level: LogLevel, message: string, data?: unknown): void {
    const entry: LogEntry = {
      timestamp: this.formatTimestamp(),
      level,
      message,
      data,
    };

    this.logBuffer.push(entry);
    this.writeToFile(entry);

    if (testRunnerConfig.verboseLogging || level === "error" || level === "warn") {
      const icon = this.getLevelIcon(level);
      const coloredMessage = this.colorize(message, level);
      console.log(\`\${icon} \${coloredMessage}\`);
      
      if (data && (testRunnerConfig.verboseLogging || level === "error")) {
        console.log("   ", data);
      }
    }
  }

  info(message: string, data?: unknown): void {
    this.log("info", message, data);
  }

  success(message: string, data?: unknown): void {
    this.log("success", message, data);
  }

  warn(message: string, data?: unknown): void {
    this.log("warn", message, data);
  }

  error(message: string, data?: unknown): void {
    this.log("error", message, data);
  }

  debug(message: string, data?: unknown): void {
    this.log("debug", message, data);
  }

  /**
   * Log a test result
   */
  logTestResult(result: TestResult): void {
    const level = result.success ? "success" : "error";
    const status = \`HTTP \${result.status}\`;
    const message = \`[\${result.phase}] \${result.modelName}: \${result.message} (\${status})\`;
    
    this.log(level, message, {
      url: result.url,
      expectedStatus: result.expectedStatus,
      responseTime: result.responseTime,
    });

    // Log request body if present
    if (result.requestBody && this.logStream) {
      this.logStream.write(\`  Request Body: \${JSON.stringify(result.requestBody, null, 2)}\\n\`);
    }

    // Log response body
    if (result.responseBody !== undefined && this.logStream) {
      this.logStream.write(\`  Response Body: \${JSON.stringify(result.responseBody, null, 2)}\\n\`);
    }

    if (!result.success && result.errors) {
      this.log("error", "  Error details:", result.errors);
    }
  }

  /**
   * Log section header
   */
  logSection(title: string): void {
    const separator = "=".repeat(60);
    console.log("\\n" + separator);
    console.log(\` \${title}\`);
    console.log(separator);

    if (this.logStream) {
      this.logStream.write(\`\\n\${separator}\\n\`);
      this.logStream.write(\` \${title}\\n\`);
      this.logStream.write(\`\${separator}\\n\`);
    }
  }

  /**
   * Log test summary
   */
  logSummary(summary: TestSummary): void {
    this.logSection("TEST SUMMARY");

    const passRate = summary.totalTests > 0 
      ? ((summary.passed / summary.totalTests) * 100).toFixed(2)
      : "0.00";

    console.log(\`
📊 Overall Results:
   Total Tests: \${summary.totalTests}
   ✅ Passed:   \${summary.passed}
   ❌ Failed:   \${summary.failed}
   ⏭️  Skipped:  \${summary.skipped}
   📈 Pass Rate: \${passRate}%
   ⏱️  Duration:  \${(summary.duration / 1000).toFixed(2)}s

📁 Results by Category:\`);

    for (const [category, stats] of Object.entries(summary.byCategory)) {
      console.log(\`   \${category}: \${stats.passed} passed, \${stats.failed} failed, \${stats.skipped} skipped\`);
    }

    console.log("\\n📦 Results by Model:");
    for (const [model, stats] of Object.entries(summary.byModel)) {
      console.log(\`   \${model}: \${stats.passed} passed, \${stats.failed} failed\`);
    }

    if (summary.failedTests.length > 0) {
      console.log("\\n❌ Failed Tests:");
      for (const failed of summary.failedTests) {
        console.log(\`   - [\${failed.phase}] \${failed.modelName}: \${failed.message}\`);
      }
    }

    // Write to file
    if (this.logStream) {
      this.logStream.write(\`\\nOverall Results:\\n\`);
      this.logStream.write(\`  Total Tests: \${summary.totalTests}\\n\`);
      this.logStream.write(\`  Passed: \${summary.passed}\\n\`);
      this.logStream.write(\`  Failed: \${summary.failed}\\n\`);
      this.logStream.write(\`  Skipped: \${summary.skipped}\\n\`);
      this.logStream.write(\`  Pass Rate: \${passRate}%\\n\`);
      this.logStream.write(\`  Duration: \${(summary.duration / 1000).toFixed(2)}s\\n\\n\`);

      this.logStream.write("Results by Category:\\n");
      for (const [category, stats] of Object.entries(summary.byCategory)) {
        this.logStream.write(\`  \${category}: \${stats.passed} passed, \${stats.failed} failed\\n\`);
      }

      if (summary.failedTests.length > 0) {
        this.logStream.write("\\nFailed Tests Details:\\n");
        this.logStream.write("=".repeat(60) + "\\n");
        for (const failed of summary.failedTests) {
          this.logStream.write(\`\\n[\${failed.phase}] \${failed.modelName}\\n\`);
          this.logStream.write(\`  URL: \${failed.httpMethod} \${failed.url}\\n\`);
          this.logStream.write(\`  Status: \${failed.status} (expected: \${failed.expectedStatus || "2xx"})\\n\`);
          this.logStream.write(\`  Message: \${failed.message}\\n\`);
          if (failed.requestBody) {
            this.logStream.write(\`  Request Body: \${JSON.stringify(failed.requestBody, null, 2)}\\n\`);
          }
          if (failed.responseBody !== undefined) {
            this.logStream.write(\`  Response Body: \${JSON.stringify(failed.responseBody, null, 2)}\\n\`);
          }
          if (failed.errors && failed.errors !== failed.responseBody) {
            this.logStream.write(\`  Errors: \${JSON.stringify(failed.errors, null, 2)}\\n\`);
          }
          this.logStream.write("-".repeat(40) + "\\n");
        }
      }
    }
  }

  /**
   * Write markdown report
   */
  writeMarkdownReport(summary: TestSummary, results: TestResult[]): void {
    if (!testRunnerConfig.writeMarkdownReport) return;

    const reportPath = testRunnerConfig.reportFilePath;
    const reportDir = path.dirname(reportPath);
    
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    const passRate = summary.totalTests > 0 
      ? ((summary.passed / summary.totalTests) * 100).toFixed(2)
      : "0.00";

    let markdown = \`# API Test Report

## Summary

| Metric | Value |
|--------|-------|
| Generated | \${new Date().toISOString()} |
| Total Tests | \${summary.totalTests} |
| Passed | \${summary.passed} |
| Failed | \${summary.failed} |
| Skipped | \${summary.skipped} |
| Pass Rate | \${passRate}% |
| Duration | \${(summary.duration / 1000).toFixed(2)}s |

## Results by Category

| Category | Passed | Failed | Skipped |
|----------|--------|--------|---------|
\`;

    for (const [category, stats] of Object.entries(summary.byCategory)) {
      markdown += \`| \${category} | \${stats.passed} | \${stats.failed} | \${stats.skipped} |\\n\`;
    }

    markdown += \`
## Results by Model

| Model | Passed | Failed | Skipped |
|-------|--------|--------|---------|
\`;

    for (const [model, stats] of Object.entries(summary.byModel)) {
      markdown += \`| \${model} | \${stats.passed} | \${stats.failed} | \${stats.skipped || 0} |\\n\`;
    }

    if (summary.failedTests.length > 0) {
      markdown += \`
## Failed Tests

\`;
      for (const failed of summary.failedTests) {
        markdown += \`### [\${failed.phase}] \${failed.modelName}

- **URL:** \${failed.httpMethod} \${failed.url}
- **Status:** \${failed.status} (expected: \${failed.expectedStatus || "2xx"})
- **Message:** \${failed.message}
\`;
        if (failed.requestBody) {
          markdown += \`
**Request:**
\\\`\\\`\\\`json
\${JSON.stringify(failed.requestBody, null, 2)}
\\\`\\\`\\\`
\`;
        }
        if (failed.responseBody !== undefined) {
          markdown += \`
**Response:**
\\\`\\\`\\\`json
\${JSON.stringify(failed.responseBody, null, 2)}
\\\`\\\`\\\`
\`;
        }
        if (failed.errors && failed.errors !== failed.responseBody) {
          markdown += \`
**Error:**
\\\`\\\`\\\`json
\${JSON.stringify(failed.errors, null, 2)}
\\\`\\\`\\\`
\`;
        }
        markdown += "\\n---\\n\\n";
      }
    }

    // Add detailed test results
    markdown += \`
## Detailed Test Results

\`;

    const groupedResults = new Map<string, TestResult[]>();
    for (const result of results) {
      const key = result.modelName === "__auth__" ? "Authentication" : result.modelName;
      if (!groupedResults.has(key)) {
        groupedResults.set(key, []);
      }
      groupedResults.get(key)!.push(result);
    }

    for (const [model, modelResults] of groupedResults) {
      markdown += \`### \${model}\\n\\n\`;
      
      for (const result of modelResults) {
        const statusIcon = result.success ? "✅" : "❌";
        const responseTime = result.responseTime ? \`\${result.responseTime}ms\` : "-";
        
        markdown += \`#### \${statusIcon} \${result.phase}\\n\\n\`;
        markdown += \`| Property | Value |\\n\`;
        markdown += \`|----------|-------|\\n\`;
        markdown += \`| URL | \${result.httpMethod} \${result.url} |\\n\`;
        markdown += \`| Status | \${result.status} |\\n\`;
        markdown += \`| Expected | \${result.expectedStatus || "2xx"} |\\n\`;
        markdown += \`| Response Time | \${responseTime} |\\n\`;
        markdown += \`| Result | \${result.success ? "PASSED" : "FAILED"} |\\n\\n\`;
        
        if (result.requestBody) {
          markdown += \`**Request Body:**\\n\`;
          markdown += \`\\\`\\\`\\\`json\\n\${JSON.stringify(result.requestBody, null, 2)}\\n\\\`\\\`\\\`\\n\\n\`;
        }
        
        if (result.responseBody !== undefined) {
          markdown += \`**Response Body:**\\n\`;
          markdown += \`\\\`\\\`\\\`json\\n\${JSON.stringify(result.responseBody, null, 2)}\\n\\\`\\\`\\\`\\n\\n\`;
        }
        
        markdown += \`---\\n\\n\`;
      }
    }

    fs.writeFileSync(reportPath, markdown, "utf8");
    this.success(\`Markdown report written to \${reportPath}\`);
  }

  /**
   * Close log streams
   */
  close(): void {
    if (this.logStream) {
      this.logStream.write(\`\\n=== Test Log End - \${new Date().toISOString()} ===\\n\`);
      this.logStream.end();
      this.logStream = null;
    }
  }
}

// Export singleton instance
export const logger = new TestLogger();
`;
}

