/**
 * IntentAnalyzer - Layer 1 of Two-Layer AI Architecture
 * Analyzes user intent with minimal context (TOON format)
 * Returns JSON with relevant models and intent classification
 * Moved from src/generators/coreGenerator/classes/AIGenerators/IntentAnalyzer.ts
 */

import { ModelInterface } from "@/interfaces";
import AIGenerator from "@/generators/coreGenerator/classes/AIGenerators/AiGenerator";
import { intentAnalyzerPrompt, modelsToTOON } from "./prompts/intentAnalyzerPrompt";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";

export interface IntentAnalysisResult {
  intent: 'create_new' | 'modify_existing' | 'query_info' | 'chat';
  relevantModels: string[];
  affectedRelations: { from: string; field: string; to: string }[];
  needsFullContext: boolean;
  reasoning: string;
}

const intentAnalysisSchema = {
  type: "object",
  properties: {
    intent: {
      type: "string",
      enum: ["create_new", "modify_existing", "query_info", "chat"],
      description: "The type of user intent"
    },
    relevantModels: {
      type: "array",
      items: { type: "string" },
      description: "List of model names relevant to this request"
    },
    affectedRelations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          from: { type: "string" },
          field: { type: "string" },
          to: { type: "string" }
        },
        required: ["from", "field", "to"]
      },
      description: "Relations that may be affected"
    },
    needsFullContext: {
      type: "boolean",
      description: "Whether full model context is needed"
    },
    reasoning: {
      type: "string",
      description: "Brief explanation of the analysis"
    }
  },
  required: ["intent", "relevantModels", "needsFullContext", "reasoning"]
};

export class IntentAnalyzer extends AIGenerator {
  constructor(modelConfig?: ModelConfig) {
    super(intentAnalyzerPrompt, undefined, modelConfig);
  }

  /**
   * Analyze user intent and determine which models are relevant
   * Uses TOON format for compact context + conversation history
   */
  async analyze(
    userPrompt: string, 
    models: ModelInterface[],
    conversationHistory: { role: string; content: string }[] = []
  ): Promise<IntentAnalysisResult> {
    try {
      // Convert models to TOON format
      const toonContext = modelsToTOON(models);
      
      // Format conversation history for Layer 1
      const historyContext = this.formatHistoryForLayer1(conversationHistory);
      
      // Log Layer 1 input
      console.log("═══════════════════════════════════════════════════════════");
      console.log("[IntentAnalyzer] LAYER 1 - Intent Analysis");
      console.log("───────────────────────────────────────────────────────────");
      console.log(`[IntentAnalyzer] User Prompt: "${userPrompt}"`);
      console.log(`[IntentAnalyzer] Model Count: ${models.length}`);
      console.log(`[IntentAnalyzer] History Messages: ${conversationHistory.length}`);
      console.log(`[IntentAnalyzer] TOON Context (${toonContext.length} chars)`);
      console.log("───────────────────────────────────────────────────────────");

      // Construct the analysis prompt WITH HISTORY
      const analysisPrompt = `
${historyContext}

## CURRENT USER REQUEST
"${userPrompt}"

## AVAILABLE MODELS (TOON Format)
${toonContext}

## YOUR TASK
1. Look at the conversation history to understand FULL CONTEXT
2. If user says "choose yourself", "your choice", etc., refer to what they asked in PREVIOUS messages
3. Identify which models are relevant based on BOTH history and current request
4. Output JSON only.`;

      // Call AI with lightweight context
      const response = await super.generateJSONData(analysisPrompt, intentAnalysisSchema);
      
      // Parse result
      let result: IntentAnalysisResult;
      try {
        result = JSON.parse(response);
      } catch (parseError) {
        console.error("[IntentAnalyzer] Failed to parse AI response:", response);
        // Fallback to full context
        return this.fallbackResult("Failed to parse AI response");
      }

      // Log Layer 1 output
      console.log("[IntentAnalyzer] Analysis Result:");
      console.log(`  Intent: ${result.intent}`);
      console.log(`  Relevant Models: [${result.relevantModels.join(", ")}]`);
      console.log(`  Needs Full Context: ${result.needsFullContext}`);
      console.log(`  Reasoning: ${result.reasoning}`);
      if (result.affectedRelations?.length > 0) {
        console.log(`  Affected Relations:`);
        result.affectedRelations.forEach(rel => {
          console.log(`    - ${rel.from}.${rel.field} → ${rel.to}`);
        });
      }
      console.log("═══════════════════════════════════════════════════════════");

      return result;
    } catch (error) {
      console.error("[IntentAnalyzer] Error during analysis:", error);
      return this.fallbackResult("Error during intent analysis");
    }
  }

  /**
   * Format conversation history for Layer 1 analysis
   */
  private formatHistoryForLayer1(history: { role: string; content: string }[]): string {
    if (!history || history.length === 0) {
      return "";
    }

    const formatted = history
      .slice(-10) // Last 10 messages
      .map(msg => {
        const role = msg.role === "user" ? "User" : "Assistant";
        const content = msg.content.length > 300 
          ? msg.content.substring(0, 300) + "..." 
          : msg.content;
        return `${role}: ${content}`;
      })
      .join("\n");

    return `## CONVERSATION HISTORY (Last ${history.length} messages)
⚠️ IMPORTANT: If user says "choose yourself", "your choice", "add them", etc., look at what they asked in previous messages!

${formatted}`;
  }

  /**
   * Fallback result when analysis fails
   * Returns needsFullContext: true to ensure query generation still works
   */
  private fallbackResult(reason: string): IntentAnalysisResult {
    console.warn(`[IntentAnalyzer] Using fallback: ${reason}`);
    return {
      intent: 'modify_existing',
      relevantModels: [],
      affectedRelations: [],
      needsFullContext: true,
      reasoning: `Fallback: ${reason}`
    };
  }
}

export default IntentAnalyzer;

