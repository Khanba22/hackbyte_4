/**
 * Backend Chat Interfaces
 * Defines interfaces for the AI-powered backend modification system
 */

import { StateCommand, CommandExecutionResult, TriggerExecutionResult } from '../stateManagement/CommandInterfaces';
import { SystemState } from '../stateManagement/StateManagerInterfaces';
import { ServiceInterface } from '../entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface } from '../entities/entity_blueprints/MiddlewareInterface';
import { EndPointInterface } from '../entities/entity_blueprints/EndPointInterface';
import { FunctionInterface } from '../entities/entity_blueprints/FunctionInterface';

/**
 * Request to the Backend Chat Interface
 */
export interface BackendChatRequest {
    /** User's natural language request */
    userPrompt: string;
    
    /** Current system state for context */
    currentState: SystemState;
    
    /** Optional project ID for tracking */
    projectId?: string;
    
    /** Optional conversation history for context */
    conversationHistory?: BackendChatMessage[];
    
    /** Enable iterative execution mode (default: false) */
    enableIterative?: boolean;
    
    /** Maximum iterations for iterative mode (default: 5) */
    maxIterations?: number;
    
    /** Execution results from previous iteration (for iterative mode) */
    previousExecutionResults?: CommandExecutionResult[];
    
    /** Entity requests from previous iteration */
    entityRequests?: Array<{
        type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model';
        id: string;
    }>;
}

/**
 * Response from the Backend Chat Interface
 */
export interface BackendChatResponse {
    /** Whether the command generation was successful */
    success: boolean;
    
    /** Generated commands to execute */
    commands: StateCommand[];
    
    /** Human-readable explanation of what will be done */
    explanation: string;
    
    /** Suggested follow-up actions */
    suggestedFollowUps?: string[];
    
    /** Warnings about the operations */
    warnings?: string[];
    
    /** Errors if generation failed */
    errors?: string[];
    
    /** Mode: 'modify' for state changes, 'query' for information requests */
    mode: 'modify' | 'query';
    
    /** Entity requests for context enhancement */
    entityRequests?: Array<{
        type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model';
        id: string;
    }>;
    
    /** Iterative execution result (if iterative mode is enabled) */
    iterativeResult?: {
        /** Whether task is complete */
        isComplete: boolean;
        
        /** Number of iterations performed */
        iterations: number;
        
        /** Verification result */
        verification: {
            isComplete: boolean;
            missingItems: string[];
            analysis: string;
            confidence: number;
        };
        
        /** Engineer feedback */
        feedback: {
            assessment: string;
            accomplishments: string[];
            concerns: string[];
            recommendations: Array<{
                priority: 'high' | 'medium' | 'low';
                category: string;
                suggestion: string;
                reasoning: string;
                examplePrompt?: string;
            }>;
        };
        
        /** Next steps */
        nextSteps: string[];
    };
}

/**
 * Chat message for conversation history
 */
export interface BackendChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp?: string;
}

/**
 * Result of executing backend chat commands
 */
export interface BackendChatExecutionResult {
    /** Overall success status */
    success: boolean;
    
    /** Results from executing individual commands */
    commandResults: CommandExecutionResult[];
    
    /** Summary of changes made */
    summary: {
        servicesAdded: string[];
        servicesModified: string[];
        servicesRemoved: string[];
        middlewaresAdded: string[];
        middlewaresModified: string[];
        middlewaresRemoved: string[];
        endpointsAdded: string[];
        endpointsModified: string[];
        endpointsRemoved: string[];
        functionsAdded: string[];
        functionsModified: string[];
        functionsRemoved: string[];
    };
    
    /** Errors encountered during execution */
    errors: string[];
    
    /** Warnings during execution */
    warnings: string[];
}

/**
 * AI-generated command structure (before conversion to StateCommand)
 * This is what the AI outputs, which is then validated and converted
 */
export interface AIGeneratedCommand {
    /** Action type string matching CommandAction enum values */
    action: string;
    
    /** Target entity specification */
    target: {
        service?: string;
        middleware?: string;
        endpoint?: {
            name: string;
            method?: string;
            path?: string;
        };
        functionId?: string;
        method?: string;
        model?: string;
    };
    
    /** Data payload for the command */
    data?: {
        service?: Partial<ServiceInterface>;
        middleware?: Partial<MiddlewareInterface>;
        endpoint?: Partial<EndPointInterface>;
        function?: Partial<FunctionInterface>;
        middlewareId?: string;
        serviceId?: string;
        functionId?: string;
        updates?: Record<string, unknown>;
        [key: string]: unknown;
    };
    
    /** Function object for function-related commands */
    functionObject?: FunctionInterface;
}

/**
 * AI Response structure from the language model
 */
export interface AIBackendChatResponse {
    /** Mode of response */
    mode: 'modify' | 'query';
    
    /** Explanation of what will be done */
    explanation: string;
    
    /** Generated commands */
    commands: AIGeneratedCommand[];
    
    /** Suggested follow-up prompts */
    suggestedFollowUps?: string[];
    
    /** Warnings about the operations */
    warnings?: string[];
    
    /** Entity requests for context enhancement */
    entityRequests?: Array<{
        type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model';
        id: string;
    }>;
}

/**
 * Validation result for AI-generated commands
 */
export interface CommandValidationResult {
    /** Whether all commands are valid */
    valid: boolean;
    
    /** Validated and converted commands */
    commands: StateCommand[];
    
    /** Validation errors for invalid commands */
    errors: {
        commandIndex: number;
        field: string;
        message: string;
    }[];
    
    /** Warnings that don't block execution */
    warnings: {
        commandIndex: number;
        message: string;
    }[];
}

/**
 * Context summary for the AI
 */
export interface BackendStateContext {
    /** Existing services with their IDs and names */
    services: { id: string; name: string; description: string }[];
    
    /** Existing middlewares with their IDs and names */
    middlewares: { id: string; name: string; type: string; description: string }[];
    
    /** Existing endpoints with their IDs, paths, and methods */
    endpoints: { id: string; name: string; path: string; method: string; description?: string }[];
    
    /** Existing functions with their IDs and names */
    functions: { id: string; name: string; attachedTo: string[] }[];
    
    /** Available middleware types */
    availableMiddlewareTypes: string[];
    
    /** Available HTTP methods */
    availableHttpMethods: string[];
    
    /** Available access levels */
    availableAccessLevels: string[];
}

/**
 * Backend Chat Interface Service
 */
export interface IBackendChatInterface {
    /**
     * Generate commands from natural language input
     */
    generateCommands(request: BackendChatRequest): Promise<BackendChatResponse>;
    
    /**
     * Validate AI-generated commands before execution
     */
    validateCommands(commands: AIGeneratedCommand[], currentState: SystemState): CommandValidationResult;
    
    /**
     * Check if a prompt is asking for state modification vs. query
     */
    classifyPrompt(prompt: string): 'modify' | 'query';
}

