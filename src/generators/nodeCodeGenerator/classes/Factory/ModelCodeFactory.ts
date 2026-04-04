import CodeFactory from "./CodeFactory";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { DatabaseType } from "@/interfaces";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { PreProcessModels } from "../ETL_Pipeline/PreProcessModels";
import {
  getDatabaseConfig,
  generateDatasource,
  generateEnums,
  // No longer need join table generation as Prisma handles it
  generatePrismaModel,
} from "@/generators/nodeCodeGenerator/utils/prismaUtils";

class ModelCodeFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    const validTypes = [
      DatabaseType.POSTGRESQL, DatabaseType.MYSQL,
      DatabaseType.SQLITE, DatabaseType.MONGODB,
    ];

    const dbType =
      this.metaData && validTypes.includes(this.metaData.databaseType)
        ? this.metaData.databaseType
        : DatabaseType.POSTGRESQL;

    if (this.metaData && validTypes.includes(dbType)) {
      return [
        {
          code: this.generatePrismaSchema(this.models, this.metaData),
          fileName: "schema.prisma",
          filePath: "src/prisma",
        },
        {
          code: this.generatePrismaConfig(),
          fileName: "prisma.config.ts",
          filePath: "", // Prisma config must be at project root
        },
      ];
    }
    return [];
  }

  private generatePrismaSchema = (
    models: ModelInterface[],
    metadata: MetaDataInterface
  ): string => {
    // Get DB config and run the entire ETL pipeline to get processed models
    const dbConfig = getDatabaseConfig(metadata.databaseType);
    const etlModels = PreProcessModels.buildETLModels(models, metadata);
    
    // Assemble the final schema string
    // Prisma 7+ does not allow url in datasource block
    // Connection URL is configured in prisma.config.ts and passed to PrismaClient constructor
    let schema = `
// Generated Prisma Schema
// This file is auto-generated. Do not edit manually.

${generateDatasource(metadata.databaseType, false)}

generator client {
  provider = "prisma-client"
  output   = "./generated/prisma"
}

`;

    // Generate enums first
    const enumsStr = generateEnums(etlModels);
    if (enumsStr) {
      schema += enumsStr;
    }

    // Generate all models using the refined generation logic
    for (const etlModel of etlModels) {
      // The generatePrismaModel function is now simpler and more robust
      schema += generatePrismaModel(etlModel, dbConfig) + "\n";
    }

    return schema;
  };

  /**
   * Generates prisma.config.ts file for Prisma 7+
   * This file must be placed at the root of the project (where package.json is located)
   * 
   * Prisma 7 requires:
   * 1. Using defineConfig from 'prisma/config'
   * 2. Configuring datasource URL here (not in schema.prisma)
   * 3. Using driver adapters for PrismaClient instantiation
   */
  private generatePrismaConfig(): string {
    return `/**
 * Prisma Configuration for Prisma 7+
 * 
 * This file configures how the Prisma CLI interacts with your database.
 * It must be placed at the root of your project (where package.json is located).
 * 
 * See: https://pris.ly/d/config-datasource and https://pris.ly/d/prisma7-client-config
 */

import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  // The main entry for your schema
  schema: 'src/prisma/schema.prisma',
  
  // Where migrations should be generated
  migrations: {
    path: 'src/prisma/migrations',
    seed: 'ts-node --require tsconfig-paths/register src/utils/seed/seed.ts',
  },
  
  // The database URL (moved from schema.prisma in Prisma 7+)
  datasource: {
    url: env('DATABASE_URL'),
  },
});
`;
  }
}

export default ModelCodeFactory;