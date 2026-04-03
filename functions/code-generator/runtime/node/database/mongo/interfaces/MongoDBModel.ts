
export interface MongoDBModel {
  name: string;
  properties: Property[];
  options?: {
    timestamps?: boolean;
    collection?: string;
    versionKey?: boolean;
  };
}

export interface Property {
  name: string;
  type: string;
  required?: boolean;
  isArray?: boolean;
  reference?: string;
  unique?: boolean;
  enum?: unknown[];
  schema?: Property[];
  default?: unknown;
  index?: boolean;
  min?: number;
  max?: number;
  match?: string;
  minLength?: number;
  maxLength?: number;
}