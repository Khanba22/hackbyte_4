import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { DatabaseType } from "@/interfaces";

class DbCodeFactory extends CodeFactory {
    generateCode(): CodeDataInterface[] {
        return [
            {
                fileName: "db.ts",
                code: this.generateDBClient(),
                filePath: "src/lib"
            },
            {
                fileName: "prisma.client.ts",
                code: this.generatePrismaClient(),
                filePath: "src/prisma"
            }
        ]
    }
    
    private generateDBClient(): string {
        return `/**
 * Prisma Client Instance
 * 
 * For Prisma 7+, PrismaClient is instantiated with driver adapters.
 * This file re-exports the configured client for convenience.
 * 
 * See: src/prisma/prisma.client.ts for configuration details.
 */
import { prisma } from "../prisma/prisma.client";

export default prisma;
    `
    }
    
    private generatePrismaClient(): string {
        const dbType = this.metaData?.databaseType || DatabaseType.POSTGRESQL;
        
        // Generate adapter import and instantiation based on database type
        let adapterImport = '';
        let adapterInstantiation = '';
        
        switch (dbType) {
            case DatabaseType.POSTGRESQL:
                adapterImport = `import { PrismaPg } from '@prisma/adapter-pg';\nimport { Pool } from 'pg';`;
                adapterInstantiation = `const pool = new Pool({ connectionString: process.env.DATABASE_URL });\nconst adapter = new PrismaPg(pool);`;
                break;
            case DatabaseType.SQLITE:
                adapterImport = `import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';`;
                adapterInstantiation = `const adapter = new PrismaBetterSqlite3({\n  url: process.env.DATABASE_URL || 'file:./dev.db'\n});`;
                break;
            case DatabaseType.MYSQL:
                adapterImport = `import { PrismaMysql2 } from '@prisma/adapter-mysql2';\nimport { createPool } from 'mysql2/promise';`;
                adapterInstantiation = `const pool = createPool(process.env.DATABASE_URL || '');\nconst adapter = new PrismaMysql2(pool);`;
                break;
            case DatabaseType.MONGODB:
                // MongoDB may not have an adapter yet, or may use a different approach
                // For now, we'll use a placeholder that indicates manual configuration needed
                adapterImport = `// MongoDB adapter - check Prisma 7 documentation for latest adapter package`;
                adapterInstantiation = `// TODO: Configure MongoDB adapter based on Prisma 7 documentation\nconst adapter = null; // Replace with appropriate MongoDB adapter`;
                break;
        }
        
        return `/**
 * Prisma Client Configuration for Prisma 7+
 * 
 * Prisma 7 requires driver adapters for all databases.
 * This file configures the PrismaClient with the appropriate adapter.
 * 
 * See: https://pris.ly/d/prisma7-client-config
 */

import 'dotenv/config';
import { PrismaClient } from './generated/prisma/client';
${adapterImport}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required');
}

${adapterInstantiation}

/**
 * Prisma Client instance configured with driver adapter
 * 
 * For Prisma Accelerate users, replace adapter with:
 * export const prisma = new PrismaClient({
 *   accelerateUrl: process.env.PRISMA_ACCELERATE_URL,
 * }).$extends(withAccelerate());
 */
export const prisma = new PrismaClient({ adapter });

// Export the connection URL for reference
export const databaseUrl = connectionString;
`;
    }
}       
export default DbCodeFactory;