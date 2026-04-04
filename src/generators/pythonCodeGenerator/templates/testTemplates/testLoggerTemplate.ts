/**
 * Python Test Logger Template
 * Generates a logger module for test execution with file and console output
 */

export function pythonTestLoggerTemplate(): string {
    return `# =============================================================
# Test Logger Module
# =============================================================
# Handles logging to console and file with formatted output
# =============================================================

import os
import json
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional
from dataclasses import dataclass, field

from test_config import config


@dataclass
class LogEntry:
    """Log entry structure"""
    timestamp: str
    level: str
    message: str
    data: Optional[Any] = None


class TestLogger:
    """Logger for test execution with file and console output"""

    COLORS = {
        "info": "\\033[36m",      # Cyan
        "success": "\\033[32m",   # Green
        "warn": "\\033[33m",      # Yellow
        "error": "\\033[31m",     # Red
        "debug": "\\033[35m",     # Magenta
        "reset": "\\033[0m",
    }

    ICONS = {
        "info": "ℹ️ ",
        "success": "✅",
        "warn": "⚠️ ",
        "error": "❌",
        "debug": "🔍",
    }

    def __init__(self):
        self.log_buffer: List[LogEntry] = []
        self.log_file = None
        self._initialize_log_file()

    def _initialize_log_file(self) -> None:
        """Initialize log file for writing"""
        if not config.write_log_file:
            return

        try:
            log_path = Path(config.log_file_path)
            log_path.parent.mkdir(parents=True, exist_ok=True)
            self.log_file = open(log_path, "w", encoding="utf-8")
            self.log_file.write(f"=== API Test Log - {datetime.now().isoformat()} ===\\n\\n")
        except Exception as e:
            print(f"Failed to initialize log file: {e}")

    def _format_timestamp(self) -> str:
        """Get formatted timestamp"""
        return datetime.now().isoformat()

    def _colorize(self, text: str, level: str) -> str:
        """Apply color to text for console output"""
        color = self.COLORS.get(level, "")
        reset = self.COLORS["reset"]
        return f"{color}{text}{reset}"

    def _write_to_file(self, entry: LogEntry) -> None:
        """Write log entry to file"""
        if not self.log_file:
            return

        line = f"[{entry.timestamp}] [{entry.level.upper()}] {entry.message}"
        self.log_file.write(f"{line}\\n")

        if entry.data:
            self.log_file.write(f"  Data: {json.dumps(entry.data, indent=2, default=str)}\\n")
        
        self.log_file.flush()

    def _log(self, level: str, message: str, data: Any = None) -> None:
        """Internal log method"""
        entry = LogEntry(
            timestamp=self._format_timestamp(),
            level=level,
            message=message,
            data=data
        )

        self.log_buffer.append(entry)
        self._write_to_file(entry)

        if config.verbose_logging or level in ("error", "warn"):
            icon = self.ICONS.get(level, "")
            colored_message = self._colorize(message, level)
            print(f"{icon} {colored_message}")

            if data and (config.verbose_logging or level == "error"):
                print(f"    {data}")

    def info(self, message: str, data: Any = None) -> None:
        """Log info message"""
        self._log("info", message, data)

    def success(self, message: str, data: Any = None) -> None:
        """Log success message"""
        self._log("success", message, data)

    def warn(self, message: str, data: Any = None) -> None:
        """Log warning message"""
        self._log("warn", message, data)

    def error(self, message: str, data: Any = None) -> None:
        """Log error message"""
        self._log("error", message, data)

    def debug(self, message: str, data: Any = None) -> None:
        """Log debug message"""
        self._log("debug", message, data)

    def log_test_result(self, result: Dict[str, Any]) -> None:
        """Log a test result"""
        level = "success" if result.get("success") else "error"
        status = f"HTTP {result.get('status')}"
        message = f"[{result.get('phase')}] {result.get('model_name')}: {result.get('message')} ({status})"

        self._log(level, message, {
            "url": result.get("url"),
            "expected_status": result.get("expected_status"),
            "response_time": result.get("response_time"),
        })

        if self.log_file:
            if result.get("request_body"):
                self.log_file.write(f"  Request Body: {json.dumps(result['request_body'], indent=2, default=str)}\\n")
            if result.get("response_body") is not None:
                self.log_file.write(f"  Response Body: {json.dumps(result['response_body'], indent=2, default=str)}\\n")
            self.log_file.flush()

        if not result.get("success") and result.get("errors"):
            self._log("error", "  Error details:", result["errors"])

    def log_section(self, title: str) -> None:
        """Log a section header"""
        separator = "=" * 60
        print(f"\\n{separator}")
        print(f" {title}")
        print(separator)

        if self.log_file:
            self.log_file.write(f"\\n{separator}\\n")
            self.log_file.write(f" {title}\\n")
            self.log_file.write(f"{separator}\\n")
            self.log_file.flush()

    def log_summary(self, summary: Dict[str, Any]) -> None:
        """Log test summary"""
        self.log_section("TEST SUMMARY")

        total = summary.get("total_tests", 0)
        passed = summary.get("passed", 0)
        pass_rate = f"{(passed / total * 100):.2f}" if total > 0 else "0.00"

        summary_text = f"""
📊 Overall Results:
   Total Tests: {total}
   ✅ Passed:   {passed}
   ❌ Failed:   {summary.get('failed', 0)}
   ⏭️  Skipped:  {summary.get('skipped', 0)}
   📈 Pass Rate: {pass_rate}%
   ⏱️  Duration:  {summary.get('duration', 0) / 1000:.2f}s

📁 Results by Category:"""

        print(summary_text)

        for category, stats in summary.get("by_category", {}).items():
            print(f"   {category}: {stats['passed']} passed, {stats['failed']} failed, {stats.get('skipped', 0)} skipped")

        print("\\n📦 Results by Model:")
        for model, stats in summary.get("by_model", {}).items():
            print(f"   {model}: {stats['passed']} passed, {stats['failed']} failed")

        failed_tests = summary.get("failed_tests", [])
        if failed_tests:
            print("\\n❌ Failed Tests:")
            for failed in failed_tests:
                print(f"   - [{failed['phase']}] {failed['model_name']}: {failed['message']}")

        # Write to file
        if self.log_file:
            self.log_file.write(f"\\nOverall Results:\\n")
            self.log_file.write(f"  Total Tests: {total}\\n")
            self.log_file.write(f"  Passed: {passed}\\n")
            self.log_file.write(f"  Failed: {summary.get('failed', 0)}\\n")
            self.log_file.write(f"  Skipped: {summary.get('skipped', 0)}\\n")
            self.log_file.write(f"  Pass Rate: {pass_rate}%\\n")
            self.log_file.write(f"  Duration: {summary.get('duration', 0) / 1000:.2f}s\\n\\n")

            self.log_file.write("Results by Category:\\n")
            for category, stats in summary.get("by_category", {}).items():
                self.log_file.write(f"  {category}: {stats['passed']} passed, {stats['failed']} failed\\n")

            if failed_tests:
                self.log_file.write("\\nFailed Tests Details:\\n")
                self.log_file.write("=" * 60 + "\\n")
                for failed in failed_tests:
                    self.log_file.write(f"\\n[{failed['phase']}] {failed['model_name']}\\n")
                    self.log_file.write(f"  URL: {failed['http_method']} {failed['url']}\\n")
                    self.log_file.write(f"  Status: {failed['status']} (expected: {failed.get('expected_status', '2xx')})\\n")
                    self.log_file.write(f"  Message: {failed['message']}\\n")
                    if failed.get("request_body"):
                        self.log_file.write(f"  Request Body: {json.dumps(failed['request_body'], indent=2, default=str)}\\n")
                    if failed.get("response_body") is not None:
                        self.log_file.write(f"  Response Body: {json.dumps(failed['response_body'], indent=2, default=str)}\\n")
                    self.log_file.write("-" * 40 + "\\n")
            
            self.log_file.flush()

    def write_markdown_report(self, summary: Dict[str, Any], results: List[Dict[str, Any]]) -> None:
        """Write markdown report"""
        if not config.write_markdown_report:
            return

        report_path = Path(config.report_file_path)
        report_path.parent.mkdir(parents=True, exist_ok=True)

        total = summary.get("total_tests", 0)
        passed = summary.get("passed", 0)
        pass_rate = f"{(passed / total * 100):.2f}" if total > 0 else "0.00"

        markdown = f"""# API Test Report

## Summary

| Metric | Value |
|--------|-------|
| Generated | {datetime.now().isoformat()} |
| Total Tests | {total} |
| Passed | {passed} |
| Failed | {summary.get('failed', 0)} |
| Skipped | {summary.get('skipped', 0)} |
| Pass Rate | {pass_rate}% |
| Duration | {summary.get('duration', 0) / 1000:.2f}s |

## Results by Category

| Category | Passed | Failed | Skipped |
|----------|--------|--------|---------|
"""

        for category, stats in summary.get("by_category", {}).items():
            markdown += f"| {category} | {stats['passed']} | {stats['failed']} | {stats.get('skipped', 0)} |\\n"

        markdown += """
## Results by Model

| Model | Passed | Failed | Skipped |
|-------|--------|--------|---------|
"""

        for model, stats in summary.get("by_model", {}).items():
            markdown += f"| {model} | {stats['passed']} | {stats['failed']} | {stats.get('skipped', 0)} |\\n"

        failed_tests = summary.get("failed_tests", [])
        if failed_tests:
            markdown += "\\n## Failed Tests\\n\\n"
            for failed in failed_tests:
                markdown += f"""### [{failed['phase']}] {failed['model_name']}

- **URL:** {failed['http_method']} {failed['url']}
- **Status:** {failed['status']} (expected: {failed.get('expected_status', '2xx')})
- **Message:** {failed['message']}
"""
                if failed.get("request_body"):
                    markdown += f"""
**Request:**
\`\`\`json
{json.dumps(failed['request_body'], indent=2, default=str)}
\`\`\`
"""
                if failed.get("response_body") is not None:
                    markdown += f"""
**Response:**
\`\`\`json
{json.dumps(failed['response_body'], indent=2, default=str)}
\`\`\`
"""
                markdown += "\\n---\\n\\n"

        with open(report_path, "w", encoding="utf-8") as f:
            f.write(markdown)

        self.success(f"Markdown report written to {report_path}")

    def close(self) -> None:
        """Close log streams"""
        if self.log_file:
            self.log_file.write(f"\\n=== Test Log End - {datetime.now().isoformat()} ===\\n")
            self.log_file.close()
            self.log_file = None


# Global logger instance
logger = TestLogger()
`;
}

