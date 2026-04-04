import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { AIService } from "@/generators/AiService/AIService";
import { AIServiceFactory } from "@/generators/AiService/AIServiceFactory";

/**
 * AIGenerator class that delegates to specific AI service implementations
 * Supports multiple AI providers (Gemini, Claude, Groq, etc.)
 */
class AIGenerator {
  protected aiService: AIService;
  protected systemPrompt: string;

  /**
   * Create an AIGenerator instance
   * @param systemPrompt The system prompt for the AI
   * @param apiKey Optional API key (deprecated - use modelConfig instead)
   * @param modelConfig Optional model configuration (model type and API key)
   */
  constructor(
    systemPrompt: string,
    apiKey?: string,
    modelConfig?: ModelConfig
  ) {
    this.systemPrompt = systemPrompt;

    // Handle backward compatibility: if apiKey is provided but modelConfig is not,
    // create a modelConfig with Gemini as the default model
    if (apiKey && !modelConfig) {
      modelConfig = {
        model: "gemini",
        apiKey: apiKey
      };
    }

    // Create the appropriate AI service using the factory
    this.aiService = AIServiceFactory.createService(systemPrompt, modelConfig);
  }

  /**
   * Update the system prompt for the AI service
   * @param newSystemPrompt The new system prompt to use
   */
  protected updateSystemPrompt(newSystemPrompt: string): void {
    this.systemPrompt = newSystemPrompt;
    this.aiService.setSystemPrompt(newSystemPrompt);
  }

  /**
   * Generate text response
   * @param userPrompt The user's prompt
   * @param additionalMessages Additional context messages
   * @returns Generated text
   */
  async generateText(
    userPrompt: string,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    return await this.aiService.generateText(userPrompt, additionalMessages);
  }

  /**
   * Generate JSON data
   * @param userPrompt The user's prompt
   * @param schema Optional JSON schema
   * @param additionalMessages Additional context messages
   * @returns Generated JSON as string
   */
  async generateJSONData(
    userPrompt: string,
    schema?: unknown,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    return await this.aiService.generateJSONData(userPrompt, schema, additionalMessages);
  }
}

export default AIGenerator;
