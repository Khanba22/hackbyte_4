import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { FactoryProviderInterface } from '@/generators/coreGenerator/interfaces/FactoryProviderInterface';
import PythonModelFactory from './PythonModelFactory';
import PythonDbCodeFactory from './PythonDbCodeFactory';
import PythonControllerFactory from './PythonControllerFactory';
import PythonServiceCodeFactory from './PythonServiceCodeFactory';
import PythonMiddlewareFactory from './PythonMiddlewareFactory';
import PythonSchemaFactory from './PythonSchemaFactory';
import PythonIndexCodeFactory from './PythonIndexCodeFactory';
import PythonAuthFactory from './PythonAuthFactory';
import PythonCloudFactory from './PythonCloudFactory';
import PythonRouteFactory from './PythonRouteFactory';
import PythonSeedScriptFactory from './PythonSeedScriptFactory';
import PythonComprehensiveTestFactory from './PythonComprehensiveTestFactory';
import PythonRBACFactory from './PythonRBACFactory';

class PythonFactoryProvider implements FactoryProviderInterface {
  createCRUDFactories(models: ModelInterface[], metadata: MetaDataInterface) {
    return [
      new PythonModelFactory(models, metadata),
      new PythonDbCodeFactory(models, metadata),
      new PythonControllerFactory(models, metadata),
      new PythonServiceCodeFactory(models, metadata),
      new PythonMiddlewareFactory(models, metadata),
      new PythonSchemaFactory(models, metadata),
      new PythonIndexCodeFactory(models, metadata),
      new PythonAuthFactory(models, metadata),
      new PythonCloudFactory(models, metadata),
      // RBAC factory - generates RBAC configuration and schema files
      new PythonRBACFactory(models, metadata),
      // Seed script factory - generates database seeding scripts
      new PythonSeedScriptFactory(models, metadata),
      // Comprehensive test factory - generates complete API testing suite
      new PythonComprehensiveTestFactory(models, metadata),
    ];
  }

  createRouteFactory(models: ModelInterface[], metadata: MetaDataInterface) {
    return new PythonRouteFactory(models, metadata);
  }

  createIndexFactory(models: ModelInterface[], metadata: MetaDataInterface) {
    return new PythonIndexCodeFactory(models, metadata);
  }

  getPackageFileName(): string {
    return 'requirements.txt';
  }

  getPackageFilePath(): string {
    return '';
  }
}

export default PythonFactoryProvider;

