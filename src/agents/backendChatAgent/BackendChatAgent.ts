/**
 * Backend Chat Agent
 * Main orchestrator for the backend chat agent system
 * Coordinates all components for intelligent backend design assistance
 */

import AIGenerator from '@/generators/coreGenerator/classes/AIGenerators/AiGenerator';
import { ModelConfig } from '@/interfaces/codeGeneratorInterfaces/ModelConfig';
import { MessageContent } from '@/interfaces/codeGeneratorInterfaces/MessageContent';
import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { StateCommand, CommandExecutionResult } from '@/interfaces/stateManagement/CommandInterfaces';

import { AbstractContextBuilder } from './AbstractContextBuilder';
import { EntityDetailProvider } from './EntityDetailProvider';
import { DependencyAnalyzer } from './DependencyAnalyzer';
import { AgentPromptBuilder } from './AgentPromptBuilder';
import { AgentExecutionLoop, AgentCallbacks } from './AgentExecutionLoop';
import {
    AgentExecutionConfig,
    AgentExecutionResult,
    AgentResponse,
    AgentAction,
    EntityRequest,
    AbstractSystemContext,
    PromptContext,
    ExecutionFeedback
} from './types';
import { EntityBase } from '@/interfaces';

export interface BackendChatAgentConfig {
    modelConfig?: ModelConfig;
    executionConfig?: Partial<AgentExecutionConfig>;
    enableVerboseLogging?: boolean;
}

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    metadata?: {
        action?: string;
        commandCount?: number;
        success?: boolean;
    };
}

export interface AgentChatRequest {
    userMessage: string;
    currentState: SystemState;
    conversationHistory?: ChatMessage[];
    executionFeedback?: ExecutionFeedback;
}

export interface AgentChatResponse {
    success: boolean;
    message: string;
    action: AgentAction;
    commandsGenerated: StateCommand[];
    entityRequestsMade: EntityRequest[];
    warnings: string[];
    errors: string[];
    suggestedFollowUps?: string[];
    isComplete: boolean;
}

/**
 * Backend Chat Agent
 * The main class for AI-powered backend design assistance
 */
export class BackendChatAgent extends AIGenerator {
    private contextBuilder: AbstractContextBuilder;
    private entityProvider: EntityDetailProvider;
    private dependencyAnalyzer: DependencyAnalyzer;
    private promptBuilder: AgentPromptBuilder;
    private executionLoop: AgentExecutionLoop;
    private conversationHistory: ChatMessage[] = [];
    private detailedEntitiesCache: Map<string, EntityBase> = new Map();

    constructor(config?: BackendChatAgentConfig) {
        // Initialize with the system prompt
        const promptBuilder = new AgentPromptBuilder();
        super(promptBuilder.buildSystemPrompt(), undefined, config?.modelConfig);

        this.contextBuilder = new AbstractContextBuilder();
        this.entityProvider = new EntityDetailProvider();
        this.dependencyAnalyzer = new DependencyAnalyzer();
        this.promptBuilder = promptBuilder;
        this.executionLoop = new AgentExecutionLoop(config?.executionConfig);
    }

    /**
     * Process a single chat message and return response
     * This is the main entry point for single-turn interactions
     */
    async processMessage(request: AgentChatRequest): Promise<AgentChatResponse> {
        try {
            // Build abstract context
            const abstractContext = this.contextBuilder.buildAbstractContext(request.currentState);

            // Build execution history from feedback
            const executionHistory: CommandExecutionResult[] = [];
            if (request.executionFeedback) {
                // Convert execution feedback to CommandExecutionResult format
                for (const cmd of request.executionFeedback.successfulCommands) {
                    executionHistory.push({
                        commandId: cmd.commandId,
                        success: true,
                        affectedEntities: {},
                        edges: {}
                    });
                }
                for (const cmd of request.executionFeedback.failedCommands) {
                    executionHistory.push({
                        commandId: cmd.commandId,
                        success: false,
                        error: cmd.error,
                        affectedEntities: {},
                        edges: {}
                    });
                }
            }

            // Build prompt context
            const promptContext: PromptContext = {
                abstractContext,
                detailedEntities: this.detailedEntitiesCache,
                previousIterations: [],
                userRequest: request.userMessage,
                executionHistory,
                executionFeedback: request.executionFeedback
            };

            // Build user prompt
            const userPrompt = this.promptBuilder.buildUserPrompt(promptContext);

            // Generate AI response
            const additionalMessages: MessageContent[] = this.buildMessageHistory(request.conversationHistory);
            additionalMessages.push({
                role: 'user',
                parts: [{ text: userPrompt }]
            });

            const rawResponse = await this.generateText(userPrompt, additionalMessages);
            
            // Parse response
            const agentResponse = this.parseAgentResponse(rawResponse);

            // Update conversation history
            this.conversationHistory.push({
                role: 'user',
                content: request.userMessage,
                timestamp: new Date()
            });

            this.conversationHistory.push({
                role: 'assistant',
                content: this.formatResponseForUser(agentResponse),
                timestamp: new Date(),
                metadata: {
                    action: agentResponse.action.type,
                    commandCount: agentResponse.action.commands?.length || 0,
                    success: agentResponse.success
                }
            });

            // Handle entity requests (cache them for next iteration)
            if (agentResponse.action.type === 'request_entities' && agentResponse.action.entityRequests) {
                for (const req of agentResponse.action.entityRequests) {
                    const entityResponse = this.entityProvider.getEntityDetails(request.currentState, req);
                    if (entityResponse.found) {
                        this.detailedEntitiesCache.set(`${req.type}:${req.id}`, entityResponse);
                    }
                }
            }

            return {
                success: agentResponse.success,
                message: this.formatResponseForUser(agentResponse),
                action: agentResponse.action,
                commandsGenerated: agentResponse.action.commands || [],
                entityRequestsMade: agentResponse.action.entityRequests || [],
                warnings: agentResponse.warnings || [],
                errors: agentResponse.errors || [],
                suggestedFollowUps: agentResponse.action.suggestedFollowUps,
                isComplete: agentResponse.action.type === 'task_complete'
            };

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return {
                success: false,
                message: `Error processing request: ${errorMessage}`,
                action: { type: 'provide_analysis' },
                commandsGenerated: [],
                entityRequestsMade: [],
                warnings: [],
                errors: [errorMessage],
                isComplete: false
            };
        }
    }

    /**
     * Execute a full agent loop with command execution
     * This handles multi-turn interactions until task completion
     */
    async executeFullLoop(
        userRequest: string,
        initialState: SystemState,
        executeCommands: (commands: StateCommand[]) => Promise<CommandExecutionResult[]>,
        getCurrentState: () => SystemState,
        onProgress?: (iteration: number, response: AgentResponse) => void
    ): Promise<AgentExecutionResult> {
        const callbacks: AgentCallbacks = {
            generateAIResponse: async (systemPrompt: string, userPrompt: string) => {
                const messages: MessageContent[] = [
                    { role: 'user', parts: [{ text: userPrompt }] }
                ];
                return await this.generateText(userPrompt, messages);
            },
            executeCommands,
            getCurrentState,
            onIteration: (iteration) => {
                if (onProgress) {
                    onProgress(iteration.iterationNumber, iteration.agentResponse);
                }
            }
        };

        return await this.executionLoop.execute(userRequest, callbacks);
    }

    /**
     * Get abstract context for the current state
     * Useful for displaying system overview
     */
    getAbstractContext(state: SystemState): AbstractSystemContext {
        return this.contextBuilder.buildAbstractContext(state);
    }

    /**
     * Get abstract context as compact text
     */
    getAbstractContextText(state: SystemState): string {
        const context = this.contextBuilder.buildAbstractContext(state);
        return this.contextBuilder.toCompactText(context);
    }

    /**
     * Get entity details with relationships
     */
    getEntityDetails(state: SystemState, type: string, id: string) {
        return this.entityProvider.getEntityDetails(state, { type: type as 'service' | 'middleware' | 'endpoint' | 'function' | 'model', id });
    }

    /**
     * Analyze dependencies for an entity
     */
    analyzeDependencies(state: SystemState, entityId: string, entityType: string) {
        return this.dependencyAnalyzer.analyzeEntity(state, entityId, entityType);
    }

    /**
     * Get suggested dependencies for a new entity
     */
    getSuggestedDependencies(
        state: SystemState,
        entityType: string,
        entityName: string,
        description: string
    ) {
        return this.dependencyAnalyzer.suggestDependencies(state, entityType, entityName, description);
    }

    /**
     * Clear conversation history and cache
     */
    clearHistory(): void {
        this.conversationHistory = [];
        this.detailedEntitiesCache.clear();
    }

    /**
     * Get conversation history
     */
    getConversationHistory(): ChatMessage[] {
        return [...this.conversationHistory];
    }

    // ==================== PRIVATE METHODS ====================

    /**
     * Parse agent response from raw AI output
     */
    private parseAgentResponse(rawResponse: string): AgentResponse {
        try {
            let jsonStr = rawResponse.trim();
            
            // Log raw response for debugging
            console.log('[BackendChatAgent] Raw AI response length:', jsonStr.length);
            
            // Handle markdown code blocks - find the first JSON block
            const jsonMatches = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/g);
            if (jsonMatches && jsonMatches.length > 0) {
                // Extract content from first JSON block
                const firstMatch = jsonMatches[0].match(/```(?:json)?\s*([\s\S]*?)```/);
                if (firstMatch) {
                    jsonStr = firstMatch[1].trim();
                }
            } else {
                // Try to find JSON object directly in the response
                const jsonObjectMatch = jsonStr.match(/\{[\s\S]*\}/);
                if (jsonObjectMatch) {
                    jsonStr = jsonObjectMatch[0];
                }
            }

            // Attempt to parse JSON
            let parsed;
            try {
                parsed = JSON.parse(jsonStr);
            } catch (parseErr) {
                // Try to clean up common JSON issues
                console.log('[BackendChatAgent] Parse error:', parseErr);
                jsonStr = jsonStr
                    .replace(/,\s*}/g, '}')  // Remove trailing commas
                    .replace(/,\s*]/g, ']'); // Remove trailing commas in arrays
                parsed = JSON.parse(jsonStr);
            }

            if (!parsed.action) {
                // Check if the entire parsed object might be the action itself
                if (parsed.type && typeof parsed.type === 'string') {
                    console.log('[BackendChatAgent] Action was nested in response, extracting');
                    return {
                        success: true,
                        action: parsed as AgentAction,
                        thinking: '',
                        warnings: ['Response format was non-standard']
                    };
                }
                throw new Error('Missing action field in AI response');
            }

            const action: AgentAction = { type: parsed.action };

            // Copy action-specific fields based on action type
            switch (parsed.action) {
                case 'request_entities':
                    action.entityRequests = parsed.entityRequests || [];
                    if (action.entityRequests && action.entityRequests.length === 0) {
                        console.log('[BackendChatAgent] Warning: request_entities with no entities');
                    }
                    break;
                case 'generate_commands':
                    action.commands = parsed.commands || [];
                    action.commandExplanation = parsed.commandExplanation;
                    if (action.commands && action.commands.length === 0) {
                        console.log('[BackendChatAgent] Warning: generate_commands with no commands');
                    } else {
                        console.log(`[BackendChatAgent] Parsed ${action.commands?.length || 0   } commands`);
                    }
                    break;
                case 'ask_clarification':
                    action.clarificationQuestion = parsed.clarificationQuestion;
                    action.suggestedOptions = parsed.suggestedOptions || [];
                    break;
                case 'provide_analysis':
                    action.analysis = parsed.analysis;
                    break;
                case 'task_complete':
                    action.completionSummary = parsed.completionSummary;
                    action.accomplishments = parsed.accomplishments || [];
                    action.suggestedFollowUps = parsed.suggestedFollowUps || [];
                    break;
                default:
                    console.log('[BackendChatAgent] Unknown action type:', parsed.action);
            }

            return {
                success: true,
                action,
                thinking: parsed.thinking,
                warnings: parsed.warnings || []
            };

        } catch (error) {
            console.error('[BackendChatAgent] Parse error:', error);
            console.error('[BackendChatAgent] Failed to parse response:', rawResponse.substring(0, 500));
            
            return {
                success: false,
                action: {
                    type: 'provide_analysis',
                    analysis: {
                        summary: 'Failed to parse AI response',
                        recommendations: ['The AI response was not in the expected JSON format'],
                        concerns: [error instanceof Error ? error.message : 'Parse error']
                    }
                },
                errors: [`Parse error: ${error instanceof Error ? error.message : 'Unknown'}. Response may not be valid JSON.`]
            };
        }
    }

    /**
     * Build message history for context
     */
    private buildMessageHistory(history?: ChatMessage[]): MessageContent[] {
        const messages: MessageContent[] = [];
        const historyToUse = history || this.conversationHistory;

        // Include last 20 messages for better context retention in follow-up chats
        const recentHistory = historyToUse.slice(-20);

        for (const msg of recentHistory) {
            messages.push({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }]
            });
        }

        return messages;
    }

    /**
     * Format agent response for user display
     */
    private formatResponseForUser(response: AgentResponse): string {
        const lines: string[] = [];

        switch (response.action.type) {
            case 'request_entities':
                const requests = response.action.entityRequests || [];
                lines.push(`📋 Requesting details for ${requests.length} entities to better understand the system...`);
                for (const req of requests) {
                    lines.push(`  - ${req.type}: ${req.id}${req.reason ? ` (${req.reason})` : ''}`);
                }
                break;

            case 'generate_commands':
                const commands = response.action.commands || [];
                lines.push(`🔧 Generating ${commands.length} commands:`);
                if (response.action.commandExplanation) {
                    lines.push(response.action.commandExplanation);
                }
                for (const cmd of commands.slice(0, 5)) { // Show first 5
                    lines.push(`  - ${cmd.action}: ${this.getCommandSummary(cmd)}`);
                }
                if (commands.length > 5) {
                    lines.push(`  ... and ${commands.length - 5} more commands`);
                }
                break;

            case 'ask_clarification':
                lines.push(`❓ ${response.action.clarificationQuestion}`);
                if (response.action.suggestedOptions && response.action.suggestedOptions.length > 0) {
                    lines.push('Options:');
                    for (const opt of response.action.suggestedOptions) {
                        lines.push(`  - ${opt}`);
                    }
                }
                break;

            case 'provide_analysis':
                const analysis = response.action.analysis;
                if (analysis) {
                    lines.push(`📊 ${analysis.summary}`);
                    if (analysis.recommendations && analysis.recommendations.length > 0) {
                        lines.push('Recommendations:');
                        for (const rec of analysis.recommendations) {
                            lines.push(`  ✓ ${rec}`);
                        }
                    }
                    if (analysis.concerns && analysis.concerns.length > 0) {
                        lines.push('Concerns:');
                        for (const concern of analysis.concerns) {
                            lines.push(`  ⚠ ${concern}`);
                        }
                    }
                }
                break;

            case 'task_complete':
                lines.push(`✅ ${response.action.completionSummary || 'Task completed successfully!'}`);
                if (response.action.accomplishments && response.action.accomplishments.length > 0) {
                    lines.push('Accomplishments:');
                    for (const acc of response.action.accomplishments) {
                        lines.push(`  ✓ ${acc}`);
                    }
                }
                if (response.action.suggestedFollowUps && response.action.suggestedFollowUps.length > 0) {
                    lines.push('Suggested next steps:');
                    for (const followUp of response.action.suggestedFollowUps) {
                        lines.push(`  → ${followUp}`);
                    }
                }
                break;
        }

        // Add warnings
        if (response.warnings && response.warnings.length > 0) {
            lines.push('');
            lines.push('⚠ Warnings:');
            for (const warning of response.warnings) {
                lines.push(`  - ${warning}`);
            }
        }

        // Add errors
        if (response.errors && response.errors.length > 0) {
            lines.push('');
            lines.push('❌ Errors:');
            for (const error of response.errors) {
                lines.push(`  - ${error}`);
            }
        }

        return lines.join('\n');
    }

    /**
     * Get a brief summary of a command
     */
    private getCommandSummary(command: StateCommand): string {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = command.data as Record<string, any> | undefined;
        
        if (data?.service?.serviceName) {
            return data.service.serviceName;
        }
        if (data?.middleware?.middlewareName) {
            return data.middleware.middlewareName;
        }
        if (data?.endpoint?.name) {
            return `${data.endpoint.method} ${data.endpoint.path}`;
        }
        if (data?.function?.functionName) {
            return data.function.functionName;
        }
        
        return command.id || 'command';
    }
}

// Export all types and components
export type { ExecutionFeedback } from './types';
export { AbstractContextBuilder } from './AbstractContextBuilder';
export { EntityDetailProvider } from './EntityDetailProvider';
export { DependencyAnalyzer } from './DependencyAnalyzer';
export { AgentPromptBuilder } from './AgentPromptBuilder';
export { AgentExecutionLoop } from './AgentExecutionLoop';
export * from './types';

