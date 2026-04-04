/**
 * Seed Configuration Generator Template
 * Generates a script that creates user-editable seeding configuration
 */

export interface SeedConfigGeneratorTemplateOptions {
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
}

export function seedConfigGeneratorTemplate(options: SeedConfigGeneratorTemplateOptions): string {
  const { models, executionOrder } = options;
  const modelsJson = JSON.stringify(models, null, 2);
  const executionOrderJson = JSON.stringify(executionOrder);

  return `// =============================================================
// Seed Configuration Generator
// =============================================================
// Analyzes models and generates user-editable seeding configuration
// Run: npx ts-node src/utils/seed/generateSeedConfig.ts
// =============================================================

import * as fs from 'fs';
import * as path from 'path';
import { SeedConfig, SeedModelConfig, SeedPropertyConfig, ReferenceConstraint } from './seed.types';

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
const EXECUTION_ORDER: string[] = ${executionOrderJson};

/**
 * Generate default seed configuration for all models
 */
function generateSeedConfig(): SeedConfig {
  const config: SeedConfig = {
    _meta: {
      description: 'Database seeding configuration - Edit this file to customize seeding behavior',
      generatedAt: new Date().toISOString(),
      executionOrder: EXECUTION_ORDER,
    },
    global: {
      locale: 'en',
      seed: 12345, // Fixed seed for reproducible data
      batchSize: 1000,
    },
    models: {},
  };

  for (const modelDef of MODEL_DEFINITIONS) {
    config.models[modelDef.name] = generateModelConfig(modelDef);
  }

  return config;
}

/**
 * Generate configuration for a single model
 */
function generateModelConfig(modelDef: ModelDef): SeedModelConfig {
  const modelConfig: SeedModelConfig = {
    count: 100, // Default row count
    strategy: 'sequential',
    properties: {},
  };

  // Add enum distributions if any enum properties exist
  if (modelDef.enumDistributions) {
    modelConfig.enumDistributions = modelDef.enumDistributions;
  }

  // Generate property configurations
  for (const prop of modelDef.properties) {
    const propConfig = generatePropertyConfig(prop, modelDef);
    if (propConfig) {
      modelConfig.properties[prop.name] = propConfig;
    }
  }

  return modelConfig;
}

/**
 * Generate configuration for a single property
 */
function generatePropertyConfig(
  prop: ModelPropertyDef,
  modelDef: ModelDef
): SeedPropertyConfig | null {
  const config: SeedPropertyConfig = {
    type: prop.type as SeedPropertyConfig['type'],
    required: prop.required,
  };

  switch (prop.type) {
    case 'Reference':
      if (prop.reference) {
        config.model = prop.reference;
        config.constraints = generateReferenceConstraints(prop, modelDef);
        
        // Handle self-references
        if (prop.reference === modelDef.name) {
          config.selfReference = true;
          config.nullProbability = 0.3;
          config.maxDepth = 3;
        }
      }
      break;

    case 'String':
      config.generator = (prop.generator || inferStringGenerator(prop.name, prop.unique)) as SeedPropertyConfig['generator'];
      break;

    case 'Number':
      config.min = prop.min ?? 0;
      config.max = prop.max ?? 1000;
      config.decimals = 2;
      break;

    case 'Boolean':
      config.trueProbability = 0.5;
      break;

    case 'Date':
      // Date range is handled in the seeder
      break;

    case 'File':
      config.generator = 'url' as SeedPropertyConfig['generator'];
      config.prefix = 'https://example.com/uploads/';
      break;
  }

  // Handle default values
  if (prop.defaultValue !== undefined) {
    config.defaultValue = prop.defaultValue;
    config.useDefaultProbability = prop.required ? 0 : 0.3;
  }

  return config;
}

/**
 * Generate reference constraints placeholder
 */
function generateReferenceConstraints(
  prop: ModelPropertyDef,
  modelDef: ModelDef
): ReferenceConstraint[] {
  return [
    {
      description: \`Example: Only select \${prop.reference} where a condition is met\`,
      enabled: false,
      when: {
        field: '', // Field in current model
        operator: '==',
        value: '',
      },
      select: {
        where: {
          // Add conditions for referenced model here
          // Example: { "role": "driver" }
        },
      },
    },
  ];
}

/**
 * Infer the best string generator based on property name
 */
function inferStringGenerator(propName: string, isUnique?: boolean): string {
  const name = propName.toLowerCase();
  
  if (name.includes('email')) return 'email';
  if (name.includes('username') || name.includes('user_name')) return 'username';
  if (name.includes('password')) return 'password';
  if (name.includes('phone') || name.includes('mobile')) return 'phone';
  if (name.includes('address')) return 'address';
  if (name.includes('city')) return 'city';
  if (name.includes('country')) return 'country';
  if (name.includes('name') && !name.includes('username')) return 'name';
  if (name.includes('firstname') || name.includes('first_name')) return 'firstName';
  if (name.includes('lastname') || name.includes('last_name')) return 'lastName';
  if (name.includes('url') || name.includes('link') || name.includes('website')) return 'url';
  if (name.includes('image') || name.includes('photo') || name.includes('avatar') || name.includes('picture')) return 'imageUrl';
  if (name.includes('description') || name.includes('bio') || name.includes('content')) return 'paragraph';
  if (name.includes('title')) return 'title';
  if (name.includes('color') || name.includes('colour')) return 'color';
  if (name.includes('plate') || name.includes('license')) return 'licensePlate';
  if (name.includes('make') || name.includes('brand') || name.includes('manufacturer')) return 'vehicleMake';
  if (name.includes('model')) return 'vehicleModel';
  if (isUnique) return 'uuid';
  
  return 'lorem';
}

/**
 * Main execution
 */
function main(): void {
  const outputPath = process.argv[2] || path.join(__dirname, 'seed-config.json');
  
  console.log('🔧 Generating seed configuration...');
  
  const config = generateSeedConfig();
  
  fs.writeFileSync(outputPath, JSON.stringify(config, null, 2), 'utf-8');
  
  console.log(\`✅ Configuration generated: \${outputPath}\`);
  console.log(\`📊 Models configured: \${Object.keys(config.models).length}\`);
  console.log(\`🔄 Execution order: \${config._meta.executionOrder.join(' → ')}\`);
  console.log('');
  console.log('Next steps:');
  console.log('  1. Review and customize seed-config.json');
  console.log('  2. Adjust row counts and enum distributions');
  console.log('  3. Enable constraints for foreign keys');
  console.log('  4. Run: npx ts-node src/utils/seed/seed.ts seed-config.json');
}

main();
`;
}

