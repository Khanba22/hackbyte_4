export interface Property {
  name: string | undefined;
  type: string;
  required?: boolean;
  unique?: boolean;
  isArray?: boolean;
  min?: number;
  max?: number;
  default?: unknown;
  match?: string;
  enum?: string[];
  reference?: string;
  schema?: Property[];
}