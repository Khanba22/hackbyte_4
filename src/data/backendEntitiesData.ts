import { BackendModel, BackendFunction } from "./backendViewData";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { MiddlewareInterface, MiddlewareType } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { EndPointInterface, HttpMethod, EndpointAccessLevel } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface, ParameterType, FunctionAttachmentType } from "@/interfaces/entities/entity_blueprints/FunctionInterface";

/**
 * Temporary data source for backend entities
 * This will be replaced with actual store/context data later
 */

// Sample Backend Models (from existing backendViewData structure)
export const sampleBackendModels: BackendModel[] = [];

// Sample Services
export const sampleServices: ServiceInterface[] = [];

// Sample Middlewares
export const sampleMiddlewares: MiddlewareInterface[] = [];

// Sample Functions
export const sampleFunctions: FunctionInterface[] = [];

// Sample Endpoints
export const sampleEndpoints: EndPointInterface[] = [];

/**
 * Combined data structure for all backend entities
 */
export interface BackendEntitiesData {
  models: BackendModel[];
  services: ServiceInterface[];
  middlewares: MiddlewareInterface[];
  endpoints: EndPointInterface[];
  functions: FunctionInterface[];
}

export const backendEntitiesData: BackendEntitiesData = {
  models: sampleBackendModels,
  services: sampleServices,
  middlewares: sampleMiddlewares,
  endpoints: sampleEndpoints,
  functions: sampleFunctions,
};

