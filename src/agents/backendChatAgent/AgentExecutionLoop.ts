/**
 * Agent Execution Loop
 * Manages the multi-iteration execution cycle
 * Handles entity requests, command execution, and feedback
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { StateCommand, CommandExecutionResult } from '@/interfaces/stateManagement/CommandInterfaces';
import {
    AgentExecutionConfig,
    AgentExecutionResult,
    AgentIteration,
    AgentResponse,
    AgentAction,
    EntityRequest,
    PromptContext
} from './types';
import { AbstractContextBuilder } from './AbstractContextBuilder';
import { EntityDetailProvider } from './EntityDetailProvider';
import { AgentPromptBuilder } from './AgentPromptBuilder';

export interface AgentCallbacks {
    /** Generate AI response from prompts */
    generateAIResponse: (systemPrompt: string, userPrompt: string) => Promise<string>;
    
    /** Execute commands and return results */
    executeCommands: (commands: StateCommand[]) => Promise<CommandExecutionResult[]>;
    
    /** Get current system state */
    getCurrentState: () => SystemState;
    
    /** Called on each iteration (for UI updates) */
    onIteration?: (iteration: AgentIteration) => void;
    
    /** Called when agent requests clarification */
    onClarificationNeeded?: (question: string, options: string[]) => Promise<string>;
}

export class AgentExecutionLoop {
    private contextBuilder: AbstractContextBuilder;
    private entityProvider: EntityDetailProvider;
    private promptBuilder: AgentPromptBuilder;
    private config: AgentExecutionConfig;

    constructor(config?: Partial<AgentExecutionConfig>) {
        this.contextBuilder = new AbstractContextBuilder();
        this.entityProvider = new EntityDetailProvider();
        this.promptBuilder = new AgentPromptBuilder();
        
        this.config = {
            maxIterations: config?.maxIterations || 10,
            maxEntityRequestsPerIteration: config?.maxEntityRequestsPerIteration || 5,
            enableAutoVerification: config?.enableAutoVerification ?? true,
            enableFeedback: config?.enableFeedback ?? true,
            verboseLogging: config?.verboseLogging ?? false
        };
    }

    /**
     * Execute the agent loop for a user request
     */
    async execute(
        userRequest: string,
        callbacks: AgentCallbacks
    ): Promise<AgentExecutionResult> {
        const iterations: AgentIteration[] = [];
        const errors: string[] = [];
        const warnings: string[] = [];
        let totalCommandsExecuted = 0;
        let taskCompleted = false;
        let completionSummary: string | undefined;

        // Get initial state
        let currentState = callbacks.getCurrentState();
        const detailedEntities = new Map<string, any>();
        const executionHistory: CommandExecutionResult[] = [];

        // System prompt (constant)
        const systemPrompt = this.promptBuilder.buildSystemPrompt();

        // Track consecutive non-progress iterations to detect stuck state
        let consecutiveNoProgress = 0;
        const MAX_NO_PROGRESS = 3;
        let lastSuccessfulCommands = 0;

        for (let iterationNum = 1; iterationNum <= this.config.maxIterations; iterationNum++) {
            if (this.config.verboseLogging) {
                console.log(`[AgentExecutionLoop] Starting iteration ${iterationNum}`);
            }

            let madeProgress = false;

            try {
                // Build context for this iteration
                const abstractContext = this.contextBuilder.buildAbstractContext(currentState);
                const promptContext: PromptContext = {
                    abstractContext,
                    detailedEntities,
                    previousIterations: iterations,
                    userRequest,
                    executionHistory
                };

                // Build user prompt
                const userPrompt = this.promptBuilder.buildUserPrompt(promptContext);

                // Generate AI response
                const rawResponse = await callbacks.generateAIResponse(systemPrompt, userPrompt);
                
                // Parse response
                const agentResponse = this.parseAgentResponse(rawResponse);

                // Check for parse errors
                if (!agentResponse.success && agentResponse.errors && agentResponse.errors.length > 0) {
                    errors.push(...agentResponse.errors);
                    consecutiveNoProgress++;
                    
                    if (consecutiveNoProgress >= MAX_NO_PROGRESS) {
                        warnings.push(`Stopping: ${MAX_NO_PROGRESS} consecutive iterations with parse errors`);
                        break;
                    }
                    continue;
                }

                // Create iteration record
                const iteration: AgentIteration = {
                    iterationNumber: iterationNum,
                    userMessage: iterationNum === 1 ? userRequest : 'Continuation',
                    contextProvided: this.getContextProvided(promptContext),
                    agentResponse,
                    timestamp: new Date()
                };

                // Handle the action
                switch (agentResponse.action.type) {
                    case 'request_entities':
                        // Fulfill entity requests
                        const entityRequests = agentResponse.action.entityRequests || [];
                        if (entityRequests.length === 0) {
                            // Empty entity request is a sign of being stuck
                            consecutiveNoProgress++;
                        } else {
                            const limitedRequests = entityRequests.slice(0, this.config.maxEntityRequestsPerIteration);
                            
                            for (const request of limitedRequests) {
                                const entityResponse = this.entityProvider.getEntityDetails(currentState, request);
                                if (entityResponse.found) {
                                    const key = `${request.type}:${request.id}`;
                                    detailedEntities.set(key, entityResponse);
                                    madeProgress = true;
                                }
                            }
                            
                            if (entityRequests.length > this.config.maxEntityRequestsPerIteration) {
                                warnings.push(`Truncated entity requests from ${entityRequests.length} to ${this.config.maxEntityRequestsPerIteration}`);
                            }
                        }
                        break;

                    case 'generate_commands':
                        // Execute commands
                        const commands = agentResponse.action.commands || [];
                        if (commands.length > 0) {
                            const results = await callbacks.executeCommands(commands);
                            iteration.commandsExecuted = commands;
                            iteration.executionResults = results;
                            
                            // Update state after execution
                            currentState = callbacks.getCurrentState();
                            iteration.stateSnapshot = currentState;
                            
                            // Track execution history
                            executionHistory.push(...results);
                            totalCommandsExecuted += commands.length;

                            // Check for success and errors
                            const successfulResults = results.filter(r => r.success);
                            const failedResults = results.filter(r => !r.success);
                            
                            if (successfulResults.length > 0) {
                                madeProgress = true;
                                lastSuccessfulCommands = successfulResults.length;
                            }
                            
                            if (failedResults.length > 0) {
                                for (const failed of failedResults) {
                                    errors.push(`Command failed: ${failed.error || 'Unknown error'}`);
                                }
                            }
                            
                            // If ALL commands failed, we're not making progress
                            if (failedResults.length === commands.length) {
                                consecutiveNoProgress++;
                            }
                        } else {
                            // Empty command list is a sign of being stuck
                            consecutiveNoProgress++;
                        }
                        break;

                    case 'ask_clarification':
                        // Handle clarification request - this should stop the loop
                        if (callbacks.onClarificationNeeded) {
                            const answer = await callbacks.onClarificationNeeded(
                                agentResponse.action.clarificationQuestion || 'Please clarify',
                                agentResponse.action.suggestedOptions || []
                            );
                            warnings.push(`Clarification requested: ${agentResponse.action.clarificationQuestion}`);
                        }
                        // Stop the loop - need user input
                        taskCompleted = true;
                        completionSummary = `Clarification needed: ${agentResponse.action.clarificationQuestion}`;
                        break;

                    case 'provide_analysis':
                        // Analysis without commands is usually a sign to stop
                        if (this.config.verboseLogging) {
                            console.log('[AgentExecutionLoop] Analysis provided:', agentResponse.action.analysis);
                        }
                        // If we have successful commands already and now just analysis, we're done
                        if (lastSuccessfulCommands > 0) {
                            taskCompleted = true;
                            completionSummary = agentResponse.action.analysis?.summary || 'Task completed with analysis';
                        } else {
                            consecutiveNoProgress++;
                        }
                        break;

                    case 'task_complete':
                        taskCompleted = true;
                        completionSummary = agentResponse.action.completionSummary;
                        madeProgress = true;
                        break;
                }

                // Update progress tracking
                if (madeProgress) {
                    consecutiveNoProgress = 0;
                }

                // Record iteration
                iterations.push(iteration);

                // Notify callback
                if (callbacks.onIteration) {
                    callbacks.onIteration(iteration);
                }

                // Check if we should stop
                if (taskCompleted) {
                    if (this.config.verboseLogging) {
                        console.log('[AgentExecutionLoop] Task marked as complete');
                    }
                    break;
                }

                // Check for stuck state
                if (consecutiveNoProgress >= MAX_NO_PROGRESS) {
                    warnings.push(`Stopping: ${MAX_NO_PROGRESS} consecutive iterations without progress`);
                    // If we made some progress earlier, consider it a partial success
                    if (lastSuccessfulCommands > 0) {
                        taskCompleted = true;
                        completionSummary = `Partial completion: ${lastSuccessfulCommands} commands succeeded, but agent got stuck`;
                    }
                    break;
                }

            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                errors.push(`Iteration ${iterationNum} error: ${errorMessage}`);
                consecutiveNoProgress++;
                
                if (this.config.verboseLogging) {
                    console.error('[AgentExecutionLoop] Iteration error:', error);
                }

                // Don't let errors cause infinite loops
                if (consecutiveNoProgress >= MAX_NO_PROGRESS) {
                    warnings.push(`Stopping after ${MAX_NO_PROGRESS} consecutive errors`);
                    break;
                }
            }
        }

        // Get final state
        const finalState = callbacks.getCurrentState();

        return {
            success: errors.length === 0 && taskCompleted,
            iterations,
            finalState,
            totalCommandsExecuted,
            taskCompleted,
            completionSummary,
            errors,
            warnings
        };
    }

    /**
     * Parse agent response from raw AI output
     */
    private parseAgentResponse(rawResponse: string): AgentResponse {
        try {
            // Try to extract JSON from the response
            let jsonStr = rawResponse.trim();
            
            // Handle markdown code blocks
            const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1].trim();
            }

            const parsed = JSON.parse(jsonStr);

            // Validate required fields
            if (!parsed.action) {
                throw new Error('Missing action field in response');
            }

            // Build agent response
            const action: AgentAction = {
                type: parsed.action
            };

            // Copy action-specific fields
            switch (parsed.action) {
                case 'request_entities':
                    action.entityRequests = parsed.entityRequests || [];
                    break;
                case 'generate_commands':
                    action.commands = parsed.commands || [];
                    action.commandExplanation = parsed.commandExplanation;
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
            }

            return {
                success: true,
                action,
                thinking: parsed.thinking,
                warnings: parsed.warnings || []
            };

        } catch (error) {
            // If parsing fails, return an error response
            return {
                success: false,
                action: {
                    type: 'provide_analysis',
                    analysis: {
                        summary: 'Failed to parse AI response',
                        recommendations: ['Check AI output format'],
                        concerns: [error instanceof Error ? error.message : 'Parse error']
                    }
                },
                errors: [`Failed to parse response: ${error instanceof Error ? error.message : 'Unknown'}`]
            };
        }
    }

    /**
     * Get list of context types provided in this iteration
     */
    private getContextProvided(context: PromptContext): string[] {
        const provided: string[] = ['abstract_context'];

        if (context.detailedEntities.size > 0) {
            provided.push(`detailed_entities(${context.detailedEntities.size})`);
        }

        if (context.previousIterations.length > 0) {
            provided.push(`previous_iterations(${context.previousIterations.length})`);
        }

        if (context.executionHistory.length > 0) {
            provided.push(`execution_history(${context.executionHistory.length})`);
        }

        return provided;
    }

    /**
     * Execute a single action without the full loop
     * Useful for testing or single-shot operations
     */
    async executeSingleAction(
        action: AgentAction,
        callbacks: AgentCallbacks
    ): Promise<{ success: boolean; results?: CommandExecutionResult[]; error?: string }> {
        try {
            switch (action.type) {
                case 'generate_commands':
                    if (action.commands && action.commands.length > 0) {
                        const results = await callbacks.executeCommands(action.commands);
                        const failed = results.filter(r => !r.success);
                        return {
                            success: failed.length === 0,
                            results,
                            error: failed.length > 0 ? failed.map(f => f.error).join('; ') : undefined
                        };
                    }
                    return { success: true, results: [] };

                case 'request_entities':
                    // Entity requests don't execute commands
                    return { success: true };

                case 'ask_clarification':
                    // Clarification doesn't execute commands
                    return { success: true };

                case 'provide_analysis':
                    // Analysis doesn't execute commands
                    return { success: true };

                case 'task_complete':
                    // Task complete doesn't execute commands
                    return { success: true };

                default:
                    return { success: false, error: `Unknown action type: ${action.type}` };
            }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
}

