export interface Model{
    name: string;
    properties: Property[];
    
}

export enum PropertyTypes{
  String="String",
  Number="Number",
  Boolean="Boolean",
  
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