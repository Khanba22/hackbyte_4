import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

/**
 * Validates required metadata keys and throws error if missing
 */
const validateMetadata = (metaData: MetaDataInterface): void => {
  if (!metaData) {
    throw new Error('MetaData is required but was not provided');
  }
  
  // Check required fields
  if (metaData.authentication === undefined) {
    throw new Error('MetaData.authentication is required');
  }
  if (metaData.rateLimiterEnabled === undefined) {
    throw new Error('MetaData.rateLimiterEnabled is required');
  }
  if (metaData.corsEnabled === undefined) {
    throw new Error('MetaData.corsEnabled is required');
  }
  if (!metaData.databaseType) {
    throw new Error('MetaData.databaseType is required');
  }
};


export const loggerTemplate = `
import winston from "winston";

// Winston logger setup
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" }),
  ],
});
export default logger;
`

export const indexTemplate = (models: ModelInterface[], metaData: MetaDataInterface): string => {
  // Validate metadata
  validateMetadata(metaData);
  
  // Extract config with defaults
  const rateLimiterEnabled = metaData.rateLimiterEnabled ?? false;
  const rateLimiterConfig = metaData.rateLimiterConfig || {
    windowMs: 15 * 60 * 1000,
    maxRequests: 100,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: "Too many requests from this IP, please try again later",
  };
  
  const corsEnabled = metaData.corsEnabled ?? true;
  const corsConfig = metaData.corsConfig || {
    allowedOrigins: ['*'],
    allowCredentials: true,
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] as const,
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
  
  const authentication = metaData.authentication ?? false;
  
  return `import express from "express";
import logger from "./src/utils/logger";
${corsEnabled ? `import cors from "cors";` : ''}
import dotenv from "dotenv";
import helmet from "helmet";
import cookieParser from "cookie-parser";
${rateLimiterEnabled ? `import rateLimit from "express-rate-limit";` : ''}
import { registerRoutes } from "./src/routes/index";
import { errorMiddleware, notFoundHandler } from "./src/middlewares/errorMiddleware";
import { setupSwagger } from "./src/config/swagger";
${authentication ? `import authRoute from "@/src/routes/auth.routes";` : ""}

dotenv.config();



const app = express();

// Security & parsing middleware
app.use(helmet());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

${rateLimiterEnabled ? `// Rate limiting
app.use(
  rateLimit({
    windowMs: ${rateLimiterConfig.windowMs},
    max: ${rateLimiterConfig.max},
    standardHeaders: ${rateLimiterConfig.standardHeaders ?? true},
    legacyHeaders: ${rateLimiterConfig.legacyHeaders ?? false},
    message: "${rateLimiterConfig.message || "Too many requests from this IP, please try again later"}",
  })
);
` : '// Rate limiting disabled'}

${corsEnabled ? `// CORS configuration
app.use(
  cors({
    origin: ${corsConfig.allowedOrigins.length === 1 && corsConfig.allowedOrigins[0] === '*' 
      ? `process.env.CORS_ORIGIN || "*"` 
      : `[${corsConfig.allowedOrigins.map(o => `"${o}"`).join(', ')}]`},
    credentials: ${corsConfig.allowCredentials},
    methods: [${corsConfig.allowedMethods.map(m => `"${m}"`).join(', ')}],
    allowedHeaders: [${corsConfig.allowedHeaders.map(h => `"${h}"`).join(', ')}],
    ${corsConfig.maxAge !== undefined ? `maxAge: ${corsConfig.maxAge},` : ''}
    ${corsConfig.preflightContinue !== undefined ? `preflightContinue: ${corsConfig.preflightContinue},` : ''}
  })
);
` : '// CORS disabled'}

// Health check endpoint
app.get("/health", (req: express.Request, res: express.Response) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Setup Swagger documentation
setupSwagger(app);

${authentication ? `// Register Auth route
app.use("/api/auth", authRoute);
` : '// Authentication disabled'}

// Register all routes
registerRoutes(app);

// Default hello route
app.use("/", (req: express.Request, res: express.Response) => {
  res.status(200).json({
    message: "Hello World",
  });
});

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorMiddleware);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  logger.info(\`🚀 Server running on port \${PORT}\`);
  logger.info(\`📚 Swagger docs available at http://localhost:\${PORT}/api-docs\`);
  logger.info(\`📊 Database: ${metaData.databaseType}\`);
  ${authentication ? `logger.info(\`🔐 Authentication: enabled\`);` : `logger.info(\`🔐 Authentication: disabled\`);`}
  ${rateLimiterEnabled ? `logger.info(\`⏱️  Rate limiting: enabled\`);` : `logger.info(\`⏱️  Rate limiting: disabled\`);`}
  ${corsEnabled ? `logger.info(\`🌐 CORS: enabled\`);` : `logger.info(\`🌐 CORS: disabled\`);`}
  logger.info(\`Environment: \${process.env.NODE_ENV || 'development'}\`);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at:", promise, "reason:", reason);
});

export default app;
`;
}