import AIGenerator from "./AiGenerator";
import { BACKEND_ENTITIES_PROMPT } from "@/generators/coreGenerator/prompts/backendEntitiesPrompt";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";

class BackendEntitiesGenerator extends AIGenerator {
  constructor(modelConfig?: ModelConfig) {
    super(BACKEND_ENTITIES_PROMPT, undefined, modelConfig);
  }

  /**
   * Generate backend entities with models as context
   */
  async generateBackendEntities(
    srsText: string,
    models: ModelInterface[],
    schema?: unknown
  ): Promise<string> {
    // Build models context string
    const modelsContext = models.length > 0
      ? models.map(model => {
          const props = model.properties.map(p => 
            `    - ${p.name}: ${p.type}${p.reference ? ` (references ${p.reference})` : ''}${p.required ? ' (required)' : ''}`
          ).join('\n');
          return `  ${model.name}:\n${props}`;
        }).join('\n\n')
      : 'No models available.';

    // Replace {MODELS_CONTEXT} placeholder in prompt
    const promptWithContext = this.systemPrompt.replace('{MODELS_CONTEXT}', modelsContext);

    // Temporarily update system prompt
    const originalPrompt = this.systemPrompt;
    this.systemPrompt = promptWithContext;

    try {
      const result = await this.generateJSONData(srsText, schema);
      return result;
    } finally {
      // Restore original prompt
      this.systemPrompt = originalPrompt;
    }
  }
}

export default BackendEntitiesGenerator;

