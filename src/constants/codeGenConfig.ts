export const CODE_GEN_CONFIG = {
  enableLogging: false || process.env.ENVIRONMENT == 'DEV',
  batchSize: 3,
  outputDir: process.env.OUTPUT_DIR,
  rateLimitDelay: 2000,
  enableCRUDGeneration: true,
  enableFileGeneration: process.env.ENVIRONMENT == 'DEV',
  enableZipGeneration: true,
  enableAIPipeline: true,
  enableIndividualProcessing: false,

  // Enhanced AI Code Editor (uses structured edits instead of raw code blobs)
  // Set to true to use the new system with context requests and deterministic edits
  enableEnhancedEditor: true, // Enabled by default for advanced algorithm features
};
