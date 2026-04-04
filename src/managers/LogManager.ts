import { CODE_GEN_CONFIG } from '@/constants/codeGenConfig';
import * as fs from 'fs';
import * as path from 'path';

export type LogLevel = 'success' | 'info' | 'warning' | 'error' | 'debug';

export interface LogConfig {
  enableColors: boolean;
  enableFileInfo: boolean;
  enableTimestamp: boolean;
  enableFileLogging: boolean;
  enableServerLogging: boolean;
  logLevel: LogLevel[];
}

interface QueuedLog {
  level: LogLevel;
  message: any;
  data: any[];
  caller: ReturnType<LogManager['getCallerInfo']>;
  timestamp: number;
}

class LogManager {
  private static instance: LogManager;
  private config: LogConfig;
  private colors: Record<LogLevel, string>;
  private emojis: Record<LogLevel, string>;

  // Queue-based batching system
  private logQueue: QueuedLog[] = [];
  private flushTimer: NodeJS.Timeout | null = null;
  private currentFunctionContext: string | null = null;
  private readonly FLUSH_INTERVAL = 2000; // 2 seconds

  // Keyword categories for automatic log level detection
  private readonly successKeywords = [
    "success", "completed", "✅", "created", "generated", "saved", "updated",
    "connected", "passed", "validated", "merged", "written", "finished", "done"
  ];

 

  private readonly warningKeywords = [
    "warning", "warn", "⚠️", "missing", "empty", "skipped", "fallback",
    "deprecated", "incomplete", "failed to find", "not found", "retrying"
  ];

  private readonly errorKeywords = [
    "error", "failed", "❌", "exception", "crash", "invalid", "unable",
    "cannot", "rejected", "timeout", "denied", "forbidden", "critical"
  ];

  private readonly debugKeywords = [
    "debug", "🔍", "trace", "inspect", "details", "metadata", "state",
    "snapshot", "dump", "variable", "stack", "memory"
  ];

  private constructor() {
    this.config = {
      enableColors: true,
      enableFileInfo: true,
      enableTimestamp: false, // Disabled by default for cleaner output
      enableFileLogging: CODE_GEN_CONFIG.enableFileGeneration,
      enableServerLogging: false, // Disabled by default
      logLevel: ['success', 'info', 'warning', 'error', 'debug']
    };

    // Browser/terminal colors using hex codes
    this.colors = {
      error: '\x1b[38;2;255;74;74m',     // #FF4A4A - Bold Red
      success: '\x1b[38;2;74;255;106m',  // #4AFF6A - Neon Mint
      warning: '\x1b[38;2;255;230;81m',  // #FFE651 - Golden Pop
      info: '\x1b[38;2;74;156;255m',     // #4A9CFF - Electric Blue
      debug: '\x1b[38;2;181;74;255m'     // #B54AFF - Vivid Purple
    };

    // Emoji indicators for file logs (visual consistency)
    this.emojis = {
      error: '🔴',
      success: '🟢',
      warning: '🟡',
      info: '🔵',
      debug: '🟣'
    };
  }

  public static getInstance(): LogManager {
    if (!LogManager.instance) {
      LogManager.instance = new LogManager();
    }
    return LogManager.instance;
  }

  /**
   * Destructor to clean up timers
   */
  public destroy(): void {
    this.flushQueue();
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  }

  public configure(config: Partial<LogConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get caller information from stack trace with function name
   * Skips through wrapper methods to find the actual calling code
   */
  private getCallerInfo() {
    const stack = new Error().stack?.split("\n") ?? [];
    // stack[0] = Error
    // stack[1] = this.getCallerInfo
    // stack[2] = this.logWithLevel
    // stack[3] = this.log / this.error / this.warn / etc (wrapper method)
    // stack[4] = actual caller (the code that called logM.log/error/warn)
    let callerLine = stack[4] ?? stack[3] ?? "";
    
    // If the caller is still within LogManager, try going one level deeper
    if (callerLine.includes('LogManager')) {
      callerLine = stack[5] ?? callerLine;
    }

    // Extract function name (works for both browser and Node)
    // Formats: "at functionName (" or "at Object.functionName (" or "at ClassName.methodName ("
    const functionMatch = callerLine.match(/at\s+(?:([^\s]+)\s+\(|async\s+([^\s]+)\s+\()/);
    let functionName = functionMatch ? (functionMatch[1] || functionMatch[2]) : "anonymous";
    
    // Clean up function name (remove Object., Module., etc.)
    functionName = functionName
      .replace(/^Object\./, '')
      .replace(/^Module\./, '')
      .replace(/^exports\./, '')
      .replace(/^LogManager\./, '');

    // Extract file, line, col (browser + Node compatible)
    const fileMatch = callerLine.match(/(?:\()?(.*?):(\d+):(\d+)(?:\))?$/);
    if (fileMatch) {
      const [, file, lineNum, col] = fileMatch;
      const shortFile = this.cleanFilePath(file);
      return { 
        file: shortFile, 
        line: lineNum, 
        column: col,
        functionName 
      };
    }

    return { 
      file: "unknown", 
      line: "?", 
      column: "?",
      functionName 
    };
  }

  /**
   * Clean up file path to remove .next/server prefix and shorten
   * Maps compiled stack traces back to real source files
   */
  private cleanFilePath(filePath: string): string {
    let cleanPath = filePath;
    
    // Remove absolute path (works cross-platform)
    if (typeof process !== 'undefined' && process.cwd) {
      cleanPath = cleanPath.replace(process.cwd(), '');
    }
    
    // Remove .next build output paths and map back to source
    cleanPath = cleanPath
      .replace(/.*\.next[\\\/]server[\\\/]/, '')
      .replace(/.*\.next[\\\/]/, '')
      .replace(/^.*?src[\\\/]/, 'src/')
      .replace(/^.*?pages[\\\/]/, 'pages/')
      .replace(/^.*?app[\\\/]/, 'app/')
      .replace(/\.js$/, '.ts')
      .replace(/\.jsx$/, '.tsx')
      .replace(/\\/g, '/');
    
    // Remove leading slash/backslash
    cleanPath = cleanPath.replace(/^[\\\/]/, '');
    
    // Shorten path to last 2-3 segments for readability
    const segments = cleanPath.split('/');
    if (segments.length > 3) {
      cleanPath = segments.slice(-3).join('/');
    }
    
    return cleanPath;
  }

  /**
   * Detect log level based on message keywords
   */
  private detectLogLevel(message: any): LogLevel {
    // Convert message to string for keyword detection
    const messageStr = typeof message === 'string' 
      ? message 
      : JSON.stringify(message);
    const lowerMessage = messageStr.toLowerCase();

    if (this.errorKeywords.some(keyword => lowerMessage.includes(keyword.toLowerCase()))) {
      return 'error';
    }
    if (this.successKeywords.some(keyword => lowerMessage.includes(keyword.toLowerCase()))) {
      return 'success';
    }
    if (this.warningKeywords.some(keyword => lowerMessage.includes(keyword.toLowerCase()))) {
      return 'warning';
    }
    if (this.debugKeywords.some(keyword => lowerMessage.includes(keyword.toLowerCase()))) {
      return 'debug';
    }
    
    // Default to info
    return 'info';
  }

  /**
   * Get log file path for today (DEV ONLY)
   */
  private getLogFilePath(): string {
    // Only create log directory in DEV environment
    if (!this.isDevEnvironment()) {
      return ''; // Return empty string if not DEV
    }

    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    const dateString = `${day}-${month}-${year}`;
    
    const baseDir = process.env.LOG_DIR || process.cwd();
    const logsDir = path.join(baseDir, 'logs');
    
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    
    return path.join(logsDir, `logs-${dateString}.log`);
  }

  /**
   * Check if we're in development environment
   * Only checks ENVIRONMENT variable, not NODE_ENV (which Next.js sets automatically)
   */
  private isDevEnvironment(): boolean {
    return process.env.ENVIRONMENT === 'DEV';
  }

  /**
   * Write log to file with visual separators (DEV ONLY)
   */
  private writeToFile(formattedMessage: string): void {
    if (!this.config.enableFileLogging) {
      return;
    }

    // Only write logs in DEV environment
    if (!this.isDevEnvironment()) {
      return;
    }

    try {
      const logFilePath = this.getLogFilePath();
      // Add newline after each log entry for better readability
      fs.appendFileSync(logFilePath, `${formattedMessage}\n\n`, 'utf8');
    } catch (error) {
      // Silently fail to avoid breaking the application
      console.error('Failed to write to log file:', error);
    }
  }

  /**
   * Send log to server endpoint (optional, for remote logging)
   */
  private async sendToServer(level: LogLevel, message: any, args: any[], caller: any): Promise<void> {
    if (!this.config.enableServerLogging) {
      return;
    }

    try {
      // Only send logs from browser/client side
      if (typeof window !== 'undefined') {
        await fetch('/api/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            level,
            message,
            args,
            caller,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent
          })
        });
      }
    } catch (error) {
      // Silently fail - don't break the app for logging issues
    }
  }

  /**
   * Format arguments for display
   */
  private formatArgs(args: any[]): string {
    if (args.length === 0) return '';
    
    return args.map(arg => {
      if (typeof arg === 'object') {
        return JSON.stringify(arg, null, 2);
      }
      return String(arg);
    }).join(' ');
  }

  /**
   * Check if log level should be logged
   */
  private shouldLog(level: LogLevel): boolean {
    return this.config.logLevel.includes(level);
  }

  /**
   * Core logging method with file/line tracking, function name, and data
   * Uses queue-based batching to group logs from the same function
   * @param level - Log level (error, success, warning, info, debug)
   * @param args - Arguments where first arg is the message (can be any type), rest are additional data
   */
  private logWithLevel(level: LogLevel, ...args: any[]): void {
    if (!this.shouldLog(level)) {
      return;
    }

    // Extract message and data from args
    const [message, ...data] = args;

    const caller = this.getCallerInfo();
    // Use only file and function name for context (not line number)
    // This allows logs from different lines in the same function to be batched together
    const functionContext = `${caller.file}:${caller.functionName}`;
    
    // Check if function context changed - if so, flush the queue first
    if (this.currentFunctionContext && this.currentFunctionContext !== functionContext) {
      this.flushQueue();
    }
    
    // Update current context
    this.currentFunctionContext = functionContext;
    
    // Add log to queue
    this.logQueue.push({
      level,
      message,
      data,
      caller,
      timestamp: Date.now(),
    });
    
    // Reset the flush timer
    this.resetFlushTimer();
  }

  /**
   * Reset the flush timer to trigger after FLUSH_INTERVAL
   */
  private resetFlushTimer(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    
    this.flushTimer = setTimeout(() => {
      this.flushQueue();
    }, this.FLUSH_INTERVAL);
  }

  /**
   * Flush the queue and print all batched logs
   */
  private flushQueue(): void {
    if (this.logQueue.length === 0) {
      return;
    }

    // Group logs by level (in order of appearance)
    const logsByLevel: Map<LogLevel, QueuedLog[]> = new Map();
    for (const log of this.logQueue) {
      if (!logsByLevel.has(log.level)) {
        logsByLevel.set(log.level, []);
      }
      logsByLevel.get(log.level)!.push(log);
    }

    // Use the first log's caller info for the header
    const firstLog = this.logQueue[0];
    const caller = firstLog.caller;
    const reset = '\x1b[0m';

    // Build header once
    const header = this.config.enableFileInfo 
      ? `[${caller.file}:${caller.line}] - ${caller.functionName}`
      : '';

    // Print grouped logs by level
    logsByLevel.forEach((logs, level) => {
      const color = this.colors[level];
      
      // Console output
      if (this.config.enableColors) {
        // Print header once in the level's color
        console.log(`${color}${header}${reset}`);
        
        // Print all messages and data for this level
        logs.forEach(log => {
          // Format message based on type
          const formattedMessage = typeof log.message === 'object' 
            ? JSON.stringify(log.message, null, 2)
            : String(log.message);
          console.log(`${color}${formattedMessage}${reset}`);
          if (log.data.length > 0) {
            console.log(...log.data);
          }
        });
      } else {
        console.log(header);
        logs.forEach(log => {
          const formattedMessage = typeof log.message === 'object' 
            ? JSON.stringify(log.message, null, 2)
            : String(log.message);
          console.log(formattedMessage);
          if (log.data.length > 0) {
            console.log(...log.data);
          }
        });
      }

      // Write to file (each level gets its own file entry with header)
      logs.forEach(log => {
        const timestamp = new Date(log.timestamp).toISOString();
        const emoji = this.emojis[level];
        const tag = level.toUpperCase();
        const formattedData = this.formatArgs(log.data);
        const formattedMessage = typeof log.message === 'object' 
          ? JSON.stringify(log.message, null, 2)
          : String(log.message);
        const fileMessage = `${color}${emoji} [${timestamp}] [${tag}] ${header}\n${formattedMessage}${reset}${formattedData ? '\n' + formattedData : ''}`;
        this.writeToFile(fileMessage);
        
        // Send to server
        this.sendToServer(level, log.message, log.data, caller).catch(() => {
          // Silently fail
        });
      });
    });

    // Clear the queue and context
    this.logQueue = [];
    this.currentFunctionContext = null;
    
    // Clear the timer
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * General log - automatically detects level based on keywords
   * @param args - First arg is the message (any type), rest are additional data
   * @example logM.log('Processing user', { userId: 123 }, { email: 'user@example.com' })
   * @example logM.log({ status: 'success', data: [1,2,3] })
   */
  public log(...args: any[]): void {
    const [message] = args;
    const level = this.detectLogLevel(message);
    this.logWithLevel(level, ...args);
  }

  /**
   * Error log - explicit error level
   * @param args - First arg is the message (any type), rest are additional data
   * @example logM.error('Database connection failed', { error: err, retries: 3 })
   * @example logM.error({ error: 'Failed', code: 500 })
   */
  public error(...args: any[]): void {
    this.logWithLevel('error', ...args);
  }

  /**
   * Warning log - explicit warning level
   * @param args - First arg is the message (any type), rest are additional data
   * @example logM.warn('Missing optional field', { field: 'avatar', userId: 123 })
   * @example logM.warn({ warning: 'deprecated', field: 'oldMethod' })
   */
  public warn(...args: any[]): void {
    this.logWithLevel('warning', ...args);
  }

  /**
   * Success log - explicit success level
   * @param args - First arg is the message (any type), rest are additional data
   * @example logM.success('User created successfully', { userId: 123, timestamp: Date.now() })
   * @example logM.success({ status: 'success', userId: 123 })
   */
  public success(...args: any[]): void {
    this.logWithLevel('success', ...args);
  }

  /**
   * Info log - explicit info level
   * @param args - First arg is the message (any type), rest are additional data
   * @example logM.info('Processing request', { method: 'POST', endpoint: '/api/users' })
   * @example logM.info({ info: 'processing', count: 42 })
   */
  public info(...args: any[]): void {
    this.logWithLevel('info', ...args);
  }

  /**
   * Debug log - explicit debug level
   * @param args - First arg is the message (any type), rest are additional data
   * @example logM.debug('State snapshot', { nodes: [], edges: [], count: 0 })
   * @example logM.debug({ debug: 'state', snapshot: {...} })
   */
  public debug(...args: any[]): void {
    this.logWithLevel('debug', ...args);
  }

  /**
   * @deprecated Use warn() instead
   */
  public warning(...args: any[]): void {
    this.warn(...args);
  }

  /**
   * Get the current log file path
   */
  public getCurrentLogFilePath(): string {
    return this.getLogFilePath();
  }

  /**
   * Check if file logging is enabled
   */
  public isFileLoggingEnabled(): boolean {
    return this.config.enableFileLogging;
  }


  /**
   * Enable/disable server logging
   */
  public setServerLogging(enabled: boolean): void {
    this.config.enableServerLogging = enabled;
  }

  /**
   * Manually flush the queue (useful before process exit)
   */
  public flush(): void {
    this.flushQueue();
  }

  /**
   * Get queue size (for debugging)
   */
  public getQueueSize(): number {
    return this.logQueue.length;
  }
}

// Export singleton instance
export const logM = LogManager.getInstance();
export default logM;
