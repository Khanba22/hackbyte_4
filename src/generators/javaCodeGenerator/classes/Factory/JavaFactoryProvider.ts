import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { FactoryProviderInterface } from '@/generators/coreGenerator/interfaces/FactoryProviderInterface';
import JavaBoilerPlateFactory from './JavaBoilerPlateFactory';
import JavaEntityFactory from './JavaEntityFactory';
import JavaRepositoryFactory from './JavaRepositoryFactory';
import JavaServiceFactory from './JavaServiceFactory';
import JavaControllerFactory from './JavaControllerFactory';
import JavaDTOFactory from './JavaDTOFactory';
import JavaConfigFactory from './JavaConfigFactory';
import JavaCommonFactory from './JavaCommonFactory';
import JavaRouteFactory from './JavaRouteFactory';
import JavaAuthFactory from './JavaAuthFactory';
import JavaFileServiceFactory from './JavaFileServiceFactory';
import JavaRBACFactory from './JavaRBACFactory';

/**
 * Factory provider for Java/Spring Boot code generation.
 * Implements the same FactoryProviderInterface used by Node.js and Python providers.
 */
class JavaFactoryProvider implements FactoryProviderInterface {
  createCRUDFactories(models: ModelInterface[], metadata: MetaDataInterface) {
    return [
      // Boilerplate (pom.xml, Application.java, application.yml)
      new JavaBoilerPlateFactory(models, metadata),
      // Common infrastructure (exceptions, ApiResponse, base classes)
      new JavaCommonFactory(models, metadata),
      // Configuration classes (DatabaseConfig, WebConfig, SwaggerConfig, BeanConfig)
      new JavaConfigFactory(models, metadata),
      // Optional integrations
      new JavaAuthFactory(models, metadata),
      new JavaFileServiceFactory(models, metadata),
      new JavaRBACFactory(models, metadata),
      // Per-model factories
      new JavaEntityFactory(models, metadata),
      new JavaRepositoryFactory(models, metadata),
      new JavaServiceFactory(models, metadata),
      new JavaControllerFactory(models, metadata),
      new JavaDTOFactory(models, metadata),
    ];
  }

  createRouteFactory(models: ModelInterface[], metadata: MetaDataInterface) {
    // Spring Boot handles routing via annotations — no separate route files
    return new JavaRouteFactory(models, metadata);
  }

  createIndexFactory(models: ModelInterface[], metadata: MetaDataInterface) {
    // For Java, the "index" factory is the boilerplate factory (generates pom.xml)
    return new JavaBoilerPlateFactory(models, metadata);
  }

  getPackageFileName(): string {
    return 'pom.xml';
  }

  getPackageFilePath(): string {
    return '';
  }
}

export default JavaFactoryProvider;
