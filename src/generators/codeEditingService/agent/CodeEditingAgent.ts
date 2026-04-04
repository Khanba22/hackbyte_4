/**
 * CodeEditingAgent - Main agent with tool-calling conversation loop
 * Orchestrates AI interactions for code editing tasks
 */

import { AIService } from '@/generators/AiService/AIService';
import { AIServiceFactory } from '@/generators/AiService/AIServiceFactory';
import { ModelConfig } from '@/interfaces/codeGeneratorInterfaces/ModelConfig';
import { MessageContent } from '@/interfaces/codeGeneratorInterfaces/MessageContent';
import { TaskDefinition } from '@/interfaces/codeeditingservice/TaskInterfaces';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { ContextIndexer, TaskContext } from '../context';
import { ToolRegistry, ToolCall, ALL_TOOLS } from '../tools';
import { PromptFeeder, ToolResult, createPromptFeeder } from '../prompts';
import { logM } from '@/managers/LogManager';
import CodeManagingTool from '@/tools/codeManagingTool';
import { ToolName } from '../tools/toolDefinitions';


// Check if we're in DEV environment for debug logging
const isDevEnvironment = () => process.env.ENVIRONMENT === 'DEV';

/**
 * Agent configuration
 */
export interface AgentConfig {
  maxRetries: number;
  retryDelayMs: number;
  timeoutMs: number;
  maxIterations: number;
}

const DEFAULT_AGENT_CONFIG: AgentConfig = {
  maxRetries: 3,
  retryDelayMs: 1000,
  timeoutMs: 300000, // 5 minutes
  maxIterations: 5,  // Strict limit on conversational tool loops
};

/**
 * Agent execution result
 */
export interface AgentExecutionResult {
  success: boolean;
  taskId: string;
  summary: string;
  filesModified: string[];
  iterations: number;
  errors: string[];
}

/**
 * Parsed tool call from AI response
 */
interface ParsedToolCalls {
  toolCalls: ToolCall[];
  textResponse?: string;
}

/**
 * CodeEditingAgent - Manages AI conversation loop for code editing
 */
export class CodeEditingAgent {
  private aiService: AIService;
  private promptFeeder: PromptFeeder;
  private toolRegistry: ToolRegistry;
  private indexer: ContextIndexer;
  private config: AgentConfig;
  private conversationHistory: MessageContent[] = [];
  private taskCompleted: boolean = false;
  private taskSummary: string = '';
  private filesModified: string[] = [];

  constructor(
    indexer: ContextIndexer,
    codeManager: CodeManagingTool,
      runtime: Runtime,
    modelConfig?: ModelConfig,
    agentConfig?: Partial<AgentConfig>
  ) {
    this.indexer = indexer;
    this.config = { ...DEFAULT_AGENT_CONFIG, ...agentConfig };
    
    // Create prompt feeder based on runtime
    this.promptFeeder = createPromptFeeder(runtime);
    
    // Build system prompt
    const contextSummary = indexer.getCompactSummary();
    const systemPrompt = this.promptFeeder.buildSystemPrompt(ALL_TOOLS, contextSummary);
    
    // Create AI service
    this.aiService = AIServiceFactory.createService(systemPrompt, modelConfig);
    
    // Create tool registry with task completion callback
    this.toolRegistry = new ToolRegistry(
      indexer,
      codeManager,
      (taskId, summary, files) => {
        this.taskCompleted = true;
        this.taskSummary = summary;
        this.filesModified = files;
        logM.info(`[CodeEditingAgent] Task ${taskId} marked complete: ${summary}`);
      }
    );
  }

  /**
   * Execute a task
   */
  async executeTask(task: TaskDefinition): Promise<AgentExecutionResult> {
    const startTime = Date.now();
    logM.info(`[CodeEditingAgent] Starting task: ${task.taskId}`);

    // Reset state
    this.taskCompleted = false;
    this.taskSummary = '';
    this.filesModified = [];
    this.conversationHistory = [];

    const errors: string[] = [];
    let iterations = 0;

    try {
      // Build task context
      const context = this.indexer.buildTaskContext(task.entityData.id);
      
      // Build initial task prompt
      const taskPrompt = this.promptFeeder.buildTaskPrompt(task, context as TaskContext | undefined);
      
      // Run conversation loop
      let currentPrompt = taskPrompt;
      
      while (!this.taskCompleted) {
        iterations++;
        logM.debug(`[CodeEditingAgent] Iteration ${iterations}`);

        // Check timeout
        if (Date.now() - startTime > this.config.timeoutMs) {
          errors.push('Task timed out');
          break;
        }

        // Check hard iteration limit
        if (iterations > this.config.maxIterations) {
          errors.push(`Hard limit reached: task failed to complete within ${this.config.maxIterations} iterations.`);
          break;
        }

        try {
          // Get AI response
          const response = await this.callAI(currentPrompt);
          
          // Parse tool calls from response
          const parsed = this.parseToolCalls(response);
          
          if (parsed.toolCalls.length === 0) {
            // No tool calls - AI might be confused, prompt it to use tools
            currentPrompt = 'Please use the available tools to complete the task. Call mark_task_complete when done.';
            continue;
          }

          // Execute tool calls
          const results = this.executeToolCalls(parsed.toolCalls);
          
          // Format results for next prompt
          currentPrompt = this.promptFeeder.formatToolResults(results);
          
          // Check if any tool call failed critically
          const criticalError = results.find(r => !r.success && r.error?.includes('critical'));
          if (criticalError) {
            errors.push(criticalError.error || 'Critical tool error');
            break;
          }

        } catch (iterationError) {
          const errorMsg = iterationError instanceof Error ? iterationError.message : 'Unknown error';
          errors.push(`Iteration ${iterations} error: ${errorMsg}`);
          logM.error(`[CodeEditingAgent] Iteration error:`, iterationError);
          
          // Retry with error context
          currentPrompt = `An error occurred: ${errorMsg}. Please try a different approach.`;
        }
      }

      const duration = Date.now() - startTime;
      logM.info(`[CodeEditingAgent] Task ${task.taskId} finished in ${duration}ms (${iterations} iterations, success: ${this.taskCompleted})`);

      return {
        success: this.taskCompleted,
        taskId: task.taskId,
        summary: this.taskSummary || 'Task did not complete',
        filesModified: this.filesModified,
        iterations,
        errors,
      };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      errors.push(`Task execution failed: ${errorMsg}`);
      logM.error(`[CodeEditingAgent] Task execution failed:`, error);

      return {
        success: false,
        taskId: task.taskId,
        summary: `Task failed: ${errorMsg}`,
        filesModified: this.filesModified,
        iterations,
        errors,
      };
    }
  }

  /**
   * Call AI with prompt
   */
  private async callAI(prompt: string): Promise<string> {
    // Add user message to history
    this.conversationHistory.push({
      role: 'user',
      parts: [{ text: prompt }],
    });

    // Call AI
    const response = await this.aiService.generateText(prompt, this.conversationHistory);

    // Add assistant response to history
    this.conversationHistory.push({
      role: 'model',
      parts: [{ text: response }],
    });

    // Log message chain in DEV environment for debugging
    if (isDevEnvironment()) {
      this.logMessageChain();
    }

    return response;
  }

  /**
   * Log the current message chain for debugging (DEV only)
   */
  private logMessageChain(): void {
    logM.debug('[CodeEditingAgent] === MESSAGE CHAIN START ===');
    this.conversationHistory.forEach((msg, index) => {
      const role = msg.role === 'user' ? 'USER' : 'ASSISTANT';
      const text = msg.parts?.[0]?.text || '';
      const preview = text.length > 500 ? text.substring(0, 500) + '...[truncated]' : text;
      logM.debug(`[CodeEditingAgent] [${index + 1}] ${role}:\n${preview}`);
    });
    logM.debug(`[CodeEditingAgent] === MESSAGE CHAIN END (${this.conversationHistory.length} messages) ===`);
  }

  /**
   * Parse tool calls from AI response
   */
  private parseToolCalls(response: string): ParsedToolCalls {
    const toolCalls: ToolCall[] = [];

    // Try to parse as JSON first (structured output)
    try {
      const parsed = JSON.parse(response);
      
      // Handle array format: [{ "tool_call": { "tool_name": "...", "parameters": {...} } }]
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const tc = item.tool_call || item;
          const name = tc.tool_name || tc.name;
          const args = tc.parameters || tc.arguments;
          if (name) {
            // Allow tool calls without arguments if the tool doesn't require them
            toolCalls.push({
              name: name as ToolName,
              arguments: args ? (typeof args === 'string' ? JSON.parse(args) : args) : {},
            });
          }
        }
        if (toolCalls.length > 0) {
          return { toolCalls };
        }
      }
      
      // Handle object format: { "tool_calls": [...] }
      if (parsed.tool_calls && Array.isArray(parsed.tool_calls)) {
        for (const tc of parsed.tool_calls) {
          const name = tc.tool_name || tc.name;
          const args = tc.parameters || tc.arguments;
          if (name) {
            // Allow tool calls without arguments if the tool doesn't require them
            toolCalls.push({
              name: name as ToolName,
              arguments: args ? (typeof args === 'string' ? JSON.parse(args) : args) : {},
            });
          }
        }
        return { toolCalls, textResponse: parsed.text };
      }
      
      // Handle single tool call: { "tool_name": "...", "parameters": {...} }
      const name = parsed.tool_name || parsed.name;
      const args = parsed.parameters || parsed.arguments;
      if (name) {
        // Allow tool calls without arguments if the tool doesn't require them
        toolCalls.push({
          name: name as ToolName,
          arguments: args ? (typeof args === 'string' ? JSON.parse(args) : args) : {},
        });
        return { toolCalls };
      }
    } catch {
      // Not JSON, try to extract tool calls from text
    }

    // Try to extract tool calls from markdown code blocks
    const jsonBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/g;
    let match;
    while ((match = jsonBlockRegex.exec(response)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        if (parsed.name) {
          // Allow tool calls without arguments if the tool doesn't require them
          toolCalls.push({
            name: parsed.name,
            arguments: parsed.arguments || {},
          });
        } else if (parsed.tool_calls) {
          parsed.tool_calls.forEach((tc: ToolCall) => {
            if (tc.name) {
              // Allow tool calls without arguments if the tool doesn't require them
              toolCalls.push({
                name: tc.name,
                arguments: tc.arguments || {},
              });
            }
          });
        }
      } catch {
        // Not a valid tool call JSON
      }
    }

    // Try to extract function call patterns
    const functionCallRegex = /(\w+)\s*\(\s*(\{[\s\S]*?\})\s*\)/g;
    while ((match = functionCallRegex.exec(response)) !== null) {
      try {
        const name = match[1];
        const args = JSON.parse(match[2]);
        if (ALL_TOOLS.some(t => t.name === name)) {
          toolCalls.push({ name: name as ToolName, arguments: args });
        }
      } catch {
        // Not a valid function call
      }
    }

    // Extract text response (everything not in code blocks)
    const textResponse = response.replace(/```[\s\S]*?```/g, '').trim();

    return { toolCalls, textResponse };
  }

  /**
   * Execute tool calls and return results
   */
  private executeToolCalls(calls: ToolCall[]): ToolResult[] {
    return calls.map(call => {
      logM.debug(`[CodeEditingAgent] Executing tool: ${call.name}`);
      return this.toolRegistry.execute(call);
    });
  }

  /**
   * Get execution statistics
   */
  getStats() {
    return this.toolRegistry.getExecutionStats();
  }

  /**
   * Get conversation history
   */
  getConversationHistory(): MessageContent[] {
    return [...this.conversationHistory];
  }
}

export default CodeEditingAgent;

