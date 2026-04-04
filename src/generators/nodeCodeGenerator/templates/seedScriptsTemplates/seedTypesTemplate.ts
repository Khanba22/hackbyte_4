/**
 * Seed Types Template
 * Generates TypeScript type definitions for the seeding system
 */

export function seedTypesTemplate(): string {
  return `// =============================================================
// Database Seeding Type Definitions
// =============================================================
// Type definitions for the constraint-aware seeding system
// =============================================================

/**
 * Global seeding configuration
 */
export interface SeedGlobalConfig {
  /** Faker locale for data generation */
  locale: string;
  /** Random seed for reproducibility */
  seed?: number;
  /** Default batch size for inserts */
  batchSize: number;
}

/**
 * Property type enumeration
 */
export type PropertyType = 
  | 'String'
  | 'Number'
  | 'Boolean'
  | 'Date'
  | 'File'
  | 'Reference';

/**
 * String generator type
 */
export type StringGenerator =
  | 'email'
  | 'uuid'
  | 'name'
  | 'firstName'
  | 'lastName'
  | 'username'
  | 'password'
  | 'address'
  | 'city'
  | 'country'
  | 'phone'
  | 'color'
  | 'vehicleMake'
  | 'vehicleModel'
  | 'licensePlate'
  | 'url'
  | 'imageUrl'
  | 'paragraph'
  | 'title'
  | 'lorem';

/**
 * Comparison operators for constraints
 */
export type ComparisonOperator = 
  | '=='
  | '!='
  | '>'
  | '<'
  | '>='
  | '<='
  | 'in'
  | 'not_in';

/**
 * MongoDB-style query operators
 */
export type QueryOperator =
  | '$eq'
  | '$ne'
  | '$gt'
  | '$gte'
  | '$lt'
  | '$lte'
  | '$in'
  | '$nin';

/**
 * When condition for constraints
 */
export interface ConstraintWhenCondition {
  /** Field in the current model to check */
  field: string;
  /** Comparison operator */
  operator: ComparisonOperator;
  /** Value to compare against */
  value: unknown;
}

/**
 * Where clause for filtering referenced records
 */
export interface ConstraintWhereClause {
  [field: string]: unknown | { [op in QueryOperator]?: unknown };
}

/**
 * Select clause for constraint
 */
export interface ConstraintSelectClause {
  /** Filter conditions for referenced model */
  where: ConstraintWhereClause;
}

/**
 * Reference constraint definition
 */
export interface ReferenceConstraint {
  /** Human-readable description */
  description: string;
  /** Whether this constraint is active */
  enabled: boolean;
  /** Condition when this constraint applies */
  when: ConstraintWhenCondition;
  /** Selection criteria for referenced records */
  select: ConstraintSelectClause;
}

/**
 * Property configuration in seed config
 */
export interface SeedPropertyConfig {
  /** Property type */
  type: PropertyType;
  /** Whether property is required */
  required?: boolean;
  /** String value generator */
  generator?: StringGenerator;
  /** Referenced model name (for Reference type) */
  model?: string;
  /** Reference constraints */
  constraints?: ReferenceConstraint[];
  /** Self-reference flag */
  selfReference?: boolean;
  /** Probability of null for self-references */
  nullProbability?: number;
  /** Max depth for self-references */
  maxDepth?: number;
  /** Number minimum value */
  min?: number;
  /** Number maximum value */
  max?: number;
  /** Number decimal places */
  decimals?: number;
  /** Boolean true probability */
  trueProbability?: number;
  /** File URL prefix */
  prefix?: string;
  /** Default value */
  defaultValue?: unknown;
  /** Probability of using default value */
  useDefaultProbability?: number;
}

/**
 * Enum distribution configuration
 */
export interface EnumDistribution {
  [enumValue: string]: number;
}

/**
 * Model configuration in seed config
 */
export interface SeedModelConfig {
  /** Number of rows to generate */
  count: number;
  /** Generation strategy */
  strategy: 'sequential' | 'batch';
  /** Enum value distributions (percentages, must sum to 100) */
  enumDistributions?: {
    [propertyName: string]: EnumDistribution;
  };
  /** Property configurations */
  properties: {
    [propertyName: string]: SeedPropertyConfig;
  };
}

/**
 * Complete seed configuration
 */
export interface SeedConfig {
  /** Metadata about the configuration */
  _meta: {
    description: string;
    generatedAt: string;
    executionOrder: string[];
  };
  /** Global settings */
  global: SeedGlobalConfig;
  /** Model-specific configurations */
  models: {
    [modelName: string]: SeedModelConfig;
  };
}

/**
 * Generated row data
 */
export interface GeneratedRow {
  id: string;
  [key: string]: unknown;
}

/**
 * Seeder context for tracking generated data
 */
export interface SeederContext {
  /** Generated data by model name */
  generatedData: Map<string, GeneratedRow[]>;
  /** Current faker seed */
  seed?: number;
}

/**
 * Model dependency information
 */
export interface ModelDependency {
  /** Property that references another model */
  property: string;
  /** Referenced model name */
  model: string;
  /** Whether the reference is required */
  required: boolean;
  /** Whether the reference is an array */
  isArray: boolean;
}

/**
 * Seeding result
 */
export interface SeedingResult {
  success: boolean;
  modelName: string;
  rowCount: number;
  duration: number;
  errors?: string[];
}

/**
 * Complete seeding report
 */
export interface SeedingReport {
  startTime: Date;
  endTime: Date;
  totalDuration: number;
  results: SeedingResult[];
  totalRows: number;
  success: boolean;
}
`;
}

