/**
 * Backend Agent API Route
 * Handles AI-powered backend design using the new agent system
 * 
 * This endpoint uses the BackendChatAgent which provides:
 * 1. Abstract-to-detailed context system
 * 2. Entity detail retrieval on demand
 * 3. Multi-iteration execution until task completion
 * 4. Dependency awareness and relationship understanding
 */

import { NextRequest, NextResponse } from "next/server";
import { BackendChatAgent } from "@/agents/backendChatAgent/BackendChatAgent";
import type { AgentChatRequest } from "@/agents/backendChatAgent/BackendChatAgent";
import { SystemState } from "@/interfaces/stateManagement/StateManagerInterfaces";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { logM } from "@/managers/LogManager";

// In-memory cache for agent instances (per project)
const agentInstances: Map<string, BackendChatAgent> = new Map();

/**
 * Get or create a BackendChatAgent for a project
 */
function getAgent(projectId: string, modelConfig?: ModelConfig): BackendChatAgent {
    const cacheKey = projectId || 'default';
    
    if (!agentInstances.has(cacheKey)) {
        agentInstances.set(cacheKey, new BackendChatAgent({
            modelConfig,
            executionConfig: {
                maxIterations: 10,
                maxEntityRequestsPerIteration: 5,
                enableAutoVerification: true,
                enableFeedback: true,
                verboseLogging: false
            }
        }));
    }
    
    return agentInstances.get(cacheKey)!;
}

/**
 * POST /api/backend-agent
 * Process a message using the agent system
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        
        const {
            message,
            userMessage,
            currentState,
            projectId,
            modelConfig,
            clearHistory,
            executionFeedback
        } = body as {
            message?: string;
            userMessage?: string;
            currentState: SystemState;
            projectId?: string;
            modelConfig?: ModelConfig;
            clearHistory?: boolean;
            executionFeedback?: {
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
            };
        };

        // Validate required fields
        const userPrompt = userMessage || message;
        if (!userPrompt || typeof userPrompt !== 'string') {
            return NextResponse.json(
                { error: 'Message or userMessage is required and must be a string' },
                { status: 400 }
            );
        }

        if (!currentState) {
            return NextResponse.json(
                { error: 'Current state is required for context' },
                { status: 400 }
            );
        }

        // Validate state structure
        if (!isValidSystemState(currentState)) {
            return NextResponse.json(
                { error: 'Invalid system state structure' },
                { status: 400 }
            );
        }

        logM.log('[Backend Agent API] Processing request:', {
            projectId,
            messageLength: userPrompt.length,
            servicesCount: currentState.services?.length || 0,
            middlewaresCount: currentState.middlewares?.length || 0,
            endpointsCount: currentState.endpoints?.length || 0,
            functionsCount: currentState.functions?.length || 0,
            modelsCount: currentState.models?.length || 0
        });

        // Get or create agent
        const agent = getAgent(projectId || 'default', modelConfig);

        // Clear history if requested
        if (clearHistory) {
            agent.clearHistory();
            logM.log('[Backend Agent API] Cleared conversation history');
        }

        // Process message
        const agentRequest: AgentChatRequest = {
            userMessage: userPrompt,
            currentState,
            executionFeedback
        };

        const response = await agent.processMessage(agentRequest);

        logM.log('[Backend Agent API] Generated response:', {
            success: response.success,
            action: response.action.type,
            commandsCount: response.commandsGenerated.length,
            entityRequestsCount: response.entityRequestsMade.length,
            isComplete: response.isComplete
        });

        // Return response
        return NextResponse.json({
            success: response.success,
            message: response.message,
            action: response.action,
            commands: response.commandsGenerated,
            entityRequests: response.entityRequestsMade,
            warnings: response.warnings,
            errors: response.errors,
            suggestedFollowUps: response.suggestedFollowUps,
            isComplete: response.isComplete
        });

    } catch (error) {
        logM.error('[Backend Agent API] Error:', error);
        
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to process backend agent request',
                details: error instanceof Error ? error.message : 'Unknown error',
                commands: [],
                message: 'An error occurred while processing your request.',
                action: { type: 'provide_analysis' },
                isComplete: false
            },
            { status: 500 }
        );
    }
}

/**
 * GET /api/backend-agent
 * Get agent info and system context
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const action = searchParams.get('action') || 'info';
        const projectId = searchParams.get('projectId') || 'default';

        if (action === 'context') {
            // Return abstract context for the current state
            const stateParam = searchParams.get('state');
            if (!stateParam) {
                return NextResponse.json(
                    { error: 'State parameter required for context action' },
                    { status: 400 }
                );
            }

            try {
                const state = JSON.parse(stateParam);
                const agent = getAgent(projectId);
                const contextText = agent.getAbstractContextText(state);

                return NextResponse.json({
                    success: true,
                    context: contextText
                });
            } catch (e) {
                return NextResponse.json(
                    { error: 'Invalid state JSON' },
                    { status: 400 }
                );
            }
        }

        // Default: return service info
        return NextResponse.json({
            service: 'Backend Chat Agent',
            status: 'operational',
            version: '2.0.0',
            description: 'AI-powered backend design agent with abstract-to-detailed context system',
            features: [
                'Abstract system overview with entity IDs and names',
                'On-demand entity detail retrieval',
                'Multi-iteration execution until task completion',
                'Dependency-aware command generation',
                'Relationship understanding between entities'
            ],
            endpoints: {
                POST: {
                    description: 'Process a message using the agent',
                    body: {
                        message: 'string (required) - Natural language request',
                        currentState: 'SystemState (required) - Current system state',
                        projectId: 'string (optional) - Project ID for session tracking',
                        modelConfig: 'ModelConfig (optional) - AI model configuration',
                        clearHistory: 'boolean (optional) - Clear conversation history',
                        mode: '"single" | "loop" (optional) - Execution mode'
                    },
                    response: {
                        success: 'boolean',
                        message: 'string',
                        action: 'AgentAction',
                        commands: 'StateCommand[]',
                        entityRequests: 'EntityRequest[]',
                        warnings: 'string[]',
                        errors: 'string[]',
                        suggestedFollowUps: 'string[]?',
                        isComplete: 'boolean'
                    }
                },
                GET: {
                    description: 'Get agent info or context',
                    params: {
                        action: '"info" | "context"',
                        projectId: 'string (optional)',
                        state: 'JSON string (required for context action)'
                    }
                }
            },
            agentActions: [
                'request_entities - Request detailed entity information',
                'generate_commands - Generate commands to execute',
                'ask_clarification - Ask for user clarification',
                'provide_analysis - Provide analysis and recommendations',
                'task_complete - Mark task as complete'
            ],
            examplePrompts: [
                'Create a PaymentService with processPayment and refund methods',
                'Add rate limiting middleware to all public endpoints',
                'Create a complete CRUD API for the Product model',
                'Set up authentication flow with login and registration endpoints',
                'Analyze the current system and suggest improvements'
            ]
        });

    } catch (error) {
        logM.error('[Backend Agent API] Error:', error);
        return NextResponse.json(
            { error: 'Failed to get agent info' },
            { status: 500 }
        );
    }
}

/**
 * DELETE /api/backend-agent
 * Clear agent session for a project
 */
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const projectId = searchParams.get('projectId') || 'default';

        if (agentInstances.has(projectId)) {
            agentInstances.get(projectId)!.clearHistory();
            logM.log('[Backend Agent API] Cleared session for project:', projectId);
        }

        return NextResponse.json({
            success: true,
            message: `Agent session cleared for project: ${projectId}`
        });

    } catch (error) {
        logM.error('[Backend Agent API] Error clearing session:', error);
        return NextResponse.json(
            { error: 'Failed to clear agent session' },
            { status: 500 }
        );
    }
}

/**
 * Validate that an object is a valid SystemState
 */
function isValidSystemState(state: unknown): state is SystemState {
    if (!state || typeof state !== 'object') return false;
    
    const s = state as Record<string, unknown>;
    
    // Check required arrays exist (can be empty)
    if (!Array.isArray(s.services)) return false;
    if (!Array.isArray(s.middlewares)) return false;
    if (!Array.isArray(s.endpoints)) return false;
    if (!Array.isArray(s.functions)) return false;
    
    return true;
}

