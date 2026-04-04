import { MongoDBModel } from "../interfaces/MongoDBModel";
import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
import { sanitizeName } from "../../../utils/sanitizeName";

const generateIndexFile = (MongoDBModels: MongoDBModel[], metaData?: MetaDataInterface): string => {
  const res = `
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { createAuthMiddleware } from './src/middlewares/auth.middleware';
import path from 'path';
import fs from 'fs';
import winston from 'winston';

${MongoDBModels.map((model) => {
  const sanitizedModelName = sanitizeName(model.name);
  return `import ${sanitizedModelName}Routes from './src/routes/${sanitizedModelName}';`;
}).join("\n")}

dotenv.config();

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

const app = express();

app.use(helmet());
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many requests from this IP, please try again later'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

const { sessionMiddleware } = createAuthMiddleware({
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  sessionDuration: parseInt(process.env.SESSION_DURATION || '86400000'),
});
app.use(sessionMiddleware);

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

${MongoDBModels.map((model) => {
  const sanitizedModelName = sanitizeName(model.name);
  return `app.use('/${sanitizedModelName.toLowerCase()}', ${metaData?.authentication ? ", verifyToken" : ""} ${sanitizedModelName}Routes);`;
}).join("\n")}

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(\`Error: \${err.message}\`, { stack: err.stack });
  res.status(500).json({
    error: {
      message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
    }
  });
});

app.use((req, res) => {
  res.status(404).json({ error: { message: 'Not found' } });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  logger.info(\`Server running on port \${PORT}\`);
  logger.info(\`Environment: \${process.env.NODE_ENV || 'development'}\`);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

export default app;
`;
  return res;
};

const generateEnvFile = (): string => {
  return `
PORT=4000
NODE_ENV=development

MONGO_DB_URI=mongodb://localhost:27017/auth-example

CORS_ORIGIN=http://localhost:3000

JWT_SECRET=your_very_secure_jwt_secret_key_change_in_production
JWT_EXPIRES_IN=1d

SESSION_SECRET=your_very_secure_session_secret_change_in_production
SESSION_DURATION=86400000

GOOGLE_CLIENT_ID=your_google_client_id
`;
};

const generatePackageJsonFile = (projectName: string): string => {
  const validProjectName = projectName
    .toLowerCase()
    .replace(" ", "-")
    .replace(/[^a-z0-9-]/g, "");
  return `
{
  "name": "${validProjectName}",
  "version": "1.0.0",
  "description": "Node.js TypeScript server with MongoDB, Prisma, and authentication",
  "main": "index.js",
  "scripts": {
    "start": "node dist/index.js",
    "dev": "nodemon --exec ts-node index.ts",
    "build": "tsc",
    "test": "jest",
    "lint": "eslint . --ext .ts",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev"
  },
  "keywords": [
    "nodejs",
    "typescript",
    "mongodb",
    "prisma",
    "authentication",
    "jwt",
    "google-auth",
    "express"
  ],
  "author": "",
  "license": "ISC",
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "connect-mongo": "^5.1.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express": "^4.18.2",
    "express-session": "^1.17.3",
    "google-auth-library": "^9.4.1",
    "jsonwebtoken": "^9.0.2",
    "@prisma/client": "^5.14.0",
    "mongoose": "^8.0.3",
    "helmet": "^7.1.0",
    "compression": "^1.7.4",
    "cookie-parser": "^1.4.6",
    "express-rate-limit": "^7.1.5",
    "winston": "^3.11.0"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/compression": "^1.7.5",
    "@types/cookie-parser": "^1.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/express-session": "^1.17.10",
    "@types/jest": "^29.5.11",
    "@types/jsonwebtoken": "^9.0.5",
    "@types/node": "^20.10.5",
    "@types/supertest": "^2.0.16",
    "@typescript-eslint/eslint-plugin": "^6.15.0",
    "@typescript-eslint/parser": "^6.15.0",
    "eslint": "^8.56.0",
    "jest": "^29.7.0",
    "nodemon": "^3.0.2",
    "supertest": "^6.3.3",
    "ts-jest": "^29.1.1",
    "ts-node": "^10.9.2",
    "typescript": "^5.3.3",
    "prisma": "^5.14.0"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
`;
};

const generateTsConfigFile = (): string => {
  return `
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "sourceMap": true,
    "declaration": true,
    "moduleResolution": "node",
    "typeRoots": ["./node_modules/@types", "./src/types"],
    "lib": ["ES2020", "DOM"],
    "baseUrl": ".",
    "paths": {
      "*": ["node_modules/*"],
      "@/*": ["*"]
    }
  },
  "include": ["index.ts", "src/**/*"],
  "exclude": [
    "node_modules",
    "dist",
    "**/*.test.*"
  ]
}
`;
};

export const generateIndexFilesCode = (
  MongoDBModels: MongoDBModel[],
  projectName: string,
  metaData?: MetaDataInterface
): Record<string, string> => {
  return {
    "index.ts": generateIndexFile(MongoDBModels, metaData),
    ".env": generateEnvFile(),
    "package.json": generatePackageJsonFile(projectName),
    "tsconfig.json": generateTsConfigFile()
  };
};
