/**
 * Seed Script Template
 * Generates the main database seeding script for Prisma/TypeScript
 */


export interface SeedScriptTemplateOptions {
  models: Array<{
    name: string;
    tableName: string;
    properties: Array<{
      name: string;
      type: string;
      required: boolean;
      isArray?: boolean;
      reference?: string;
      enumValues?: unknown[];
      defaultValue?: unknown;
      min?: number;
      max?: number;
      minLength?: number;
      maxLength?: number;
      unique?: boolean;
      generator?: string;
    }>;
    dependencies: Array<{
      property: string;
      model: string;
      required: boolean;
      isArray: boolean;
    }>;
    enumDistributions?: Record<string, Record<string, number>>;
  }>;
  executionOrder: string[];
  databaseType: string;
}

export function seedScriptTemplate(options: SeedScriptTemplateOptions): string {
  const { models, executionOrder } = options;
  const modelsJson = JSON.stringify(models, null, 2);
  const executionOrderJson = JSON.stringify(executionOrder);

  return `// =============================================================
// Database Seeder Script (Prisma/TypeScript)
// =============================================================
// Constraint-aware seeding with topological sorting
// Run: npx ts-node src/utils/seed/seed.ts [config-file]
// =============================================================

import * as fs from 'fs';
import * as path from 'path';
import { faker } from '@faker-js/faker';
import prisma from '@/src/lib/db';
import {
  SeedConfig,
  SeedModelConfig,
  SeedPropertyConfig,
  GeneratedRow,
  SeederContext,
  SeedingResult,
  SeedingReport,
  ConstraintWhereClause,
  ConstraintWhenCondition,
  ReferenceConstraint,
} from './seed.types';

/**
 * Convert string to camelCase
 * Uses same implementation as centralized normalise utilities
 */
function toCamelCase(name: string): string {
  if (!name) return '';
  return name
    .replace(/([A-Z])/g, '_$1')
    .split(/[_\s-]+/)
    .map((word, index) => {
      if (index === 0) {
        return word.toLowerCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join('')
    .replace(/^[A-Z]/, (match) => match.toLowerCase());
}

// Property definition interface
interface ModelPropertyDef {
  name: string;
  type: string;
  required: boolean;
  isArray?: boolean;
  reference?: string;
  enumValues?: unknown[];
  defaultValue?: unknown;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  unique?: boolean;
  generator?: string;
}

// Model definition interface
interface ModelDef {
  name: string;
  tableName: string;
  properties: ModelPropertyDef[];
  dependencies: Array<{
    property: string;
    model: string;
    required: boolean;
    isArray: boolean;
  }>;
  enumDistributions?: Record<string, Record<string, number>>;
}

// Model definitions from code generation
const MODEL_DEFINITIONS: ModelDef[] = ${modelsJson};

// Pre-calculated execution order (topologically sorted)
const DEFAULT_EXECUTION_ORDER: string[] = ${executionOrderJson};

// Prisma client instance (imported from configured db.ts)

/**
 * Main Database Seeder Class
 */
class DatabaseSeeder {
  private config: SeedConfig;
  private context: SeederContext;
  private batchSize: number;

  constructor(config: SeedConfig) {
    this.config = config;
    this.context = {
      generatedData: new Map(),
      seed: config.global.seed,
    };
    this.batchSize = config.global.batchSize || 1000;

    // Initialize faker with seed for reproducibility
    if (config.global.seed !== undefined) {
      faker.seed(config.global.seed);
    }
  }

  /**
   * Execute the seeding process
   */
  async seed(): Promise<SeedingReport> {
    const startTime = new Date();
    const results: SeedingResult[] = [];

    console.log('🌱 Starting database seeding...\\n');

    const executionOrder = this.config._meta.executionOrder || DEFAULT_EXECUTION_ORDER;

    try {
      // Clear existing data in reverse order
      console.log('🧹 Clearing existing data...');
      for (const modelName of [...executionOrder].reverse()) {
        await this.clearModel(modelName);
      }
      console.log('');

      // Seed in topological order
      for (const modelName of executionOrder) {
        const result = await this.seedModel(modelName);
        results.push(result);
      }

      const endTime = new Date();
      const report: SeedingReport = {
        startTime,
        endTime,
        totalDuration: endTime.getTime() - startTime.getTime(),
        results,
        totalRows: results.reduce((sum, r) => sum + r.rowCount, 0),
        success: results.every(r => r.success),
      };

      console.log('\\n✅ Seeding completed successfully!');
      console.log(\`📊 Total rows: \${report.totalRows}\`);
      console.log(\`⏱️  Duration: \${report.totalDuration}ms\`);

      return report;

    } catch (error) {
      console.error('\\n❌ Seeding failed:', error);
      throw error;
    } finally {
      await prisma.$disconnect();
    }
  }

  /**
   * Clear all records from a model
   */
  private async clearModel(modelName: string): Promise<void> {
    const modelDef = MODEL_DEFINITIONS.find((m: { name: string }) => m.name === modelName);
    if (!modelDef) return;

    try {
      // Use dynamic property access on prisma client
      const tableName = toCamelCase(modelName);
      await (prisma as Record<string, { deleteMany: () => Promise<unknown> }>)[tableName]?.deleteMany();
      console.log(\`  ✓ Cleared \${modelName}\`);
    } catch (error) {
      console.warn(\`  ⚠ Could not clear \${modelName}: \${(error as Error).message}\`);
    }
  }

  /**
   * Seed a single model
   */
  private async seedModel(modelName: string): Promise<SeedingResult> {
    const modelStartTime = Date.now();
    const modelConfig = this.config.models[modelName];
    const modelDef = MODEL_DEFINITIONS.find((m: { name: string }) => m.name === modelName);

    if (!modelConfig || !modelDef) {
      return {
        success: false,
        modelName,
        rowCount: 0,
        duration: 0,
        errors: [\`Model configuration not found for \${modelName}\`],
      };
    }

    const count = modelConfig.count || 100;
    console.log(\`📊 Seeding \${modelName} (\${count} rows)...\`);

    // Pre-calculate enum distributions
    const enumDistributions = this.calculateEnumDistributions(
      modelConfig.enumDistributions || {},
      count
    );

    const rows: GeneratedRow[] = [];
    const errors: string[] = [];

    for (let i = 0; i < count; i++) {
      try {
        const row = this.generateRow(modelName, modelDef, modelConfig, i, enumDistributions);
        rows.push(row);

        // Progress indicator
        if ((i + 1) % Math.max(1, Math.floor(count / 10)) === 0) {
          console.log(\`  → Generated \${i + 1}/\${count} rows\`);
        }
      } catch (error) {
        errors.push(\`Row \${i}: \${(error as Error).message}\`);
      }
    }

    // Insert in batches
    const tableName = toCamelCase(modelName);
    const prismaModel = (prisma as Record<string, { createMany: (args: { data: unknown[]; skipDuplicates?: boolean }) => Promise<unknown> }>)[tableName];

    if (prismaModel && rows.length > 0) {
      try {
        for (let i = 0; i < rows.length; i += this.batchSize) {
          const batch = rows.slice(i, i + this.batchSize);
          await prismaModel.createMany({
            data: batch,
            skipDuplicates: true,
          });
        }
      } catch (error) {
        errors.push(\`Insert failed: \${(error as Error).message}\`);
      }
    }

    // Store generated data for foreign key references
    this.context.generatedData.set(modelName.toLowerCase(), rows);

    console.log(\`  ✓ \${modelName} completed\\n\`);

    return {
      success: errors.length === 0,
      modelName,
      rowCount: rows.length,
      duration: Date.now() - modelStartTime,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  /**
   * Calculate enum value distributions
   */
  private calculateEnumDistributions(
    distributions: Record<string, Record<string, number>>,
    totalCount: number
  ): Map<string, string[]> {
    const result = new Map<string, string[]>();

    for (const [fieldName, dist] of Object.entries(distributions)) {
      const values: string[] = [];
      let assigned = 0;

      const entries = Object.entries(dist);
      entries.forEach(([value, percentage], idx) => {
        const isLast = idx === entries.length - 1;
        const count = isLast
          ? totalCount - assigned
          : Math.floor(totalCount * percentage / 100);

        for (let i = 0; i < count; i++) {
          values.push(value);
        }
        assigned += count;
      });

      // Shuffle to distribute randomly
      this.shuffleArray(values);
      result.set(fieldName, values);
    }

    return result;
  }

  /**
   * Generate a single row of data
   */
  private generateRow(
    modelName: string,
    modelDef: ModelDef,
    modelConfig: SeedModelConfig,
    index: number,
    enumDistributions: Map<string, string[]>
  ): GeneratedRow {
    const row: GeneratedRow = {
      id: faker.string.uuid(),
    };

    for (const propDef of modelDef.properties) {
      const propConfig = modelConfig.properties[propDef.name];

      // Handle enum distributions
      if (propDef.enumValues && enumDistributions.has(propDef.name)) {
        const values = enumDistributions.get(propDef.name)!;
        row[propDef.name] = values[index % values.length];
        continue;
      }

      // Generate value based on type
      const value = this.generatePropertyValue(
        propDef,
        propConfig,
        row,
        modelName,
        index
      );

      if (value !== undefined) {
        row[propDef.name] = value;
      }
    }

    return row;
  }

  /**
   * Generate value for a single property
   */
  private generatePropertyValue(
    propDef: ModelPropertyDef,
    propConfig: SeedPropertyConfig | undefined,
    currentRow: GeneratedRow,
    currentModel: string,
    index: number
  ): unknown {
    // Handle default values
    if (propDef.defaultValue !== undefined && propConfig?.useDefaultProbability) {
      if (Math.random() < propConfig.useDefaultProbability) {
        return propDef.defaultValue;
      }
    }

    // Handle optional fields
    if (!propDef.required && Math.random() < 0.2) {
      return undefined;
    }

    switch (propDef.type) {
      case 'Reference':
        return this.generateReference(propDef, propConfig, currentRow, currentModel);

      case 'String':
        if (propDef.enumValues && propDef.enumValues.length > 0) {
          return faker.helpers.arrayElement(propDef.enumValues as string[]);
        }
        return this.generateString(propDef, propConfig);

      case 'Number':
        return this.generateNumber(propDef, propConfig);

      case 'Boolean':
        return propConfig?.trueProbability !== undefined
          ? Math.random() < propConfig.trueProbability
          : faker.datatype.boolean();

      case 'Date':
        return this.generateDate(propDef, propConfig);

      case 'File':
        return this.generateFile(propDef, propConfig);

      default:
        return null;
    }
  }

  /**
   * Generate foreign key reference with constraint support
   */
  private generateReference(
    propDef: ModelPropertyDef,
    propConfig: SeedPropertyConfig | undefined,
    currentRow: GeneratedRow,
    currentModel: string
  ): string | null {
    const referencedModel = propDef.reference;
    if (!referencedModel) return null;

    const availableRows = this.context.generatedData.get(referencedModel.toLowerCase()) || [];

    if (availableRows.length === 0) {
      if (propDef.required) {
        throw new Error(
          \`Cannot generate required reference to \${referencedModel} - no rows available\`
        );
      }
      return null;
    }

    // Apply constraints
    let candidatePool = [...availableRows];

    if (propConfig?.constraints) {
      const activeConstraints = propConfig.constraints.filter(c => c.enabled);

      for (const constraint of activeConstraints) {
        if (this.evaluateWhenCondition(constraint.when, currentRow)) {
          candidatePool = this.filterByWhereClause(candidatePool, constraint.select.where);
        }
      }
    }

    // Fall back to full pool if constraints eliminated all candidates
    if (candidatePool.length === 0) {
      console.warn(
        \`  ⚠ No candidates match constraints for \${currentModel}.\${propDef.name}, using full pool\`
      );
      candidatePool = availableRows;
    }

    // Handle self-references
    if (propDef.reference === currentModel && propConfig?.selfReference) {
      if (Math.random() < (propConfig.nullProbability || 0.3)) {
        return null;
      }
    }

    // Select random from candidate pool
    const selected = faker.helpers.arrayElement(candidatePool);
    return selected.id;
  }

  /**
   * Evaluate WHEN condition for constraints
   */
  private evaluateWhenCondition(when: ConstraintWhenCondition, row: GeneratedRow): boolean {
    if (!when || !when.field) return false;

    const fieldValue = row[when.field];
    const compareValue = when.value;

    switch (when.operator) {
      case '==':
        return fieldValue == compareValue;
      case '!=':
        return fieldValue != compareValue;
      case '>':
        return (fieldValue as number) > (compareValue as number);
      case '<':
        return (fieldValue as number) < (compareValue as number);
      case '>=':
        return (fieldValue as number) >= (compareValue as number);
      case '<=':
        return (fieldValue as number) <= (compareValue as number);
      case 'in':
        return Array.isArray(compareValue) && compareValue.includes(fieldValue);
      case 'not_in':
        return Array.isArray(compareValue) && !compareValue.includes(fieldValue);
      default:
        return false;
    }
  }

  /**
   * Filter rows by WHERE clause
   */
  private filterByWhereClause(rows: GeneratedRow[], whereClause: ConstraintWhereClause): GeneratedRow[] {
    if (!whereClause || Object.keys(whereClause).length === 0) {
      return rows;
    }

    return rows.filter(row => {
      for (const [field, condition] of Object.entries(whereClause)) {
        if (typeof condition === 'object' && condition !== null && !Array.isArray(condition)) {
          // Handle operators like { $gt: 10, $lt: 20 }
          for (const [op, value] of Object.entries(condition as Record<string, unknown>)) {
            if (!this.evaluateOperator(row[field], op, value)) {
              return false;
            }
          }
        } else {
          // Direct equality
          if (row[field] !== condition) {
            return false;
          }
        }
      }
      return true;
    });
  }

  /**
   * Evaluate comparison operator
   */
  private evaluateOperator(fieldValue: unknown, operator: string, compareValue: unknown): boolean {
    switch (operator) {
      case '$eq':
        return fieldValue === compareValue;
      case '$ne':
        return fieldValue !== compareValue;
      case '$gt':
        return (fieldValue as number) > (compareValue as number);
      case '$gte':
        return (fieldValue as number) >= (compareValue as number);
      case '$lt':
        return (fieldValue as number) < (compareValue as number);
      case '$lte':
        return (fieldValue as number) <= (compareValue as number);
      case '$in':
        return Array.isArray(compareValue) && compareValue.includes(fieldValue);
      case '$nin':
        return Array.isArray(compareValue) && !compareValue.includes(fieldValue);
      default:
        return true;
    }
  }

  /**
   * Generate string value based on generator type
   */
  private generateString(
    propDef: ModelPropertyDef,
    propConfig: SeedPropertyConfig | undefined
  ): string {
    const generator = propConfig?.generator || propDef.generator || 'lorem';

    switch (generator) {
      case 'email':
        return faker.internet.email();
      case 'uuid':
        return faker.string.uuid();
      case 'name':
        return faker.person.fullName();
      case 'firstName':
        return faker.person.firstName();
      case 'lastName':
        return faker.person.lastName();
      case 'username':
        return faker.internet.userName();
      case 'password':
        return faker.internet.password({ length: 12 });
      case 'address':
        return faker.location.streetAddress();
      case 'city':
        return faker.location.city();
      case 'country':
        return faker.location.country();
      case 'phone':
        return faker.phone.number();
      case 'color':
        return faker.color.human();
      case 'vehicleMake':
        return faker.vehicle.manufacturer();
      case 'vehicleModel':
        return faker.vehicle.model();
      case 'licensePlate':
        return faker.vehicle.vrm();
      case 'url':
        return faker.internet.url();
      case 'imageUrl':
        return faker.image.url();
      case 'paragraph':
        return faker.lorem.paragraph();
      case 'title':
        return faker.lorem.words(3);
      case 'lorem':
      default:
        return faker.lorem.words(3);
    }
  }

  /**
   * Generate number value
   */
  private generateNumber(
    propDef: ModelPropertyDef,
    propConfig: SeedPropertyConfig | undefined
  ): number {
    const min = propConfig?.min ?? propDef.min ?? 0;
    const max = propConfig?.max ?? propDef.max ?? 1000;
    const decimals = propConfig?.decimals ?? 0;

    if (decimals > 0) {
      const value = faker.number.float({ min, max });
      return parseFloat(value.toFixed(decimals));
    }

    return faker.number.int({ min, max });
  }

  /**
   * Generate date value
   */
  private generateDate(
    propDef: ModelPropertyDef,
    propConfig: SeedPropertyConfig | undefined
  ): Date {
    const nameLower = propDef.name.toLowerCase();

    // Birth dates should be in the past
    if (nameLower.includes('birth') || nameLower.includes('dob')) {
      return faker.date.birthdate({ min: 18, max: 80, mode: 'age' });
    }

    // Future dates for delivery, deadline, etc.
    if (
      nameLower.includes('delivery') ||
      nameLower.includes('deadline') ||
      nameLower.includes('expiry') ||
      nameLower.includes('due')
    ) {
      return faker.date.future({ years: 1 });
    }

    // Default to recent past date
    return faker.date.recent({ days: 365 });
  }

  /**
   * Generate file URL
   */
  private generateFile(
    propDef: ModelPropertyDef,
    propConfig: SeedPropertyConfig | undefined
  ): string {
    const prefix = propConfig?.prefix || 'https://example.com/files/';
    return \`\${prefix}\${faker.string.uuid()}.jpg\`;
  }


  /**
   * Fisher-Yates shuffle
   */
  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  /**
   * Export generated data to JSON
   */
  exportToJSON(outputFile: string): void {
    const data: Record<string, GeneratedRow[]> = {};
    this.context.generatedData.forEach((rows, modelName) => {
      data[modelName] = rows;
    });
    fs.writeFileSync(outputFile, JSON.stringify(data, null, 2));
    console.log(\`\\n💾 Data exported to: \${outputFile}\`);
  }
}

/**
 * Main execution
 */
async function main(): Promise<void> {
  const configFile = process.argv[2] || path.join(__dirname, 'seed-config.json');
  const exportFile = process.argv[3];

  console.log(\`📁 Loading config from: \${configFile}\\n\`);

  if (!fs.existsSync(configFile)) {
    console.error(\`❌ Config file not found: \${configFile}\`);
    console.log('\\nRun the config generator first:');
    console.log('  npx ts-node src/utils/seed/generateSeedConfig.ts');
    process.exit(1);
  }

  const config: SeedConfig = JSON.parse(fs.readFileSync(configFile, 'utf-8'));
  const seeder = new DatabaseSeeder(config);

  await seeder.seed();

  if (exportFile) {
    seeder.exportToJSON(exportFile);
  }
}

main().catch((error) => {
  console.error('❌ Seeding failed:', error.message);
  process.exit(1);
});
`;
}
