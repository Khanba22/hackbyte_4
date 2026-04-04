export interface MiddlewareInfo {
  name: string;
  path: string;
  description?: string;
  conditions?: string[]; // e.g., ["admin only", "authenticated"]
}

export interface ExternalFunction {
  name: string;
  path: string;
  description?: string;
}

export interface ParameterField {
  name: string;
  modelId: string; // ID of the model this field belongs to
  modelName: string; // Name of the model for display
}

export interface Parameters {
  input: Record<string, ParameterField[]>; // ModelInterface name -> fields array
  output: Record<string, ParameterField[]>; // ModelInterface name -> fields array
}

export interface BackendFunction {
  id: string;
  method: string;
  name: string;
  description: string;
  route?: string; // Optional for backward compatibility
  steps: string[];
  expanded?: boolean;
  // Extended metadata for AI enhancement
  sdkUsed?: string[];
  services?: string[]; // Services/drivers used (e.g., ["prisma", "bcrypt", "jwt"])
  externalFunctions?: ExternalFunction[];
  middlewareUsed?: MiddlewareInfo[];
  input?: Record<string, string>; // e.g., { "body": "UserInterface", "params": "{ id: number }" }
  output?: Record<string, string>; // e.g., { "success": "boolean", "data": "UserInterface" }
  parameters?: Parameters; // Detailed parameter structure with model references
  modelsRequired?: string[]; // Database models required by this function (model IDs or names)
}

export interface BackendModel {
  id: string;
  name: string;
  schema: Record<string, string>;
}

export interface BackendViewData {
  models: BackendModel[];
  functions: BackendFunction[];
}

// Empty initial data - will be populated from actual models
export const backendViewData: BackendViewData = {
  models: [],
  functions: [],
};

