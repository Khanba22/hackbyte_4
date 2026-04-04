import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { CodeFactoryInterface } from "@/interfaces/codeGeneratorInterfaces/CodeFactoryInterface";

/**
 * Base class for all code generators (Python, Node.js, etc.)
 * Provides common structure for generating code files from models and metadata.
 */
class CodeFactory implements CodeFactoryInterface {
  models: ModelInterface[] = [];
  metaData: MetaDataInterface = {} as MetaDataInterface;

  constructor(models: ModelInterface[], metaData: MetaDataInterface) {
    this.models = models;
    this.metaData = metaData;
  }

  generateCode(): CodeDataInterface[] {
    return [];
  }
}

export default CodeFactory;












