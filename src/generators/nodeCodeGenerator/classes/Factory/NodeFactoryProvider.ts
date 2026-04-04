import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { FactoryProviderInterface } from '@/generators/coreGenerator/interfaces/FactoryProviderInterface';
import ModelCodeFactory from './ModelCodeFactory';
import DbCodeFactory from './DbCodeFactory';
import ControllerFactory from './ControllerFactory';
import ServiceCodeFactory from './ServiceCodeFactory';
import MiddleWareFactory from './MiddleWareFactory';
import ValidatorFactory from './ValidatorFactory';
import InterfaceFactory from './InterfaceFactory';
import IndexCodeFactory from './IndexCodeFactory';
import AuthFactory from './AuthFactory';
import CloudFactory from './CloudFactory';
import TestFactory from './TestFactory';
import ComprehensiveTestFactory from './ComprehensiveTestFactory';
import RouteFactory from './RouteFactory';
import SeedScriptFactory from './SeedScriptFactory';
import RBACFactory from './RBACFactory';

class NodeFactoryProvider implements FactoryProviderInterface {
  createCRUDFactories(models: ModelInterface[], metadata: MetaDataInterface) {
    return [
      new ModelCodeFactory(models, metadata),
      new DbCodeFactory(models, metadata),
      new ControllerFactory(models, metadata),
      new ServiceCodeFactory(models, metadata),
      new MiddleWareFactory(models, metadata),
      new TestFactory(models, metadata),
      new ValidatorFactory(models, metadata),
      new InterfaceFactory(models, metadata),
      new IndexCodeFactory(models, metadata),
      new AuthFactory(models, metadata),
      new CloudFactory(models, metadata),
      // RBAC factory - generates RBAC configuration and schema files
      new RBACFactory(models, metadata),
      // Seed script factory - generates database seeding scripts
      new SeedScriptFactory(models, metadata),
      // Comprehensive test factory - generates complete API testing suite
      new ComprehensiveTestFactory(models, metadata),
    ];
  }

  createRouteFactory(models: ModelInterface[], metadata: MetaDataInterface) {
    return new RouteFactory(models, metadata);
  }

  createIndexFactory(models: ModelInterface[], metadata: MetaDataInterface) {
    return new IndexCodeFactory(models, metadata);
  }

  getPackageFileName(): string {
    return 'package.json';
  }

  getPackageFilePath(): string {
    return '';
  }
}

export default NodeFactoryProvider;

