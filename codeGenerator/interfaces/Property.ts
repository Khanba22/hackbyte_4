export interface Property {
  name: string;
  type: string;
  required?: boolean;
  isArray?: boolean;
  reference?: string;
  unique?: boolean;
  enum?: unknown[];
  schema?: Property[];
  default?: unknown | string | boolean | number;
  index?: boolean;
  min?: number;
  max?: number;
  match?: string;
  minLength?: number;
  maxLength?: number;
}