/**
 * Database Chat Agent Types
 * Type definitions for the database schema design agent system
 */

import { ModelInterface } from '@/interfaces';
import { ExternalControllerQuery } from '@/interfaces/contextInterfaces/ExternalControllerContext';

// ==================== MODEL SUMMARY TYPES ====================

export interface ModelSummary {
    name: string;
    propertyCount: number;
    referenceCount: number;
    referencedBy: string[];
    hasTimestamps: boolean;
    hasId: boolean;
    normalFormIssues: NormalFormIssue[];
    existingProperties: string[]; // List of property names already on this model
}

export interface NormalFormIssue {
    type: '1NF' | '2NF' | '3NF';
    description: string;
    affectedProperty?: string;
    suggestion: string;
    severity: 'warning' | 'error';
}

export interface SchemaAnalysisContext {
    summary: {
        totalModels: number;
        totalProperties: number;
        totalReferences: number;
        normalizationScore: number; // 0-100
    };
    models: ModelSummary[];
    relationships: RelationshipSummary[];
    issues: NormalFormIssue[];
    metadata: {
        hasUserModel: boolean;
        userModelValid: boolean;
        userModelIssues: string[];
    };
}

export interface RelationshipSummary {
    sourceModel: string;
    targetModel: string;
    fieldName: string;
    type: 'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many';
    isArray: boolean;
}

// ==================== AGENT ACTION TYPES ====================

export type DatabaseAgentActionType =
    | 'analyze_schema'        // Agent analyzes current schema for issues
    | 'generate_queries'      // Agent generates queries to execute
    | 'request_clarification' // Agent asks for user clarification
    | 'provide_recommendations' // Agent provides normalization recommendations
    | 'task_complete';        // Agent indicates task is complete

export interface DatabaseAgentAction {
    type: DatabaseAgentActionType;

    // For analyze_schema
    schemaAnalysis?: SchemaAnalysisContext;

    // For generate_queries
    queries?: ExternalControllerQuery[];
    queryExplanation?: string;
    normalizationChanges?: string[];

    // For request_clarification
    clarificationQuestion?: string;
    suggestedOptions?: string[];

    // For provide_recommendations
    recommendations?: {
        summary: string;
        normalFormIssues: NormalFormIssue[];
        suggestedChanges: string[];
        designPatterns?: string[];
    };

    // For task_complete
    completionSummary?: string;
    accomplishments?: string[];
    schemaQuality?: {
        normalForm: '1NF' | '2NF' | '3NF' | 'BCNF';
        score: number;
        improvements: string[];
    };
    suggestedFollowUps?: string[];
}

// ==================== AGENT RESPONSE TYPES ====================

export interface DatabaseAgentResponse {
    success: boolean;
    action: DatabaseAgentAction;
    thinking?: string; // AI's reasoning (for debugging)
    warnings?: string[];
    errors?: string[];
}

// ==================== EXECUTION LOOP TYPES ====================

export interface QueryExecutionResult {
    queryId: string;
    queryType: string;
    success: boolean;
    error?: string;
    modelAffected?: string;
    propertyAffected?: string;
}

export interface DatabaseAgentIteration {
    iterationNumber: number;
    userMessage: string;
    contextProvided: string[];
    agentResponse: DatabaseAgentResponse;
    queriesExecuted?: ExternalControllerQuery[];
    executionResults?: QueryExecutionResult[];
    modelsSnapshot?: ModelInterface[];
    timestamp: Date;
}

export interface DatabaseAgentExecutionConfig {
    maxIterations: number;
    enableNormalizationCheck: boolean;
    targetNormalForm: '1NF' | '2NF' | '3NF' | 'BCNF';
    autoFixNormalizationIssues: boolean;
    verboseLogging: boolean;
}

export interface DatabaseAgentExecutionResult {
    success: boolean;
    iterations: DatabaseAgentIteration[];
    finalModels: ModelInterface[];
    totalQueriesExecuted: number;
    taskCompleted: boolean;
    completionSummary?: string;
    schemaQuality?: {
        normalForm: '1NF' | '2NF' | '3NF' | 'BCNF';
        score: number;
        improvements: string[];
    };
    errors: string[];
    warnings: string[];
}

// ==================== EXECUTION FEEDBACK TYPES ====================

export interface ExecutionFeedback {
    queriesExecuted: number;
    queriesSucceeded: number;
    queriesFailed: number;
    successfulQueries: Array<{
        queryId: string;
        queryType: string;
        modelName?: string;
        propertyName?: string;
        summary: string;
    }>;
    failedQueries: Array<{
        queryId: string;
        queryType: string;
        modelName?: string;
        propertyName?: string;
        error: string;
    }>;
    schemaChanges?: {
        modelsAdded: number;
        modelsRemoved: number;
        propertiesAdded: number;
        propertiesRemoved: number;
        referencesCreated: number;
    };
}

// ==================== PROMPT CONTEXT TYPES ====================

export interface DatabasePromptContext {
    schemaContext: SchemaAnalysisContext;
    previousIterations: DatabaseAgentIteration[];
    userRequest: string;
    executionHistory: QueryExecutionResult[];
    executionFeedback?: ExecutionFeedback;
    conversationHistory?: { role: string; content: string }[];
}

// ==================== SYSTEM CONSTRAINTS ====================

/**
 * System constraints for schema generation
 * These are auto-added by the system and should NOT be generated
 */
export const SYSTEM_AUTO_FIELDS = {
    /** Fields automatically added to every model - DO NOT generate these */
    autoAddedFields: ['id', '_id', 'createdAt', 'updatedAt', 'created_at', 'updated_at'],

    /** User model required fields with exact naming */
    userModelRequiredFields: ['username', 'password', 'email'] as const,

    /** Invalid variations of user fields that should NOT be used */
    invalidUserFieldVariations: [
        'hashPassword', 'hashedPassword', 'passwordHash', 'pass', 'pwd',
        'user_name', 'userName', 'name', 'displayName',
        'user_email', 'userEmail', 'emailAddress', 'mail'
    ]
} as const;

// ==================== CALLBACKS ====================

export interface DatabaseAgentCallbacks {
    /** Execute queries and return results */
    executeQueries: (queries: ExternalControllerQuery[]) => Promise<QueryExecutionResult[]>;

    /** Get current models state */
    getCurrentModels: () => ModelInterface[];

    /** Called on each iteration (for UI updates) */
    onIteration?: (iteration: DatabaseAgentIteration) => void;

    /** Called when agent requests clarification */
    onClarificationNeeded?: (question: string, options: string[]) => Promise<string>;

    /** Called on progress update */
    onProgress?: (message: string, progress: number) => void;
}

