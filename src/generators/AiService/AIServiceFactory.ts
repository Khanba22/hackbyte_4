import { ModelConfig, AIModelProvider } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { AIService } from "./AIService";
import GeminiAIService from "./GeminiAIService";
import ClaudeAIService from "./ClaudeAIService";
import GroqAIService from "./GroqAIService";
import { logM } from '@/managers/LogManager';

/**
 * Factory class to create appropriate AI service based on model configuration
 */
export class AIServiceFactory {
  private static readonly DEFAULT_MODEL = AIModelProvider.GEMINI;
  private static readonly DEFAULT_API_KEY_MAP: Record<AIModelProvider, string | undefined> = {
    [AIModelProvider.GEMINI]: process.env.GEMINI_KEY || process.env.GEMINI_API_KEY,
    [AIModelProvider.CLAUDE]: process.env.CLAUDE_KEY || process.env.ANTHROPIC_API_KEY,
    [AIModelProvider.GROQ]: process.env.GROQ_KEY || process.env.GROQ_API_KEY,
  };

  /**
   * Create an AI service instance based on the provided configuration
   * @param systemPrompt System prompt for the AI
   * @param modelConfig Optional model configuration (model type and API key)
   * @returns AIService instance
   */
  static createService(
    systemPrompt: string,
    modelConfig?: ModelConfig
  ): AIService {
    // Determine which model to use (default to Gemini)
    const modelProvider = (modelConfig?.model || this.DEFAULT_MODEL) as AIModelProvider;
    
    // Determine API key: use provided key, or fall back to environment variable
    const apiKey = modelConfig?.apiKey || this.DEFAULT_API_KEY_MAP[modelProvider] || "";

    // Log the selected provider
    logM.log(`[AIServiceFactory] Creating service for provider: ${modelProvider}`);
    
    if (!apiKey) {
      logM.warn(
        `[AIServiceFactory] No API key found for ${modelProvider}. ` +
        `Provide apiKey in modelConfig or set environment variable.`
      );
    }

    // Create and return the appropriate service
    switch (modelProvider) {
      case AIModelProvider.GEMINI:
        return new GeminiAIService(systemPrompt, apiKey);
      
      case AIModelProvider.CLAUDE:
        return new ClaudeAIService(systemPrompt, apiKey);
      
      case AIModelProvider.GROQ:
        return new GroqAIService(systemPrompt, apiKey);
      
      default:
        logM.warn(
          `[AIServiceFactory] Unknown model provider: ${modelProvider}. Falling back to Gemini.`
        );
        return new GeminiAIService(
          systemPrompt,
          this.DEFAULT_API_KEY_MAP[AIModelProvider.GEMINI] || ""
        );
    }
  }

  /**
   * Get the default model provider
   */
  static getDefaultModel(): AIModelProvider {
    return this.DEFAULT_MODEL;
  }

  /**
   * Check if a model provider is supported
   */
  static isSupported(model: string): boolean {
    return Object.values(AIModelProvider).includes(model as AIModelProvider);
  }
}

