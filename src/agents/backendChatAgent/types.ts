/**
 * Backend Chat Agent Types
 * Type definitions for the agent system
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { StateCommand, CommandExecutionResult } from '@/interfaces/stateManagement/CommandInterfaces';

// ==================== ENTITY SUMMARY TYPES ====================

export interface EntitySummary {
    id: string;
    name: string;
    type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model';
}

export interface ServiceSummary extends EntitySummary {
    type: 'service';
    functionCount: number;
    dependsOn: string[]; // Service IDs it depends on
}

export interface MiddlewareSummary extends EntitySummary {
    type: 'middleware';
    middlewareType: string;
    dependsOn: string[]; // Service IDs it depends on
}

export interface EndpointSummary extends EntitySummary {
    type: 'endpoint';
    method: string;
    path: string;
    hasAuth: boolean;
    middlewareCount: number;
    // Detailed attachment info for better context
    middlewareIds?: string[];
    servicesRequired?: string[];
    modelsRequired?: string[];
    functionId?: string;
}

export interface FunctionSummary extends EntitySummary {
    type: 'function';
    isAsync: boolean;
    parameterCount: number;
    attachedTo: string[]; // Entity IDs this function is attached to
}

export interface ModelSummary extends EntitySummary {
    type: 'model';
    fieldCount: number;
    hasReferences: boolean;
}

export interface AbstractSystemContext {
    summary: {
        totalServices: number;
        totalMiddlewares: number;
        totalEndpoints: number;
        totalFunctions: number;
        totalModels: number;
    };
    services: ServiceSummary[];
    middlewares: MiddlewareSummary[];
    endpoints: EndpointSummary[];
    functions: FunctionSummary[];
    models: ModelSummary[];
    metadata: {
        runtime: string;
        databaseType: string;
        hasAuth: boolean;
        hasFileStorage: boolean;
        hasWebsocket: boolean;
    };
}

// ==================== ENTITY REQUEST TYPES ====================

export interface EntityRequest {
    type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model';
    id: string;
    reason?: string; // Why the AI needs this entity
}

export interface EntityResponse {
    type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model';
    id: string;
    found: boolean;
    data: any | null;
    relatedEntities?: {
        type: string;
        id: string;
        name: string;
        relationship: string;
    }[];
}

// ==================== DEPENDENCY TYPES ====================

export interface DependencyInfo {
    entityId: string;
    entityType: string;
    entityName: string;
    relationship: 'uses' | 'used_by' | 'contains' | 'attached_to';
}

export interface DependencyAnalysis {
    entity: EntitySummary;
    dependencies: DependencyInfo[];
    dependents: DependencyInfo[];
    canDelete: boolean;
    blockingReasons?: string[];
}

// ==================== AGENT ACTION TYPES ====================

export type AgentActionType = 
    | 'request_entities'      // AI requests more entity details
    | 'generate_commands'     // AI generates commands to execute
    | 'ask_clarification'     // AI asks for user clarification
    | 'provide_analysis'      // AI provides analysis/recommendations
    | 'task_complete';        // AI indicates task is complete

export interface AgentAction {
    type: AgentActionType;
    
    // For request_entities
    entityRequests?: EntityRequest[];
    
    // For generate_commands
    commands?: StateCommand[];
    commandExplanation?: string;
    
    // For ask_clarification
    clarificationQuestion?: string;
    suggestedOptions?: string[];
    
    // For provide_analysis
    analysis?: {
        summary: string;
        recommendations: string[];
        concerns?: string[];
        nextSteps?: string[];
    };
    
    // For task_complete
    completionSummary?: string;
    accomplishments?: string[];
    suggestedFollowUps?: string[];
}

// ==================== AGENT RESPONSE TYPES ====================

export interface AgentResponse {
    success: boolean;
    action: AgentAction;
    thinking?: string; // AI's reasoning (for debugging)
    warnings?: string[];
    errors?: string[];
}

// ==================== EXECUTION LOOP TYPES ====================

export interface AgentIteration {
    iterationNumber: number;
    userMessage: string;
    contextProvided: string[];
    agentResponse: AgentResponse;
    commandsExecuted?: StateCommand[];
    executionResults?: CommandExecutionResult[];
    stateSnapshot?: SystemState;
    timestamp: Date;
}

export interface AgentExecutionConfig {
    maxIterations: number;
    maxEntityRequestsPerIteration: number;
    enableAutoVerification: boolean;
    enableFeedback: boolean;
    verboseLogging: boolean;
}

export interface AgentExecutionResult {
    success: boolean;
    iterations: AgentIteration[];
    finalState: SystemState;
    totalCommandsExecuted: number;
    taskCompleted: boolean;
    completionSummary?: string;
    errors: string[];
    warnings: string[];
}

// ==================== COMMAND PLANNING TYPES ====================

export interface CommandPlan {
    steps: CommandPlanStep[];
    totalCommands: number;
    estimatedDependencies: string[];
    warnings: string[];
}

export interface CommandPlanStep {
    stepNumber: number;
    description: string;
    commands: StateCommand[];
    dependsOnSteps: number[];
    createsEntities: string[];
    requiresEntities: string[];
}

// ==================== EXECUTION FEEDBACK TYPES ====================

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

// ==================== PROMPT CONTEXT TYPES ====================

export interface PromptContext {
    abstractContext: AbstractSystemContext;
    detailedEntities: Map<string, any>;
    previousIterations: AgentIteration[];
    userRequest: string;
    executionHistory: CommandExecutionResult[];
    executionFeedback?: ExecutionFeedback;
}

