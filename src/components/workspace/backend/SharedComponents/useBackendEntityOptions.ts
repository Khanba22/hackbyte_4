/**
 * Hook for getting available entity options for dropdowns
 * Provides reactive access to available models, services, middleware, and functions
 * Used by UI components to populate selection dropdowns with only valid options
 */

import { useMemo, useContext } from 'react';
import { StateManagerContext } from '@/context/StateManagerContext';
import { useSystemState } from '@/hooks/useStateManagement';
import { BackendModel } from '@/data/backendViewData';
import { ServiceInterface } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface } from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { EndPointInterface } from '@/interfaces/entities/entity_blueprints/EndPointInterface';

export interface EntityOption {
  id: string;
  name: string;
  label?: string;
  description?: string;
  type: 'model' | 'service' | 'middleware' | 'function' | 'endpoint';
  color?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export interface ModelOption extends EntityOption {
  type: 'model';
  schema?: Record<string, string>;
  fields?: string[];
}

export interface ServiceOption extends EntityOption {
  type: 'service';
  isSingleton?: boolean;
  functionCount?: number;
  functions?: FunctionInterface[];
}

export interface MiddlewareOption extends EntityOption {
  type: 'middleware';
  middlewareType?: string;
  enabled?: boolean;
}

export interface FunctionOption extends EntityOption {
  type: 'function';
  attachmentType?: string;
  isAsync?: boolean;
  inputParams?: number;
}

export interface EndpointOption extends EntityOption {
  type: 'endpoint';
  method?: string;
  path?: string;
}

export interface BackendEntityOptions {
  // Available options
  models: ModelOption[];
  services: ServiceOption[];
  middlewares: MiddlewareOption[];
  functions: FunctionOption[];
  endpoints: EndpointOption[];

  // Lookup helpers
  getModelById: (id: string) => ModelOption | undefined;
  getServiceById: (id: string) => ServiceOption | undefined;
  getMiddlewareById: (id: string) => MiddlewareOption | undefined;
  getFunctionById: (id: string) => FunctionOption | undefined;
  getEndpointById: (id: string) => EndpointOption | undefined;

  // Filtered options (exclude already selected)
  getAvailableModels: (excludeIds?: string[]) => ModelOption[];
  getAvailableServices: (excludeIds?: string[]) => ServiceOption[];
  getAvailableMiddlewares: (excludeIds?: string[]) => MiddlewareOption[];
  getAvailableFunctions: (excludeIds?: string[], attachmentType?: string) => FunctionOption[];

  // Get functions by service
  getFunctionsForService: (serviceId: string) => FunctionOption[];

  // Check if entity exists
  modelExists: (id: string) => boolean;
  serviceExists: (id: string) => boolean;
  middlewareExists: (id: string) => boolean;
  functionExists: (id: string) => boolean;

  // Loading state
  isLoading: boolean;
}

/**
 * Hook to get available entity options for UI dropdowns
 * Automatically filters and formats entities from state manager
 */
export function useBackendEntityOptions(): BackendEntityOptions {
  const stateManagerContext = useContext(StateManagerContext);
  const { models, services, middlewares, functions, endpoints } = useSystemState();

  // Convert models to options
  const modelOptions = useMemo<ModelOption[]>(() => {
    return (models || []).map((model: BackendModel) => ({
      id: model.id,
      name: model.name,
      label: model.name,
      type: 'model' as const,
      schema: model.schema,
      fields: model.schema ? Object.keys(model.schema) : [],
    }));
  }, [models]);

  // Convert services to options
  const serviceOptions = useMemo<ServiceOption[]>(() => {
    return (services || []).map((service: ServiceInterface) => ({
      id: service.id,
      name: service.serviceName,
      label: service.serviceName,
      description: service.description,
      type: 'service' as const,
      isSingleton: service.isSingleton,
      functionCount: service.serviceFunctions?.length || 0,
      functions: service.serviceFunctions,
    }));
  }, [services]);

  // Convert middlewares to options
  const middlewareOptions = useMemo<MiddlewareOption[]>(() => {
    return (middlewares || []).map((middleware: MiddlewareInterface) => ({
      id: middleware.id,
      name: middleware.middlewareName,
      label: middleware.middlewareName,
      description: middleware.description,
      type: 'middleware' as const,
      middlewareType: middleware.middlewareType,
      enabled: middleware.enabled,
      disabled: !middleware.enabled,
      disabledReason: !middleware.enabled ? 'Middleware is disabled' : undefined,
    }));
  }, [middlewares]);

  // Convert functions to options (include both standalone and service functions)
  const functionOptions = useMemo<FunctionOption[]>(() => {
    const funcMap = new Map<string, FunctionOption>();

    // Add standalone functions
    (functions || []).forEach((func: FunctionInterface) => {
      funcMap.set(func.id, {
        id: func.id,
        name: func.functionName,
        label: func.functionName,
        description: func.description,
        type: 'function' as const,
        attachmentType: func.attachmentTypes?.[0],
        isAsync: func.isAsync,
        inputParams: func.inputParameters?.length || 0,
      });
    });

    // Also include service functions (functions embedded inside services)
    (services || []).forEach((service: ServiceInterface) => {
      (service.serviceFunctions || []).forEach((func: FunctionInterface) => {
        if (!funcMap.has(func.id)) {
          funcMap.set(func.id, {
            id: func.id,
            name: func.functionName,
            label: `${func.functionName} (${service.serviceName})`,
            description: func.description,
            type: 'function' as const,
            attachmentType: func.attachmentTypes?.[0],
            isAsync: func.isAsync,
            inputParams: func.inputParameters?.length || 0,
          });
        }
      });
    });

    return Array.from(funcMap.values());
  }, [functions, services]);

  // Convert endpoints to options
  const endpointOptions = useMemo<EndpointOption[]>(() => {
    return (endpoints || []).map((endpoint: EndPointInterface) => ({
      id: endpoint.id,
      name: endpoint.name,
      label: `${endpoint.method} ${endpoint.path}`,
      description: endpoint.description,
      type: 'endpoint' as const,
      method: endpoint.method,
      path: endpoint.path,
    }));
  }, [endpoints]);

  // Lookup helpers
  const getModelById = useMemo(() => {
    return (id: string) => modelOptions.find(m => m.id === id);
  }, [modelOptions]);

  const getServiceById = useMemo(() => {
    return (id: string) => serviceOptions.find(s => s.id === id);
  }, [serviceOptions]);

  const getMiddlewareById = useMemo(() => {
    return (id: string) => middlewareOptions.find(m => m.id === id);
  }, [middlewareOptions]);

  const getFunctionById = useMemo(() => {
    return (id: string) => functionOptions.find(f => f.id === id);
  }, [functionOptions]);

  const getEndpointById = useMemo(() => {
    return (id: string) => endpointOptions.find(e => e.id === id);
  }, [endpointOptions]);

  // Filtered options
  const getAvailableModels = useMemo(() => {
    return (excludeIds?: string[]) => {
      if (!excludeIds || excludeIds.length === 0) return modelOptions;
      return modelOptions.filter(m => !excludeIds.includes(m.id));
    };
  }, [modelOptions]);

  const getAvailableServices = useMemo(() => {
    return (excludeIds?: string[]) => {
      if (!excludeIds || excludeIds.length === 0) return serviceOptions;
      return serviceOptions.filter(s => !excludeIds.includes(s.id));
    };
  }, [serviceOptions]);

  const getAvailableMiddlewares = useMemo(() => {
    return (excludeIds?: string[]) => {
      if (!excludeIds || excludeIds.length === 0) return middlewareOptions;
      return middlewareOptions.filter(m => !excludeIds.includes(m.id));
    };
  }, [middlewareOptions]);

  const getAvailableFunctions = useMemo(() => {
    return (excludeIds?: string[], attachmentType?: string) => {
      let filtered = functionOptions;
      if (excludeIds && excludeIds.length > 0) {
        filtered = filtered.filter(f => !excludeIds.includes(f.id));
      }
      if (attachmentType) {
        filtered = filtered.filter(f => f.attachmentType === attachmentType);
      }
      return filtered;
    };
  }, [functionOptions]);

  // Get functions for a specific service
  const getFunctionsForService = useMemo(() => {
    return (serviceId: string) => {
      const service = serviceOptions.find(s => s.id === serviceId);
      if (!service?.functions) return [];
      return service.functions.map((func: FunctionInterface) => ({
        id: func.id,
        name: func.functionName,
        label: func.functionName,
        description: func.description,
        type: 'function' as const,
        attachmentType: func.attachmentTypes?.[0],
        isAsync: func.isAsync,
        inputParams: func.inputParameters?.length || 0,
      }));
    };
  }, [serviceOptions]);

  // Existence checks
  const modelExists = useMemo(() => {
    return (id: string) => modelOptions.some(m => m.id === id);
  }, [modelOptions]);

  const serviceExists = useMemo(() => {
    return (id: string) => serviceOptions.some(s => s.id === id);
  }, [serviceOptions]);

  const middlewareExists = useMemo(() => {
    return (id: string) => middlewareOptions.some(m => m.id === id);
  }, [middlewareOptions]);

  const functionExists = useMemo(() => {
    return (id: string) => functionOptions.some(f => f.id === id);
  }, [functionOptions]);

  return {
    models: modelOptions,
    services: serviceOptions,
    middlewares: middlewareOptions,
    functions: functionOptions,
    endpoints: endpointOptions,

    getModelById,
    getServiceById,
    getMiddlewareById,
    getFunctionById,
    getEndpointById,

    getAvailableModels,
    getAvailableServices,
    getAvailableMiddlewares,
    getAvailableFunctions,
    getFunctionsForService,

    modelExists,
    serviceExists,
    middlewareExists,
    functionExists,

    isLoading: stateManagerContext?.isLoading ?? false,
  };
}

export default useBackendEntityOptions;

