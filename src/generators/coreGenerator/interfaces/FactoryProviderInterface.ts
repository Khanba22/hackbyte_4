import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { CodeFactoryInterface } from '@/interfaces/codeGeneratorInterfaces/CodeFactoryInterface';
import { RouteRegisterInfo, SwaggerDocFragment } from '@/interfaces/codeGeneratorInterfaces/AIPipelineInterface';

/**
 * Interface for language-specific factory providers
 * Each language (Node.js, Python, etc.) implements this to provide their factories
 */
export interface FactoryProviderInterface {
  /**
   * Create all CRUD factories (excluding route factory)
   */
  createCRUDFactories(models: ModelInterface[], metadata: MetaDataInterface): CodeFactoryInterface[];

  /**
   * Create the route factory
   */
  createRouteFactory(models: ModelInterface[], metadata: MetaDataInterface): CodeFactoryInterface & {
    generateRoutesIndexWithAIRoutes?: (routes: RouteRegisterInfo[]) => string;
    generateSwaggerDocumentationWithAIDocs?: (swaggerDocs: SwaggerDocFragment) => string;
  };

  /**
   * Create the index factory (for package.json, requirements.txt, etc.)
   */
  createIndexFactory(models: ModelInterface[], metadata: MetaDataInterface): CodeFactoryInterface & {
    setExternalDependencies?: (deps: Record<string, string>) => void;
  };

  /**
   * Get the package.json/requirements.txt file name
   */
  getPackageFileName(): string;

  /**
   * Get the package file path (usually root or empty string)
   */
  getPackageFilePath(): string;
}

