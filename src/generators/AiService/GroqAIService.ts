// TODO: Install Groq SDK when available
// npm install groq-sdk

import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";
import { AIService } from "./AIService";
import { logM } from '@/managers/LogManager';

const GROQ_KEY = process.env.GROQ_KEY || process.env.GROQ_API_KEY;
if (!GROQ_KEY) {
  logM.warn("[GroqAIService] No GROQ_KEY/GROQ_API_KEY found in environment.");
}

/**
 * Groq AI Service implementation
 * NOTE: This is a placeholder implementation. Install groq-sdk to use Groq.
 */
class GroqAIService extends AIService {
  constructor(systemPrompt: string, apiKey: string = GROQ_KEY ?? "") {
    super(systemPrompt, apiKey);
    
    if (!apiKey) {
      logM.warn("[GroqAIService] Initialising without API key. Calls will fail.");
    }
    
    // TODO: Initialize Groq client when SDK is installed
    // Example:
    // import Groq from "groq-sdk";
    // this.client = new Groq({ apiKey: this.apiKey });
  }

  async generateText(
    userPrompt: string,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    // TODO: Implement Groq text generation
    // Example implementation:
    /*
    const messages = [
      {
        role: "system",
        content: this.systemPrompt
      },
      ...additionalMessages.map(msg => ({
        role: msg.role === "model" ? "assistant" : msg.role,
        content: msg.parts.map(p => p.text).join("")
      })),
      {
        role: "user",
        content: userPrompt
      }
    ];

    const response = await this.client.chat.completions.create({
      model: "llama-3.3-70b-versatile", // or other Groq models
      messages,
      temperature: 1.0,
    });

    return response.choices[0]?.message?.content || "";
    */
    
    throw new Error(
      "[GroqAIService] Groq SDK not installed. Install groq-sdk to use Groq."
    );
  }

  async generateJSONData(
    userPrompt: string,
    schema?: unknown,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    // TODO: Implement Groq JSON generation
    // Groq supports JSON mode via response_format parameter
    // Example implementation:
    /*
    const messages = [
      {
        role: "system",
        content: this.systemPrompt + "\n\nRespond with valid JSON only."
      },
      ...additionalMessages.map(msg => ({
        role: msg.role === "model" ? "assistant" : msg.role,
        content: msg.parts.map(p => p.text).join("")
      })),
      {
        role: "user",
        content: userPrompt
      }
    ];

    const response = await this.client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature: 1.0,
      response_format: { type: "json_object" }
    });

    return response.choices[0]?.message?.content || "{}";
    */
    
    throw new Error(
      "[GroqAIService] Groq SDK not installed. Install groq-sdk to use Groq."
    );
  }
}

export default GroqAIService;

