export function testTypesTemplate(): string {
  return `// =============================================================
// Auto-generated Test Runner Types
// =============================================================

export type PropertyKind =
  | "String"
  | "Number"
  | "Boolean"
  | "Date"
  | "File"
  | "Reference";

export interface PropertyTestConfig {
  name: string;
  type: PropertyKind;
  required: boolean;
  isArray?: boolean;
  reference?: string;
  enumValues?: unknown[];
  defaultValue?: unknown;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  match?: string;
  unique?: boolean;
}

export interface ModelTestConfig {
  name: string;
  route: string;
  properties: PropertyTestConfig[];
  dependencies: Array<{
    property: string;
    model: string;
    required: boolean;
    isArray: boolean;
  }>;
}

export type OperationPhase = "AUTH" | "CREATE" | "UPDATE";

export interface OperationResult {
  id?: number | string;
  modelName: string;
  phase: OperationPhase;
  status: number;
  success: boolean;
  message: string;
  details?: string;
  errors?: unknown;
  url?: string;
  requestJson?: Record<string, unknown>;
  responseJson?: unknown;
}

export interface TestRunnerConfig {
  backendBaseUrl: string;
  writeMarkdownReport: boolean;
  reportFileName: string;
  entitiesPerModel: number;
  auth: {
    enabled: boolean;
    registerEndpoint: string;
    loginEndpoint?: string;
  };
}
`;
}

