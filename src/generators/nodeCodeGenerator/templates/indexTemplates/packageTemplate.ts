import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";

/**
 * Generates package.json template based on metadata configuration
 * Authentication and file storage dependencies are only included when enabled
 */
export const generatePackageTemplate = (metaData?: MetaDataInterface): string => {
  const authEnabled = Boolean(metaData?.authentication);
  const emailPasswordEnabled = Boolean(metaData?.authenticationMethods?.emailPassword);
  const googleAuthEnabled = Boolean(metaData?.authenticationMethods?.googleAuth);
  const fileStorageEnabled = Boolean(metaData?.fileStorage);
  
  // Base dependencies (always included) - Updated to Prisma 7
  const baseDependencies: Record<string, string> = {
    "@prisma/client": "^7.3.0",
    compression: "^1.7.4",
    "cookie-parser": "^1.4.6",
    cors: "^2.8.5",
    dotenv: "^16.3.1",
    express: "^4.21.2",
    "express-rate-limit": "^7.0.0",
    helmet: "^7.0.0",
    prisma: "^7.3.0",
    "swagger-jsdoc": "^6.2.8",
    "swagger-ui-express": "^5.0.1",
    uuid: "^9.0.1",
    winston: "^3.10.0",
    zod: "^3.22.4",
  };
  
  // Prisma 7 requires driver adapters for all databases
  // Add adapter dependencies based on database type
  const dbType = metaData?.databaseType;
  const prismaAdapterDependencies: Record<string, string> = {};
  
  if (dbType === "PostgreSQL") {
    prismaAdapterDependencies["@prisma/adapter-pg"] = "^7.3.0";
    prismaAdapterDependencies["pg"] = "^8.11.3";
  } else if (dbType === "MySQL") {
    prismaAdapterDependencies["@prisma/adapter-mysql2"] = "^7.3.0";
    prismaAdapterDependencies["mysql2"] = "^3.6.5";
  } else if (dbType === "SQLite") {
    prismaAdapterDependencies["@prisma/adapter-better-sqlite3"] = "^7.3.0";
    prismaAdapterDependencies["better-sqlite3"] = "^12.4.1";
  }
  // MongoDB adapter - check Prisma 7 documentation for latest package
  
  // Auth dependencies (only when authentication is enabled)
  const authDependencies: Record<string, string> = authEnabled ? {
    jsonwebtoken: "^9.0.0",
    "express-session": "^1.17.3",
    "connect-mongo": "^5.1.0",
  } : {};
  
  // Password hashing (only when email/password auth is enabled)
  const passwordDependencies: Record<string, string> = (authEnabled && emailPasswordEnabled) ? {
    bcryptjs: "^2.4.3",
  } : {};
  
  // Google auth (only when Google auth is enabled)
  const googleAuthDependencies: Record<string, string> = (authEnabled && googleAuthEnabled) ? {
    "google-auth-library": "^9.4.1",
  } : {};
  
  // File upload dependencies (only when file storage is enabled)
  const fileUploadDependencies: Record<string, string> = fileStorageEnabled ? {
    multer: "^1.4.5-lts.1",
    "multer-s3": "^3.0.1",
  } : {};
  
  // Combine all dependencies
  const dependencies = {
    ...baseDependencies,
    ...prismaAdapterDependencies,
    ...authDependencies,
    ...passwordDependencies,
    ...googleAuthDependencies,
    ...fileUploadDependencies,
  };
  
  // Base dev dependencies (always included)
  const baseDevDependencies: Record<string, string> = {
    "@faker-js/faker": "^8.4.1",
    "@types/compression": "^1.7.5",
    "@types/cookie-parser": "^1.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.23",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.0.0",
    "@types/supertest": "^2.0.16",
    "@types/swagger-jsdoc": "^6.0.4",
    "@types/swagger-ui-express": "^4.1.8",
    "@types/uuid": "^9.0.7",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0",
    eslint: "^8.0.0",
    jest: "^29.7.0",
    "node-fetch": "^3.3.2",
    nodemon: "^3.0.2",
    supertest: "^6.3.3",
    "ts-jest": "^29.1.1",
    "ts-node": "^10.0.0",
    "ts-node-dev": "^2.0.0",
    "tsconfig-paths": "^4.2.0",
    typescript: "^5.0.0",
  };
  
  // Auth dev dependencies (only when auth is enabled)
  const authDevDependencies: Record<string, string> = authEnabled ? {
    "@types/express-session": "^1.17.10",
    "@types/jsonwebtoken": "^9.0.5",
  } : {};
  
  // Password auth dev dependencies
  const passwordDevDependencies: Record<string, string> = (authEnabled && emailPasswordEnabled) ? {
    "@types/bcryptjs": "^2.4.6",
  } : {};
  
  // File upload dev dependencies
  const fileUploadDevDependencies: Record<string, string> = fileStorageEnabled ? {
    "@types/multer": "^1.4.11",
  } : {};
  
  // Combine all dev dependencies
  const devDependencies = {
    ...baseDevDependencies,
    ...authDevDependencies,
    ...passwordDevDependencies,
    ...fileUploadDevDependencies,
  };
  
  // Build keywords based on enabled features
  const keywords = [
    "nodejs",
    "typescript",
    "prisma",
    "express",
    "zod",
  ];
  
  if (authEnabled) {
    keywords.push("authentication", "jwt");
  }
  if (googleAuthEnabled) {
    keywords.push("google-auth");
  }
  if (fileStorageEnabled) {
    keywords.push("file-upload");
  }
  
  const packageJson = {
    name: "{{name}}",
    version: "1.0.0",
    description: "{{description}}",
    main: "dist/index.js",
    scripts: {
      dev: "ts-node --require tsconfig-paths/register index.ts",
      build: "tsc",
      start: "node dist/index.js",
      lint: "eslint src --ext .ts",
      test: "jest",
      "test:api": "ts-node --require tsconfig-paths/register src/tests/test.runner.ts",
      "test:api:verbose": "VERBOSE=true ts-node --require tsconfig-paths/register src/tests/test.runner.ts",
      "db:setup": "npm run db:generate && npm run db:migrate",
      "db:generate": "prisma generate --schema=src/prisma/schema.prisma",
      "db:migrate": "prisma migrate dev --schema=src/prisma/schema.prisma --name init",
      "db:migrate:deploy": "prisma migrate deploy --schema=src/prisma/schema.prisma",
      "db:migrate:reset": "prisma migrate reset --schema=src/prisma/schema.prisma",
      "db:studio": "prisma studio --schema=src/prisma/schema.prisma",
      "db:seed": "ts-node --require tsconfig-paths/register src/utils/seed/seed.ts",
      "db:format": "prisma format --schema=src/prisma/schema.prisma",
      "db:validate": "prisma validate --schema=src/prisma/schema.prisma",
      setup: "npm run db:setup",
      migrate: "npm run db:migrate",
      "prisma:studio": "npm run db:studio",
      clean: "rm -rf dist",
    },
    keywords,
    author: "",
    license: "ISC",
    engines: {
      node: ">=18.0.0",
    },
    dependencies,
    devDependencies,
  };
  
  return JSON.stringify(packageJson, null, 2);
};

// Legacy export for backward compatibility (uses default auth enabled)
export const packageTemplate = JSON.stringify({
  name: "{{name}}",
  version: "1.0.0",
  description: "{{description}}",
  main: "dist/index.js",
  scripts: {
    dev: "ts-node --require tsconfig-paths/register index.ts",
    build: "tsc",
    start: "node dist/index.js",
    lint: "eslint src --ext .ts",
    test: "jest",
    "test:api": "ts-node --require tsconfig-paths/register src/tests/test.runner.ts",
    "test:api:verbose": "VERBOSE=true ts-node --require tsconfig-paths/register src/tests/test.runner.ts",
    "db:setup": "npm run db:install-adapter && npm run db:generate && npm run db:migrate",
    "db:install-adapter": "npm install @prisma/adapter-postgresql@^7.3.0",
    "db:generate": "prisma generate --schema=src/prisma/schema.prisma",
    "db:migrate": "prisma migrate dev --schema=src/prisma/schema.prisma --name init",
    "db:migrate:deploy": "prisma migrate deploy --schema=src/prisma/schema.prisma",
    "db:migrate:reset": "prisma migrate reset --schema=src/prisma/schema.prisma",
    "db:studio": "prisma studio --schema=src/prisma/schema.prisma",
    "db:seed": "ts-node --require tsconfig-paths/register src/utils/seed/seed.ts",
    "db:format": "prisma format --schema=src/prisma/schema.prisma",
    "db:validate": "prisma validate --schema=src/prisma/schema.prisma",
    setup: "npm run db:setup",
    migrate: "npm run db:migrate",
    "prisma:studio": "npm run db:studio",
    clean: "rm -rf dist",
  },
  keywords: [
    "nodejs",
    "typescript",
    "prisma",
    "express",
    "zod",
  ],
  author: "",
  license: "ISC",
  engines: {
    node: ">=18.0.0",
  },
  dependencies: {
    "@prisma/client": "^7.3.0",
    "@prisma/adapter-postgresql": "^7.3.0",
    compression: "^1.7.4",
    "cookie-parser": "^1.4.6",
    cors: "^2.8.5",
    dotenv: "^16.3.1",
    express: "^4.21.2",
    "express-rate-limit": "^7.0.0",
    helmet: "^7.0.0",
    prisma: "^7.3.0",
    "swagger-jsdoc": "^6.2.8",
    "swagger-ui-express": "^5.0.1",
    uuid: "^9.0.1",
    winston: "^3.10.0",
    zod: "^3.22.4",
  },
  devDependencies: {
    "@faker-js/faker": "^8.4.1",
    "@types/compression": "^1.7.5",
    "@types/cookie-parser": "^1.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.23",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.0.0",
    "@types/supertest": "^2.0.16",
    "@types/swagger-jsdoc": "^6.0.4",
    "@types/swagger-ui-express": "^4.1.8",
    "@types/uuid": "^9.0.7",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0",
    eslint: "^8.0.0",
    jest: "^29.7.0",
    "node-fetch": "^3.3.2",
    nodemon: "^3.0.2",
    supertest: "^6.3.3",
    "ts-jest": "^29.1.1",
    "ts-node": "^10.0.0",
    "ts-node-dev": "^2.0.0",
    "tsconfig-paths": "^4.2.0",
    typescript: "^5.0.0",
  },
});
