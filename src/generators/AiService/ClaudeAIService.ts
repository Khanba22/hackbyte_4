// TODO: Install Claude SDK when available
// npm install @anthropic-ai/sdk

import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";
import { AIService } from "./AIService";
import { logM } from '@/managers/LogManager';

const CLAUDE_KEY = process.env.CLAUDE_KEY || process.env.ANTHROPIC_API_KEY;
if (!CLAUDE_KEY) {
  logM.warn("[ClaudeAIService] No CLAUDE_KEY/ANTHROPIC_API_KEY found in environment.");
}

/**
 * Claude AI Service implementation
 * NOTE: This is a placeholder implementation. Install @anthropic-ai/sdk to use Claude.
 */
class ClaudeAIService extends AIService {
  constructor(systemPrompt: string, apiKey: string = CLAUDE_KEY ?? "") {
    super(systemPrompt, apiKey);
    
    if (!apiKey) {
      logM.warn("[ClaudeAIService] Initialising without API key. Calls will fail.");
    }
    
    // TODO: Initialize Claude client when SDK is installed
    // Example:
    // import Anthropic from "@anthropic-ai/sdk";
    // this.client = new Anthropic({ apiKey: this.apiKey });
  }

  async generateText(
    userPrompt: string,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    // TODO: Implement Claude text generation
    // Example implementation:
    /*
    const messages = [
      ...additionalMessages.map(msg => ({
        role: msg.role === "model" ? "assistant" : msg.role,
        content: msg.parts.map(p => p.text).join("")
      })),
      {
        role: "user",
        content: userPrompt
      }
    ];

    const response = await this.client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 8192,
      system: this.systemPrompt,
      messages
    });

    return response.content[0].text;
    */
    
    throw new Error(
      "[ClaudeAIService] Claude SDK not installed. Install @anthropic-ai/sdk to use Claude."
    );
  }

  async generateJSONData(
    userPrompt: string,
    schema?: unknown,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    // TODO: Implement Claude JSON generation
    // Claude supports JSON mode in newer models
    // Example implementation similar to generateText but with JSON formatting instructions
    
    throw new Error(
      "[ClaudeAIService] Claude SDK not installed. Install @anthropic-ai/sdk to use Claude."
    );
  }
}

export default ClaudeAIService;

