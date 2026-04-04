import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { MetaDataInterface } from "@/interfaces";
import { loadServicesFromRepository, loadMiddlewaresFromRepository } from "./entityRepositoryLoader";

/**
 * Generate default middlewares based on metadata
 * Uses the entity repository to load predefined middlewares
 */
export function generateDefaultMiddlewares(metaData?: MetaDataInterface): MiddlewareInterface[] {
  return loadMiddlewaresFromRepository(metaData);
}

/**
 * Generate default services based on metadata
 * Uses the entity repository to load predefined services
 */
export function generateDefaultServices(metaData?: MetaDataInterface): ServiceInterface[] {
  return loadServicesFromRepository(metaData);
}

