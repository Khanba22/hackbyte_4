// Install dependencies:
// npm install @google/genai mime
// npm install -D @types/node
import dotenv from "dotenv"
dotenv.config()

const GEMINI_KEY = process.env.GEMINI_KEY;
console.log("Gemini Key", GEMINI_KEY,)

import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import { MessageContent } from "../../interfaces/MessageContent";

class AIGenerator {
  private apiKey: string;
  private ai: GoogleGenAI;
  private systemPrompt: string;

  constructor(systemPrompt: string, apiKey: string = GEMINI_KEY ?? "") {
    this.systemPrompt = systemPrompt;
    this.apiKey = apiKey;

    this.ai = new GoogleGenAI({
      apiKey: this.apiKey,
    });
  }

  async generateText(
    userPrompt: string,
    additionalMessages: MessageContent[] = []
  ): Promise<string> {
    try {
      const model = "gemini-2.0-flash";
  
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
      });
  
      const fullResponse =
        response.candidates
          ?.map((candidate: any) =>
            candidate.content.parts
              .map((part: any) => part.text ?? "")
              .join("")
          )
          .join("\n") ?? "";
  
      fs.writeFileSync("response.json", fullResponse);
      return fullResponse;
    } catch (error) {
      console.error("Error in generateText:", error);
      throw new Error(
        `AI generation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
  
}

export default AIGenerator;
