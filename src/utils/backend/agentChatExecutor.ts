/**
 * Agent Chat Executor
 * Frontend utility for executing agent chat interactions
 * Uses the new BackendChatAgent API
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { StateCommand, CommandExecutionResult } from '@/interfaces/stateManagement/CommandInterfaces';

export interface AgentAction {
    type: 'request_entities' | 'generate_commands' | 'ask_clarification' | 'provide_analysis' | 'task_complete';
    entityRequests?: Array<{ type: string; id: string; reason?: string }>;
    commands?: StateCommand[];
    commandExplanation?: string;
    clarificationQuestion?: string;
    suggestedOptions?: string[];
    analysis?: {
        summary: string;
        recommendations: string[];
        concerns?: string[];
        nextSteps?: string[];
    };
    completionSummary?: string;
    accomplishments?: string[];
    suggestedFollowUps?: string[];
}

export interface AgentChatResponse {
    success: boolean;
    message: string;
    action: AgentAction;
    commands: StateCommand[];
    entityRequests: Array<{ type: string; id: string; reason?: string }>;
    warnings: string[];
    errors: string[];
    suggestedFollowUps?: string[];
    isComplete: boolean;
}

export interface AgentExecutionOptions {
    maxIterations?: number;
    projectId?: string;
    onIteration?: (iteration: number, response: AgentChatResponse) => void;
    onComplete?: (result: AgentExecutionResult) => void;
    onError?: (error: string) => void;
}

export interface AgentExecutionResult {
    success: boolean;
    totalIterations: number;
    totalCommandsExecuted: number;
    isComplete: boolean;
    finalMessage: string;
    errors: string[];
    warnings: string[];
}

/**
 * Execution feedback to send back to the AI
 */
export interface ExecutionFeedback {
    commandsExecuted: number;
    commandsSucceeded: number;
    commandsFailed: number;
    successfulCommands: Array<{ commandId: string; action: string; summary: string }>;
    failedCommands: Array<{ commandId: string; action: string; error: string }>;
    stateChanges?: {
        servicesAdded: number;
        middlewaresAdded: number;
        endpointsAdded: number;
        functionsAdded: number;
    };
}

/**
 * Send a message to the agent and get response
 */
export async function sendAgentMessage(
    message: string,
    currentState: SystemState,
    projectId?: string,
    clearHistory?: boolean,
    executionFeedback?: ExecutionFeedback
): Promise<AgentChatResponse> {
    const response = await fetch('/api/backend-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            message,
            currentState,
            projectId,
            clearHistory,
            executionFeedback
        })
    });

    if (!response.ok) {
        throw new Error(`Agent request failed: ${response.statusText}`);
    }

    return await response.json();
}

/**
 * Build execution feedback from command results
 */
function buildExecutionFeedback(
    commands: StateCommand[],
    results: CommandExecutionResult[],
    previousState: SystemState,
    currentState: SystemState
): ExecutionFeedback {
    const successfulCommands: Array<{ commandId: string; action: string; summary: string }> = [];
    const failedCommands: Array<{ commandId: string; action: string; error: string }> = [];

    for (let i = 0; i < commands.length; i++) {
        const cmd = commands[i];
        const result = results[i];

        if (result?.success) {
            successfulCommands.push({
                commandId: cmd.id || `cmd-${i}`,
                action: cmd.action,
                summary: getCommandSummary(cmd)
            });
        } else {
            failedCommands.push({
                commandId: cmd.id || `cmd-${i}`,
                action: cmd.action,
                error: result?.error || 'Unknown error'
            });
        }
    }

    // Calculate state changes
    const stateChanges = {
        servicesAdded: (currentState.services?.length || 0) - (previousState.services?.length || 0),
        middlewaresAdded: (currentState.middlewares?.length || 0) - (previousState.middlewares?.length || 0),
        endpointsAdded: (currentState.endpoints?.length || 0) - (previousState.endpoints?.length || 0),
        functionsAdded: (currentState.functions?.length || 0) - (previousState.functions?.length || 0)
    };

    return {
        commandsExecuted: commands.length,
        commandsSucceeded: successfulCommands.length,
        commandsFailed: failedCommands.length,
        successfulCommands,
        failedCommands,
        stateChanges
    };
}

/**
 * Get a brief summary of what a command does
 */
function getCommandSummary(command: StateCommand): string {
    const data = command.data as any;

    if (data?.service?.serviceName) {
        return `Service: ${data.service.serviceName}`;
    }
    if (data?.middleware?.middlewareName) {
        return `Middleware: ${data.middleware.middlewareName}`;
    }
    if (data?.endpoint?.name) {
        return `Endpoint: ${data.endpoint.method} ${data.endpoint.path}`;
    }
    if (data?.function?.functionName) {
        return `Function: ${data.function.functionName}`;
    }

    return command.action;
}

/**
 * Normalize and validate AI-generated commands
 * Ensures commands have proper structure before execution
 */
function normalizeCommand(command: StateCommand, index: number): StateCommand {
    const normalized = { ...command };

    // Ensure command has an ID
    if (!normalized.id) {
        normalized.id = `ai_cmd_${Date.now()}_${index}`;
    }

    // Ensure command has a timestamp
    if (!normalized.timestamp) {
        normalized.timestamp = new Date().toISOString();
    }

    // Ensure target exists
    if (!normalized.target) {
        normalized.target = {};
    }

    // Handle common AI command format issues
    const data = normalized.data as any;
    
    // If service data exists but target.service is missing, set it
    if (data?.service?.id && !normalized.target.service) {
        normalized.target.service = data.service.id;
    }
    
    // If middleware data exists but target.middleware is missing, set it
    if (data?.middleware?.id && !normalized.target.middleware) {
        normalized.target.middleware = data.middleware.id;
    }
    
    // If endpoint data exists but target.endpoint is missing, set it
    if (data?.endpoint && !normalized.target.endpoint) {
        normalized.target.endpoint = {
            name: data.endpoint.id || data.endpoint.name,
            method: data.endpoint.method,
            path: data.endpoint.path
        };
    }
    
    // If function data exists but target.functionId is missing, set it
    if (data?.function?.id && !normalized.target.functionId) {
        normalized.target.functionId = data.function.id;
    }

    return normalized;
}

/**
 * Build a meaningful continuation message for the AI
 */
function buildContinuationMessage(
    originalRequest: string,
    feedback: ExecutionFeedback,
    iterationNumber: number
): string {
    const lines: string[] = [];

    lines.push(`Continue with original request: "${originalRequest}"`);
    lines.push('');
    lines.push(`## Iteration ${iterationNumber} Results:`);

    if (feedback.commandsSucceeded > 0) {
        lines.push(`✅ ${feedback.commandsSucceeded} command(s) succeeded:`);
        for (const cmd of feedback.successfulCommands) {
            lines.push(`  - ${cmd.action}: ${cmd.summary}`);
        }
    }

    if (feedback.commandsFailed > 0) {
        lines.push(`❌ ${feedback.commandsFailed} command(s) FAILED:`);
        for (const cmd of feedback.failedCommands) {
            lines.push(`  - ${cmd.action}: ${cmd.error}`);
        }
        lines.push('');
        lines.push('Please analyze the errors and either fix the commands or try a different approach.');
    }

    if (feedback.stateChanges) {
        const changes = [];
        if (feedback.stateChanges.servicesAdded > 0) changes.push(`${feedback.stateChanges.servicesAdded} services added`);
        if (feedback.stateChanges.middlewaresAdded > 0) changes.push(`${feedback.stateChanges.middlewaresAdded} middlewares added`);
        if (feedback.stateChanges.endpointsAdded > 0) changes.push(`${feedback.stateChanges.endpointsAdded} endpoints added`);
        if (feedback.stateChanges.functionsAdded > 0) changes.push(`${feedback.stateChanges.functionsAdded} functions added`);

        if (changes.length > 0) {
            lines.push('');
            lines.push(`📊 State changes: ${changes.join(', ')}`);
        }
    }

    // If everything succeeded and nothing more to do, prompt for task completion
    if (feedback.commandsFailed === 0 && feedback.commandsSucceeded > 0) {
        lines.push('');
        lines.push('If the task is complete, respond with action "task_complete". Otherwise, continue with remaining work.');
    }

    return lines.join('\n');
}

/**
 * Execute agent chat iteratively until completion
 */
export async function executeAgentIteratively(
    userRequest: string,
    initialState: SystemState,
    executeCommands: (commands: StateCommand[]) => Promise<CommandExecutionResult[]>,
    getCurrentState: () => SystemState,
    options: AgentExecutionOptions = {}
): Promise<AgentExecutionResult> {
    const { maxIterations = 10, projectId, onIteration, onComplete, onError } = options;

    let currentState = initialState;
    let previousState = initialState;
    let totalIterations = 0;
    let totalCommandsExecuted = 0;
    let totalCommandsSucceeded = 0;
    let isComplete = false;
    let finalMessage = '';
    const errors: string[] = [];
    const warnings: string[] = [];
    let lastExecutionFeedback: ExecutionFeedback | undefined;

    // Track consecutive iterations without progress to detect stuck state
    let consecutiveNoProgress = 0;
    const MAX_NO_PROGRESS = 3;

    console.log('[AgentChatExecutor] Starting iterative execution:', userRequest);

    for (let i = 0; i < maxIterations && !isComplete; i++) {
        totalIterations = i + 1;
        console.log(`[AgentChatExecutor] Iteration ${totalIterations}/${maxIterations}`);

        let madeProgress = false;

        try {
            // Get current state for this iteration
            previousState = currentState;
            currentState = getCurrentState();

            // Build the message for this iteration
            let message: string;
            if (i === 0) {
                message = userRequest;
            } else if (lastExecutionFeedback) {
                message = buildContinuationMessage(userRequest, lastExecutionFeedback, i);
            } else {
                message = `Continue with the task: "${userRequest}"`;
            }

            // Send message to agent with feedback
            const response = await sendAgentMessage(
                message,
                currentState,
                projectId,
                i === 0, // Clear history on first iteration
                lastExecutionFeedback
            );

            // Reset feedback for next iteration
            lastExecutionFeedback = undefined;

            // Notify iteration callback
            if (onIteration) {
                onIteration(totalIterations, response);
            }

            // Collect warnings and errors from AI
            if (response.warnings) {
                warnings.push(...response.warnings);
            }
            if (response.errors) {
                errors.push(...response.errors);
            }

            // Handle action
            switch (response.action.type) {
                case 'generate_commands':
                    // Execute commands
                    if (response.commands && response.commands.length > 0) {
                        console.log(`[AgentChatExecutor] Executing ${response.commands.length} commands`);
                        
                        // Normalize commands to ensure proper structure
                        const normalizedCommands = response.commands.map((cmd, idx) => normalizeCommand(cmd, idx));
                        
                        const results = await executeCommands(normalizedCommands);
                        totalCommandsExecuted += normalizedCommands.length;

                        // Get updated state
                        const updatedState = getCurrentState();

                        // Build feedback for next iteration (use normalized commands for consistency)
                        lastExecutionFeedback = buildExecutionFeedback(
                            normalizedCommands,
                            results,
                            currentState,
                            updatedState
                        );

                        totalCommandsSucceeded += lastExecutionFeedback.commandsSucceeded;

                        // Log execution results
                        console.log(`[AgentChatExecutor] Execution: ${lastExecutionFeedback.commandsSucceeded}/${response.commands.length} succeeded`);

                        // Track progress
                        if (lastExecutionFeedback.commandsSucceeded > 0) {
                            madeProgress = true;
                        }

                        // If all commands failed, increment no-progress counter
                        if (lastExecutionFeedback.commandsFailed === response.commands.length) {
                            errors.push(`All ${response.commands.length} commands in iteration ${totalIterations} failed`);
                        }

                        // Update current state for next iteration
                        currentState = updatedState;
                    } else {
                        // No commands but action was generate_commands - stuck
                        warnings.push(`Iteration ${totalIterations}: generate_commands action with no commands`);
                    }
                    break;

                case 'request_entities':
                    // Entity requests are handled by the agent automatically
                    const entityCount = response.entityRequests?.length || 0;
                    console.log(`[AgentChatExecutor] Agent requested ${entityCount} entities`);
                    if (entityCount > 0) {
                        madeProgress = true;
                    }
                    break;

                case 'ask_clarification':
                    // Can't handle clarifications in the loop - mark as complete
                    finalMessage = response.message;
                    isComplete = true;
                    madeProgress = true; // This is a valid stopping point
                    break;

                case 'provide_analysis':
                    // Analysis after successful commands means we're done
                    finalMessage = response.message;
                    
                    if (totalCommandsSucceeded > 0) {
                        // We made progress, analysis is a wrap-up
                        isComplete = true;
                        madeProgress = true;
                    } else if (i > 0 && totalCommandsExecuted > 0) {
                        // We tried commands but failed, agent is analyzing
                        warnings.push('Agent provided analysis after command failures - may need user intervention');
                    }
                    break;

                case 'task_complete':
                    isComplete = true;
                    finalMessage = response.message;
                    madeProgress = true;
                    break;
            }

            // Check if task is complete
            if (response.isComplete) {
                isComplete = true;
                finalMessage = response.message;
            }

            // Update progress tracking
            if (madeProgress) {
                consecutiveNoProgress = 0;
            } else {
                consecutiveNoProgress++;
            }

            // Check for stuck state
            if (consecutiveNoProgress >= MAX_NO_PROGRESS) {
                warnings.push(`Stopping: ${MAX_NO_PROGRESS} consecutive iterations without progress`);
                if (totalCommandsSucceeded > 0) {
                    isComplete = true;
                    finalMessage = `Partial completion: ${totalCommandsSucceeded} commands succeeded, but further progress stalled`;
                } else {
                    finalMessage = 'Unable to make progress. Please try rephrasing your request or provide more details.';
                }
                break;
            }

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            errors.push(`Iteration ${totalIterations} failed: ${errorMessage}`);
            console.error(`[AgentChatExecutor] Iteration ${totalIterations} error:`, error);
            consecutiveNoProgress++;

            if (onError) {
                onError(errorMessage);
            }

            // Stop if too many consecutive errors
            if (consecutiveNoProgress >= MAX_NO_PROGRESS) {
                warnings.push(`Stopping after ${MAX_NO_PROGRESS} consecutive errors`);
                break;
            }
        }
    }

    // Check if we hit max iterations without completing
    if (!isComplete && totalIterations >= maxIterations) {
        warnings.push(`Reached maximum iterations (${maxIterations}) without completing`);
        if (totalCommandsSucceeded === 0 && totalCommandsExecuted > 0) {
            errors.push('No commands succeeded - check command format or entity IDs');
        }
    }

    const result: AgentExecutionResult = {
        success: (errors.filter(e => !e.includes('iteration')).length === 0) && totalCommandsSucceeded > 0,
        totalIterations,
        totalCommandsExecuted,
        isComplete,
        finalMessage: finalMessage || (totalCommandsSucceeded > 0 
            ? `Executed ${totalCommandsSucceeded}/${totalCommandsExecuted} commands successfully`
            : 'Execution completed with issues'),
        errors,
        warnings
    };

    if (onComplete) {
        onComplete(result);
    }

    console.log('[AgentChatExecutor] Execution complete:', result);
    return result;
}

/**
 * Get abstract system context from the agent
 */
export async function getAgentContext(
    state: SystemState,
    projectId?: string
): Promise<string> {
    const response = await fetch(
        `/api/backend-agent?action=context&projectId=${projectId || 'default'}&state=${encodeURIComponent(JSON.stringify(state))}`,
        { method: 'GET' }
    );

    if (!response.ok) {
        throw new Error(`Failed to get context: ${response.statusText}`);
    }

    const data = await response.json();
    return data.context;
}

/**
 * Clear agent session
 */
export async function clearAgentSession(projectId?: string): Promise<void> {
    await fetch(`/api/backend-agent?projectId=${projectId || 'default'}`, {
        method: 'DELETE'
    });
}

