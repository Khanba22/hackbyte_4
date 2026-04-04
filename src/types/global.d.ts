declare global {
  var logM: {
    // General log with auto-categorization
    // First param is message (colored), rest are data (white)
    log: (message: string, ...data: any[]) => void;
    
    // Explicit levels
    // First param is message (colored), rest are data (white)
    error: (message: string, ...data: any[]) => void;
    warn: (message: string, ...data: any[]) => void;
    success: (message: string, ...data: any[]) => void;
    info: (message: string, ...data: any[]) => void;
    debug: (message: string, ...data: any[]) => void;
    
    // Deprecated (backward compatibility)
    /** @deprecated Use warn() instead */
    warning: (message: string, ...data: any[]) => void;
    
    // Utility methods
    getCurrentLogFilePath: () => string;
    isFileLoggingEnabled: () => boolean;
    setServerLogging: (enabled: boolean) => void;
    flush: () => void; // Manually flush queued logs
    getQueueSize: () => number; // Get current queue size
  };
}

export {};
