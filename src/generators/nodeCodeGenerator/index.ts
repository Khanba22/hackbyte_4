/**
 * Node.js Code Generator Module
 * 
 * Generates Node.js/Express/TypeScript backend code from models and metadata.
 */

// Factory Provider
export { default as NodeFactoryProvider } from './classes/Factory/NodeFactoryProvider';

// Factories
export { default as ModelCodeFactory } from './classes/Factory/ModelCodeFactory';
export { default as DbCodeFactory } from './classes/Factory/DbCodeFactory';
export { default as ControllerFactory } from './classes/Factory/ControllerFactory';
export { default as ServiceCodeFactory } from './classes/Factory/ServiceCodeFactory';
export { default as MiddleWareFactory } from './classes/Factory/MiddleWareFactory';
export { default as ValidatorFactory } from './classes/Factory/ValidatorFactory';
export { default as InterfaceFactory } from './classes/Factory/InterfaceFactory';
export { default as IndexCodeFactory } from './classes/Factory/IndexCodeFactory';
export { default as AuthFactory } from './classes/Factory/AuthFactory';
export { default as CloudFactory } from './classes/Factory/CloudFactory';
export { default as RouteFactory } from './classes/Factory/RouteFactory';
export { default as TestFactory } from './classes/Factory/TestFactory';
export { default as ComprehensiveTestFactory } from './classes/Factory/ComprehensiveTestFactory';
export { default as SeedScriptFactory } from './classes/Factory/SeedScriptFactory';

// Skeleton Builders
export { default as EndpointSkeletonBuilder } from './classes/skeletonBuilder/endpointSkeletonBuilder';
export { default as FunctionSkeletonBuilder } from './classes/skeletonBuilder/functionSkeletonBuilder';
export { default as MiddlewareSkeletonBuilder } from './classes/skeletonBuilder/middlwareSkeletonBuilder';
export { default as ServiceSkeletonBuilder } from './classes/skeletonBuilder/serviceSkeletonBuilder';

// Utilities (re-exported from coreGenerator)
export * from './utils/normalise';















