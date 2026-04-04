/**
 * Database Chat Service
 * Frontend service for interacting with the Database Chat API
 * Supports iterative schema design with auto-continuation
 */

import { ModelInterface } from "@/interfaces";
import { ChatService } from "@/interfaces/dashboard/ChatInterfaces";
import { ChatMessage } from "@/interfaces/dashboard/ChatInterfaces";
import { ExternalControllerQuery } from "@/interfaces/contextInterfaces/ExternalControllerContext";

export interface ChatResponse {
  reply: string;
  queries: ExternalControllerQuery[];
  mode: "chat" | "builder";
  isComplete: boolean;
  requiresExecution: boolean;
  nextAction: 'execute_queries' | 'continue' | 'done';
  schemaQuality?: {
    normalForm: '1NF' | '2NF' | '3NF' | 'BCNF';
    score: number;
    improvements: string[];
  };
}

export function createChatService(): ChatService & {
  sendMessageWithLoop: (
    projectId: string,
    content: string,
    currentModels: ModelInterface[],
    executeQueries: (queries: ExternalControllerQuery[]) => Promise<{ success: boolean; updatedModels: ModelInterface[] }>,
    onProgress?: (message: string, iteration: number) => void,
    maxIterations?: number
  ) => Promise<ChatResponse>;
} {
  const sendMessage = async (projectId: string, content: string, currentModels: ModelInterface[]): Promise<ChatResponse> => {
    const res = await fetch(`/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, message: content, currentModels }),
    });
    if (!res.ok) throw new Error("Failed to send message");
    const data = await res.json();
    console.log("[ChatService] Response:", data);
    return {
      reply: data.reply as string,
      queries: data.queries as ExternalControllerQuery[],
      mode: data.mode as "chat" | "builder",
      isComplete: data.isComplete ?? false,
      requiresExecution: data.requiresExecution ?? false,
      nextAction: data.nextAction ?? 'done',
      schemaQuality: data.schemaQuality
    };
  };

  return {
    async sendMessage(projectId: string, content: string, currentModels: ModelInterface[]) {
      const response = await sendMessage(projectId, content, currentModels);
      // Return legacy format for backwards compatibility
      return { 
        reply: response.reply, 
        queries: response.queries, 
        mode: response.mode 
      };
    },

    /**
     * Send message with auto-looping until task is complete
     */
    async sendMessageWithLoop(
      projectId: string,
      content: string,
      currentModels: ModelInterface[],
      executeQueries: (queries: ExternalControllerQuery[]) => Promise<{ success: boolean; updatedModels: ModelInterface[] }>,
      onProgress?: (message: string, iteration: number) => void,
      maxIterations: number = 5
    ): Promise<ChatResponse> {
      let models = currentModels;
      let iteration = 0;
      let lastResponse: ChatResponse | null = null;
      let message = content;

      console.log(`[ChatService] Starting loop with ${models.length} initial models`);

      while (iteration < maxIterations) {
        iteration++;
        onProgress?.(`Iteration ${iteration}: Generating schema...`, iteration);

        // DEBUG: Log models being sent
        console.log(`[ChatService] Iteration ${iteration}: Sending ${models.length} models to API`);
        if (models.length > 0) {
          const modelDetails = models.map(m => `${m.name}(${m.properties?.length || 0} props)`).join(', ');
          console.log(`[ChatService] Model details: ${modelDetails}`);
        }

        // Send message to AI
        const response = await sendMessage(projectId, message, models);
        lastResponse = response;

        console.log(`[ChatService] Iteration ${iteration} response:`, {
          queriesCount: response.queries.length,
          isComplete: response.isComplete,
          nextAction: response.nextAction,
          schemaScore: response.schemaQuality?.score
        });

        // If task is complete, we're done
        if (response.isComplete || response.nextAction === 'done') {
          onProgress?.(`Schema design complete!`, iteration);
          return response;
        }

        // If there are queries to execute
        if (response.queries.length > 0 && response.nextAction === 'execute_queries') {
          onProgress?.(`Executing ${response.queries.length} queries...`, iteration);
          
          const result = await executeQueries(response.queries);
          
          console.log(`[ChatService] Query execution result: success=${result.success}, updated models count=${result.updatedModels.length}`);
          if (result.updatedModels.length > 0) {
            const updatedNames = result.updatedModels.map(m => m.name).join(', ');
            console.log(`[ChatService] Updated models: ${updatedNames}`);
          }
          
          if (result.success) {
            models = result.updatedModels;
            // Continue with a follow-up message
            message = 'continue';
            console.log(`[ChatService] Moving to next iteration with ${models.length} models`);
          } else {
            // If execution failed, return current response
            console.log(`[ChatService] Execution failed, returning current response`);
            return response;
          }
        } else if (response.queries.length === 0) {
          // No queries generated - check if schema is complete
          if (response.schemaQuality && response.schemaQuality.score >= 90) {
            // Schema is already well-normalized, consider it done
            onProgress?.(`Schema is complete with score ${response.schemaQuality.score}/100`, iteration);
            return {
              ...response,
              isComplete: true,
              nextAction: 'done'
            };
          }
          // AI analyzed but no queries - continue to get more work
          message = 'continue';
        } else if (response.nextAction === 'continue') {
          // AI needs more info or wants to continue
          message = 'continue';
        } else {
          // Unknown state, return current response
          return response;
        }
      }

      // Max iterations reached
      console.warn(`[ChatService] Max iterations (${maxIterations}) reached`);
      return lastResponse || {
        reply: 'Max iterations reached. Please review the current schema.',
        queries: [],
        mode: 'chat',
        isComplete: true,
        requiresExecution: false,
        nextAction: 'done'
      };
    },

    async getMessages(projectId: string) {
      const res = await fetch(`/api/chat?projectId=${encodeURIComponent(projectId)}`);
      if (!res.ok) throw new Error("Failed to fetch messages");
      const data = await res.json();
      return (data.messages as ChatMessage[]) ?? [];
    }
  };
}

