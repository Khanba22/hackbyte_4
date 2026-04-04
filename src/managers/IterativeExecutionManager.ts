/**
 * Iterative Execution Manager
 * Handles iterative execution of tasks until completion
 * Coordinates verification and feedback systems
 */

import { SystemState } from "@/interfaces/stateManagement/StateManagerInterfaces";
import { StateCommand, CommandExecutionResult } from "@/interfaces/stateManagement/CommandInterfaces";
import { TaskVerificationManager, TaskVerificationResult } from "./TaskVerificationManager";
import { SoftwareEngineerFeedbackSystem, EngineerFeedback } from "./SoftwareEngineerFeedbackSystem";
import { logM } from "@/managers/LogManager";
import { BackendChatRequest, BackendChatResponse } from "@/interfaces/backend/BackendChatInterfaces";

export interface IterativeExecutionResult {
    /** Whether the task is complete */
    isComplete: boolean;
    
    /** All commands executed across iterations */
    allCommands: StateCommand[];
    
    /** All execution results */
    allResults: CommandExecutionResult[];
    
    /** Final state after all iterations */
    finalState: SystemState;
    
    /** Verification result */
    verification: TaskVerificationResult;
    
    /** Engineer feedback */
    feedback: EngineerFeedback;
    
    /** Number of iterations performed */
    iterations: number;
    
    /** Summary of what was done */
    summary: string;
    
    /** Next steps recommended */
    nextSteps: string[];
}

export interface IterationContext {
    /** Current iteration number */
    iteration: number;
    
    /** Maximum iterations allowed */
    maxIterations: number;
    
    /** Original user request */
    originalRequest: string;
    
    /** Current state */
    currentState: SystemState;
    
    /** Commands executed so far */
    executedCommands: StateCommand[];
    
    /** Results from execution */
    executionResults: CommandExecutionResult[];
    
    /** Previous verification results */
    previousVerifications: TaskVerificationResult[];
}

/**
 * Iterative Execution Manager
 * Executes tasks iteratively until completion
 */
export class IterativeExecutionManager {
    private verificationManager: TaskVerificationManager;
    private feedbackSystem: SoftwareEngineerFeedbackSystem;
    
    constructor() {
        this.verificationManager = new TaskVerificationManager();
        this.feedbackSystem = new SoftwareEngineerFeedbackSystem();
    }

    /**
     * Execute task iteratively until completion
     * This is the main entry point for iterative execution
     */
    async executeIteratively(
        userRequest: string,
        initialState: SystemState,
        commandGenerator: (request: BackendChatRequest) => Promise<BackendChatResponse>,
        commandExecutor: (commands: StateCommand[]) => Promise<CommandExecutionResult[]>,
        maxIterations: number = 5
    ): Promise<IterativeExecutionResult> {
        logM.log('[IterativeExecutionManager] Starting iterative execution:', userRequest);

        const context: IterationContext = {
            iteration: 0,
            maxIterations,
            originalRequest: userRequest,
            currentState: initialState,
            executedCommands: [],
            executionResults: [],
            previousVerifications: []
        };

        let isComplete = false;
        let lastVerification: TaskVerificationResult | null = null;

        // Iterate until complete or max iterations reached
        while (!isComplete && context.iteration < maxIterations) {
            context.iteration++;
            logM.log(`[IterativeExecutionManager] Iteration ${context.iteration}/${maxIterations}`);

            // Generate commands for current iteration
            const chatRequest: BackendChatRequest = {
                userPrompt: this.buildIterativePrompt(userRequest, context),
                currentState: context.currentState,
                conversationHistory: this.buildConversationHistory(context)
            };

            const response = await commandGenerator(chatRequest);
            
            if (!response.success || response.commands.length === 0) {
                logM.warn('[IterativeExecutionManager] No commands generated in iteration', context.iteration);
                break;
            }

            // Execute commands
            const results = await commandExecutor(response.commands);
            
            // Update context
            context.executedCommands.push(...response.commands);
            context.executionResults.push(...results);
            
            // Update state (this would come from the state manager after execution)
            // For now, we'll use the initial state - in real implementation, get updated state
            // context.currentState = await getUpdatedState();

            // Verify completion
            lastVerification = this.verificationManager.verifyTaskCompletion(
                userRequest,
                context.currentState, // Expected state (would be calculated from commands)
                context.currentState, // Actual state (would come from state manager)
                response.commands,
                results
            );

            context.previousVerifications.push(lastVerification);
            
            isComplete = lastVerification.isComplete;
            
            if (isComplete) {
                logM.log('[IterativeExecutionManager] Task completed in', context.iteration, 'iterations');
                break;
            }

            // If not complete, continue to next iteration
            logM.log('[IterativeExecutionManager] Task incomplete, continuing to next iteration');
        }

        // Generate final feedback
        const feedback = this.feedbackSystem.generateFeedback(
            userRequest,
            lastVerification!,
            context.currentState,
            context.executedCommands,
            context.executionResults
        );

        // Build summary
        const summary = this.buildSummary(context, lastVerification!, feedback);
        const nextSteps = this.extractNextSteps(feedback, lastVerification!);

        return {
            isComplete: lastVerification?.isComplete || false,
            allCommands: context.executedCommands,
            allResults: context.executionResults,
            finalState: context.currentState,
            verification: lastVerification!,
            feedback,
            iterations: context.iteration,
            summary,
            nextSteps
        };
    }

    /**
     * Build prompt for iterative execution
     */
    private buildIterativePrompt(
        originalRequest: string,
        context: IterationContext
    ): string {
        if (context.iteration === 1) {
            return originalRequest;
        }

        // Build context from previous iterations
        const previousAttempts = context.previousVerifications.map((v, idx) => {
            return `Iteration ${idx + 1}: ${v.analysis}. Missing: ${v.missingItems.join(', ')}`;
        }).join('\n');

        const suggestions = context.previousVerifications[context.previousVerifications.length - 1]
            ?.completionSuggestions || [];

        return `${originalRequest}

Previous attempts:
${previousAttempts}

Please complete the remaining items:
${suggestions.join('\n')}

Current system state has been updated. Please continue from where we left off.`;
    }

    /**
     * Build conversation history for context
     */
    private buildConversationHistory(context: IterationContext): any[] {
        const history: any[] = [];
        
        // Add original request
        history.push({
            role: 'user',
            content: context.originalRequest
        });

        // Add previous iteration results
        for (let i = 0; i < context.previousVerifications.length; i++) {
            const verification = context.previousVerifications[i];
            history.push({
                role: 'assistant',
                content: `Iteration ${i + 1} completed. ${verification.analysis}`
            });
        }

        return history;
    }

    /**
     * Build summary of execution
     */
    private buildSummary(
        context: IterationContext,
        verification: TaskVerificationResult,
        feedback: EngineerFeedback
    ): string {
        const parts: string[] = [];
        
        parts.push(`Executed ${context.iteration} iteration(s) to complete the task.`);
        parts.push(`Created ${context.executedCommands.length} command(s).`);
        
        if (verification.isComplete) {
            parts.push('Task completed successfully.');
        } else {
            parts.push(`Task partially complete. ${verification.missingItems.length} item(s) remaining.`);
        }
        
        if (feedback.accomplishments.length > 0) {
            parts.push(`Accomplishments: ${feedback.accomplishments.join(', ')}.`);
        }
        
        return parts.join(' ');
    }

    /**
     * Extract next steps from feedback and verification
     */
    private extractNextSteps(
        feedback: EngineerFeedback,
        verification: TaskVerificationResult
    ): string[] {
        const steps: string[] = [];
        
        // Add high-priority recommendations
        const highPriorityRecs = feedback.recommendations
            .filter(r => r.priority === 'high')
            .map(r => r.suggestion);
        steps.push(...highPriorityRecs);
        
        // Add completion suggestions if incomplete
        if (!verification.isComplete) {
            steps.push(...verification.completionSuggestions);
        }
        
        // Add example prompts from recommendations
        const examplePrompts = feedback.recommendations
            .filter(r => r.examplePrompt)
            .map(r => r.examplePrompt!);
        steps.push(...examplePrompts);
        
        return [...new Set(steps)]; // Remove duplicates
    }
}

