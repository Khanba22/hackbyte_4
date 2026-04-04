/**
 * Java Code Generator Module
 *
 * Generates Java/Spring Boot backend code from models and metadata.
 */

// Factory Provider
export { default as JavaFactoryProvider } from './classes/Factory/JavaFactoryProvider';

// Factories
export { default as JavaBoilerPlateFactory } from './classes/Factory/JavaBoilerPlateFactory';
export { default as JavaEntityFactory } from './classes/Factory/JavaEntityFactory';
export { default as JavaRepositoryFactory } from './classes/Factory/JavaRepositoryFactory';
export { default as JavaServiceFactory } from './classes/Factory/JavaServiceFactory';
export { default as JavaControllerFactory } from './classes/Factory/JavaControllerFactory';
export { default as JavaDTOFactory } from './classes/Factory/JavaDTOFactory';
export { default as JavaConfigFactory } from './classes/Factory/JavaConfigFactory';
export { default as JavaCommonFactory } from './classes/Factory/JavaCommonFactory';
export { default as JavaRouteFactory } from './classes/Factory/JavaRouteFactory';
export { default as JavaAuthFactory } from './classes/Factory/JavaAuthFactory';
export { default as JavaFileServiceFactory } from './classes/Factory/JavaFileServiceFactory';
export { default as JavaRBACFactory } from './classes/Factory/JavaRBACFactory';

// Utilities
export * from './utils/javaTypeMapper';

// Prompts
export * from './prompts';
