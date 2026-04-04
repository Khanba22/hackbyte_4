import { MiddlewareInterface, MiddlewareType } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { MetaDataInterface } from "@/interfaces";
import defaultEntitiesRepository from "@/data/backend/defaultEntitiesRepository.json";

/**
 * Evaluate a condition string against metadata
 * Supports simple conditions like "metadata.authentication === true"
 */
function evaluateCondition(condition: string, metaData?: MetaDataInterface): boolean {
  if (condition === "always") {
    return true;
  }

  try {
    // Simple condition evaluator for metadata properties
    // Supports: metadata.property === value, metadata.property === true/false
    const match = condition.match(/metadata\.(\w+)\s*===\s*(.+)/);
    if (!match) {
      return false;
    }

    const [, property, value] = match;
    const metadataValue = (metaData as any)?.[property];
    const expectedValue = value.trim() === "true" ? true : value.trim() === "false" ? false : value.trim().replace(/['"]/g, "");

    return metadataValue === expectedValue;
  } catch (error) {
    console.warn(`Failed to evaluate condition: ${condition}`, error);
    return false;
  }
}

/**
 * Load services from repository based on metadata conditions
 */
export function loadServicesFromRepository(metaData?: MetaDataInterface): ServiceInterface[] {
  const services: ServiceInterface[] = [];

  defaultEntitiesRepository.services.forEach((serviceDef) => {
    if (evaluateCondition(serviceDef.enabled.condition, metaData)) {
      // Properly cast the entity to ServiceInterface and add isStaticGenerated flag
      const service = serviceDef.entity as unknown as ServiceInterface;
      services.push({
        ...service,
        isStaticGenerated: true, // Services from repository are statically generated
        updated: false,
      });
    }
  });

  return services;
}

/**
 * Load middlewares from repository based on metadata conditions
 */
export function loadMiddlewaresFromRepository(metaData?: MetaDataInterface): MiddlewareInterface[] {
  const middlewares: MiddlewareInterface[] = [];

  defaultEntitiesRepository.middlewares.forEach((middlewareDef) => {
    if (evaluateCondition(middlewareDef.enabled.condition, metaData)) {
      const middleware = middlewareDef.entity as any;
      
      // Convert middlewareType string to enum
      // Create a new object to avoid mutating read-only properties
      let processedMiddleware: any;
      if (typeof middleware.middlewareType === "string") {
        // Find the enum value that matches the string
        const typeValue = Object.values(MiddlewareType).find(
          (value) => value === middleware.middlewareType
        );
        processedMiddleware = {
          ...middleware,
          middlewareType: (typeValue as MiddlewareType) || MiddlewareType.CUSTOM,
        };
      } else {
        processedMiddleware = { ...middleware };
      }
      
      // Add isStaticGenerated flag - middlewares from repository are statically generated
      processedMiddleware.isStaticGenerated = true;
      processedMiddleware.updated = false;
      
      middlewares.push(processedMiddleware as unknown as MiddlewareInterface);
    }
  });

  return middlewares;
}

