// Install dependencies:
// npm install @google/genai mime
// npm install -D @types/node
// import dotenv from "dotenv"
// dotenv.config()

const GEMINI_KEY = process.env.GEMINI_KEY || process.env.GEMINI_API_KEY;
if (!GEMINI_KEY) {
  logM.warn("[GeminiAIService] No GEMINI_KEY/GEMINI_API_KEY found in environment.");
}

import { GoogleGenAI } from "@google/genai";
import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";
import { AIService } from "./AIService";
import { writeFileSync } from "fs";
import { CODE_GEN_CONFIG } from "@/constants/codeGenConfig";
import { logM } from '@/managers/LogManager';

/**
 * Recursively removes empty objects from a given object.
 * This is a workaround for a known issue where the API rejects schemas with empty object definitions.
 * @param obj The object to clean.
 * @returns The cleaned object.
 */
function removeEmptyObjects(obj: any): any {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(removeEmptyObjects).filter(item => item !== undefined);
  }
  const newObj: any = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = removeEmptyObjects(obj[key]);
      if (typeof value === 'object' && value !== null && Object.keys(value).length === 0) {
        continue;
      }
      newObj[key] = value;
    }
  }
  return newObj;
}

class GeminiAIService extends AIService {
  private ai: GoogleGenAI;
  private config: any;

  constructor(systemPrompt: string, apiKey: string = GEMINI_KEY ?? "") {
    super(systemPrompt, apiKey);

    if (!apiKey) {
      logM.warn("[GeminiAIService] Initialising without API key. Calls will fail.");
    }

    this.config = {
      systemInstruction: [{ text: this.systemPrompt }],
      temperature: 0.7, // Lower for more focused, consistent responses
      responseMimeType: 'application/json',
      topP: 0.95,
      topK: 40
    };

    this.ai = new GoogleGenAI({
      apiKey: this.apiKey,
    });
  }

  async generateText(
    userPrompt: string,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    try {
      const model = "gemini-2.5-flash";

      const contents: MessageContent[] = [
        {
          role: "user",
          parts: [{ text: this.systemPrompt }],
        },
        {
          role: "model",
          parts: [
            {
              text: "I understand the system instructions. I'm ready to help you with your request.",
            },
          ],
        },
        ...additionalMessages,
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ];


      const response = await this.ai.models.generateContent({
        model,
        contents,
        config: this.config,
      });

      const fullResponse =
        response.candidates
          ?.map((candidate: any) =>
            candidate.content.parts
              .map((part: any) => part.text ?? "")
              .join("")
          )
          .join("\n") ?? "";

      return fullResponse;
    } catch (error) {
      logM.error("Error in generateText:", error);
      throw new Error(
        `AI generation failed: ${error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async generateJSONData(
    userPrompt: string,
    schema?: unknown,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    const model = "gemini-2.5-flash";
    const maxRetries = 2;
    let attempt = 0;

    // Clean the schema before sending it to the API
    const cleanedSchema = schema ? removeEmptyObjects(schema) : undefined;

    while (attempt < maxRetries) {
      attempt++;

      try {
        const contents: MessageContent[] = [
          {
            role: "user",
            parts: [{ text: this.systemPrompt }],
          },
          {
            role: "model",
            parts: [
              {
                text: "I understand the system instructions. I'm ready to help you with your request.",
              },
            ],
          },
          ...additionalMessages,
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ];

        const response = await this.ai.models.generateContent({
          model,
          contents,
          config: {
            ...this.config,
            responseMimeType: "application/json",
            ...(cleanedSchema ? { responseSchema: cleanedSchema as any } : {}),
          } as any,
        } as any);

        // Check finish reason
        const finishReason = response.candidates?.[0]?.finishReason;

        const fullResponse =
          response.candidates
            ?.map((cand: any) =>
              (cand.content?.parts ?? [])
                .map((p: any) => p.text ?? "")
                .join("")
            )
            .join("\n") ?? "";

        // Detect incomplete response (check both enum and string values for compatibility)
        const isIncomplete = finishReason && (
          String(finishReason).includes('MAX_TOKENS') ||
          String(finishReason).includes('LENGTH') ||
          String(finishReason).includes('MAX_OUTPUT_TOKENS')
        );

        if (isIncomplete) {
          logM.warn(`⚠️  [GeminiAIService] Response truncated due to token limit (attempt ${attempt}/${maxRetries})`);
          logM.warn(`   Finish reason: ${finishReason}`);
          logM.warn(`   Response length: ${fullResponse.length} characters`);

          // Try to validate if it's complete JSON
          const isCompleteJSON = this.isCompleteJSON(fullResponse);

          if (!isCompleteJSON && attempt < maxRetries) {
            logM.log(`   🔄 Retrying with continuation prompt...`);

            // Add the incomplete response to additionalMessages and ask to continue
            additionalMessages.push(
              {
                role: "user",
                parts: [{ text: userPrompt }],
              },
              {
                role: "model",
                parts: [{ text: fullResponse }],
              },
              {
                role: "user",
                parts: [{ text: "The response was incomplete. Please continue from where you left off and complete the JSON response. Start with the exact continuation (don't repeat what you already provided)." }],
              }
            );
            continue; // Retry
          } else if (isCompleteJSON) {
            logM.success(`   ✅ Response is complete despite MAX_TOKENS finish reason`);
            return fullResponse;
          } else {
            logM.error(`   ❌ Unable to get complete response after ${maxRetries} attempts`);
            throw new Error(`Response incomplete after ${maxRetries} retries. Consider splitting the task into smaller parts.`);
          }
        }

        // Success - return the response
        return fullResponse;

      } catch (error) {
        if (attempt >= maxRetries) {
          logM.error("Error in generateJSONData after retries:", error);
          throw new Error(
            `AI generation failed after ${maxRetries} attempts: ${error instanceof Error ? error.message : "Unknown error"
            }`
          );
        }
        logM.warn(`⚠️  Attempt ${attempt} failed, retrying...`);
        await this.delay(1000 * attempt); // Exponential backoff
      }
    }

    throw new Error("Failed to generate response");
  }

  /**
   * Check if a JSON string is complete (has balanced braces/brackets)
   */
  private isCompleteJSON(jsonString: string): boolean {
    try {
      JSON.parse(jsonString);
      return true;
    } catch (error) {
      // If parsing fails, check if it's due to incomplete structure
      const trimmed = jsonString.trim();
      if (!trimmed) return false;

      // Count brackets and braces
      let braceCount = 0;
      let bracketCount = 0;
      let inString = false;
      let escapeNext = false;

      for (let i = 0; i < trimmed.length; i++) {
        const char = trimmed[i];

        if (escapeNext) {
          escapeNext = false;
          continue;
        }

        if (char === '\\') {
          escapeNext = true;
          continue;
        }

        if (char === '"' && !escapeNext) {
          inString = !inString;
          continue;
        }

        if (!inString) {
          if (char === '{') braceCount++;
          if (char === '}') braceCount--;
          if (char === '[') bracketCount++;
          if (char === ']') bracketCount--;
        }
      }

      // Complete if all brackets/braces are balanced
      const isBalanced = braceCount === 0 && bracketCount === 0;

      if (!isBalanced) {
        logM.warn(`   📊 JSON Structure Check: braces=${braceCount}, brackets=${bracketCount} (should be 0)`);
      }

      return isBalanced;
    }
  }

  /**
   * Delay helper for retries
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default GeminiAIService;
