/**
 * Database Agent Execution Loop
 * Manages the multi-iteration execution cycle for database schema design
 * Implements looping mechanism until task completion with 3NF verification
 */

import { ModelInterface } from '@/interfaces';
import { ExternalControllerQuery } from '@/interfaces/contextInterfaces/ExternalControllerContext';
import {
    DatabaseAgentExecutionConfig,
    DatabaseAgentExecutionResult,
    DatabaseAgentIteration,
    DatabaseAgentResponse,
    DatabaseAgentAction,
    DatabasePromptContext,
    QueryExecutionResult,
    DatabaseAgentCallbacks,
    ExecutionFeedback,
    SYSTEM_AUTO_FIELDS
} from './types';
import { SchemaAnalyzer } from './SchemaAnalyzer';
import { DatabaseAgentPromptBuilder } from './DatabaseAgentPromptBuilder';

export class DatabaseAgentExecutionLoop {
    private schemaAnalyzer: SchemaAnalyzer;
    private promptBuilder: DatabaseAgentPromptBuilder;
    private config: DatabaseAgentExecutionConfig;

    constructor(config?: Partial<DatabaseAgentExecutionConfig>) {
        this.schemaAnalyzer = new SchemaAnalyzer();
        this.promptBuilder = new DatabaseAgentPromptBuilder();

        this.config = {
            maxIterations: config?.maxIterations || 10,
            enableNormalizationCheck: config?.enableNormalizationCheck ?? true,
            targetNormalForm: config?.targetNormalForm || '3NF',
            autoFixNormalizationIssues: config?.autoFixNormalizationIssues ?? true,
            verboseLogging: config?.verboseLogging ?? false
        };
    }

    /**
     * Execute the agent loop for a user request
     */
    async execute(
        userRequest: string,
        callbacks: DatabaseAgentCallbacks,
        generateAIResponse: (systemPrompt: string, userPrompt: string) => Promise<string>,
        conversationHistory?: { role: string; content: string }[]
    ): Promise<DatabaseAgentExecutionResult> {
        const iterations: DatabaseAgentIteration[] = [];
        const errors: string[] = [];
        const warnings: string[] = [];
        let totalQueriesExecuted = 0;
        let taskCompleted = false;
        let completionSummary: string | undefined;
        let schemaQuality: DatabaseAgentExecutionResult['schemaQuality'] | undefined;

        // Get initial models
        let currentModels = callbacks.getCurrentModels();
        const executionHistory: QueryExecutionResult[] = [];

        // System prompt (constant)
        const systemPrompt = this.promptBuilder.buildSystemPrompt();

        for (let iterationNum = 1; iterationNum <= this.config.maxIterations; iterationNum++) {
            if (this.config.verboseLogging) {
                console.log(`[DatabaseAgentExecutionLoop] Starting iteration ${iterationNum}`);
            }

            // Notify progress
            if (callbacks.onProgress) {
                callbacks.onProgress(
                    `Processing iteration ${iterationNum}/${this.config.maxIterations}`,
                    (iterationNum / this.config.maxIterations) * 100
                );
            }

            try {
                // Analyze current schema
                const schemaContext = this.schemaAnalyzer.analyzeSchema(currentModels);

                // Build prompt context
                const promptContext: DatabasePromptContext = {
                    schemaContext,
                    previousIterations: iterations,
                    userRequest,
                    executionHistory,
                    conversationHistory
                };

                // Build user prompt
                const userPrompt = this.promptBuilder.buildUserPrompt(promptContext);

                // Generate AI response
                const rawResponse = await generateAIResponse(systemPrompt, userPrompt);

                // Parse response
                const agentResponse = this.parseAgentResponse(rawResponse);

                // Validate and filter queries
                if (agentResponse.action.type === 'generate_queries' && agentResponse.action.queries) {
                    agentResponse.action.queries = this.filterProhibitedFields(agentResponse.action.queries);
                    
                    // Validate User model fields
                    const userModelIssues = this.validateUserModelFields(agentResponse.action.queries);
                    if (userModelIssues.length > 0) {
                        warnings.push(...userModelIssues);
                    }
                }

                // Create iteration record
                const iteration: DatabaseAgentIteration = {
                    iterationNumber: iterationNum,
                    userMessage: iterationNum === 1 ? userRequest : 'Continuation',
                    contextProvided: this.getContextProvided(promptContext),
                    agentResponse,
                    timestamp: new Date()
                };

                // Handle the action
                switch (agentResponse.action.type) {
                    case 'analyze_schema':
                        // Schema analysis - continue to next iteration
                        if (this.config.verboseLogging) {
                            console.log('[DatabaseAgentExecutionLoop] Schema analysis performed');
                        }
                        break;

                    case 'generate_queries':
                        // Execute queries
                        const queries = agentResponse.action.queries || [];
                        if (queries.length > 0) {
                            const results = await callbacks.executeQueries(queries);
                            iteration.queriesExecuted = queries;
                            iteration.executionResults = results;

                            // Update models after execution
                            currentModels = callbacks.getCurrentModels();
                            iteration.modelsSnapshot = currentModels;

                            // Track execution history
                            executionHistory.push(...results);
                            totalQueriesExecuted += queries.length;

                            // Check for errors
                            const failedResults = results.filter(r => !r.success);
                            if (failedResults.length > 0) {
                                for (const failed of failedResults) {
                                    errors.push(`Query failed: ${failed.error || 'Unknown error'}`);
                                }
                            }

                            // Log normalization changes
                            if (agentResponse.action.normalizationChanges) {
                                for (const change of agentResponse.action.normalizationChanges) {
                                    if (this.config.verboseLogging) {
                                        console.log(`[DatabaseAgentExecutionLoop] Normalization: ${change}`);
                                    }
                                }
                            }
                        }
                        break;

                    case 'request_clarification':
                        // Handle clarification request
                        if (callbacks.onClarificationNeeded) {
                            const answer = await callbacks.onClarificationNeeded(
                                agentResponse.action.clarificationQuestion || 'Please clarify your request',
                                agentResponse.action.suggestedOptions || []
                            );
                            // For now, just note the clarification was requested
                            warnings.push(`Clarification requested: ${agentResponse.action.clarificationQuestion}`);
                        } else {
                            // If no callback, we can't get clarification - stop the loop
                            warnings.push('Clarification needed but no callback provided');
                            taskCompleted = true;
                        }
                        break;

                    case 'provide_recommendations':
                        // Just record the recommendations
                        if (this.config.verboseLogging && agentResponse.action.recommendations) {
                            console.log('[DatabaseAgentExecutionLoop] Recommendations:', agentResponse.action.recommendations);
                        }
                        break;

                    case 'task_complete':
                        taskCompleted = true;
                        completionSummary = agentResponse.action.completionSummary;
                        schemaQuality = agentResponse.action.schemaQuality;

                        // Final normalization check
                        if (this.config.enableNormalizationCheck) {
                            const finalAnalysis = this.schemaAnalyzer.analyzeSchema(currentModels);
                            if (finalAnalysis.issues.length > 0) {
                                warnings.push(`${finalAnalysis.issues.length} normalization issues remain`);
                            }
                            if (!schemaQuality) {
                                schemaQuality = {
                                    normalForm: this.determineNormalForm(finalAnalysis.issues),
                                    score: finalAnalysis.summary.normalizationScore,
                                    improvements: finalAnalysis.issues.map(i => i.suggestion).slice(0, 5)
                                };
                            }
                        }
                        break;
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
                        console.log('[DatabaseAgentExecutionLoop] Task marked as complete');
                    }
                    break;
                }

                // Add warnings from response
                if (agentResponse.warnings) {
                    warnings.push(...agentResponse.warnings);
                }

            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error';
                errors.push(`Iteration ${iterationNum} error: ${errorMessage}`);

                if (this.config.verboseLogging) {
                    console.error('[DatabaseAgentExecutionLoop] Iteration error:', error);
                }
            }
        }

        // If we hit max iterations without completing
        if (!taskCompleted) {
            warnings.push(`Reached maximum iterations (${this.config.maxIterations}) without task completion`);
        }

        // Get final models
        const finalModels = callbacks.getCurrentModels();

        // Final schema quality if not already set
        if (!schemaQuality) {
            const finalAnalysis = this.schemaAnalyzer.analyzeSchema(finalModels);
            schemaQuality = {
                normalForm: this.determineNormalForm(finalAnalysis.issues),
                score: finalAnalysis.summary.normalizationScore,
                improvements: finalAnalysis.issues.map(i => i.suggestion).slice(0, 5)
            };
        }

        return {
            success: errors.length === 0 && taskCompleted,
            iterations,
            finalModels,
            totalQueriesExecuted,
            taskCompleted,
            completionSummary,
            schemaQuality,
            errors,
            warnings
        };
    }

    /**
     * Parse agent response from raw AI output
     */
    private parseAgentResponse(rawResponse: string): DatabaseAgentResponse {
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
            const action: DatabaseAgentAction = {
                type: parsed.action
            };

            // Copy action-specific fields
            switch (parsed.action) {
                case 'analyze_schema':
                    action.schemaAnalysis = parsed.schemaAnalysis;
                    break;

                case 'generate_queries':
                    action.queries = parsed.queries || [];
                    action.queryExplanation = parsed.queryExplanation;
                    action.normalizationChanges = parsed.normalizationChanges || [];
                    break;

                case 'request_clarification':
                    action.clarificationQuestion = parsed.clarificationQuestion;
                    action.suggestedOptions = parsed.suggestedOptions || [];
                    break;

                case 'provide_recommendations':
                    action.recommendations = parsed.recommendations;
                    break;

                case 'task_complete':
                    action.completionSummary = parsed.completionSummary;
                    action.accomplishments = parsed.accomplishments || [];
                    action.schemaQuality = parsed.schemaQuality;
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
                    type: 'provide_recommendations',
                    recommendations: {
                        summary: 'Failed to parse AI response',
                        normalFormIssues: [],
                        suggestedChanges: ['Check AI output format']
                    }
                },
                errors: [`Failed to parse response: ${error instanceof Error ? error.message : 'Unknown'}`]
            };
        }
    }

    /**
     * Filter out prohibited fields from queries
     */
    private filterProhibitedFields(queries: ExternalControllerQuery[]): ExternalControllerQuery[] {
        const prohibitedFields = SYSTEM_AUTO_FIELDS.autoAddedFields;

        return queries.map(query => {
            // Filter AddModel/BulkAddModels
            if (query.queryType === 'AddModel' && query.value) {
                const value = query.value as any;
                if (value.properties && Array.isArray(value.properties)) {
                    value.properties = value.properties.filter(
                        (p: any) => p?.name && !prohibitedFields.some(f => f.toLowerCase() === p.name.toLowerCase())
                    );
                }
            }

            if (query.queryType === 'BulkAddModels' && query.models) {
                query.models = query.models.map((model: any) => ({
                    ...model,
                    properties: (model.properties || []).filter(
                        (p: any) => p?.name && !prohibitedFields.some(f => f.toLowerCase() === p.name.toLowerCase())
                    )
                }));
            }

            // Filter AddProperty
            if (query.queryType === 'AddProperty') {
                const propName = query.propertyName?.toLowerCase();
                if (propName && prohibitedFields.some(f => f.toLowerCase() === propName)) {
                    // Mark as invalid by setting queryType to empty
                    return { ...query, _skip: true };
                }
            }

            return query;
        }).filter(q => !(q as any)._skip);
    }

    /**
     * Validate User model field naming
     */
    private validateUserModelFields(queries: ExternalControllerQuery[]): string[] {
        const issues: string[] = [];
        const requiredFields = SYSTEM_AUTO_FIELDS.userModelRequiredFields;
        const invalidVariations = SYSTEM_AUTO_FIELDS.invalidUserFieldVariations as readonly string[];

        for (const query of queries) {
            // Check AddModel for User
            if (query.queryType === 'AddModel' && query.modelName?.toLowerCase() === 'user') {
                const value = query.value as any;
                const properties = (value?.properties || []) as any[];

                // Check for invalid variations
                for (const prop of properties) {
                    if (prop?.name && invalidVariations.includes(prop.name)) {
                        issues.push(`User model has invalid field '${prop.name}'. Use standard naming: ${requiredFields.join(', ')}`);
                    }
                }

                // Check password field
                const passwordField = properties.find((p: any) =>
                    p?.name && (p.name.toLowerCase().includes('password') || p.name.toLowerCase().includes('pass'))
                );
                if (passwordField && passwordField.name !== 'password') {
                    issues.push(`User model password field should be named 'password', not '${passwordField.name}'`);
                }

                // Check email field
                const emailField = properties.find((p: any) =>
                    p?.name && (p.name.toLowerCase().includes('email') || p.name.toLowerCase().includes('mail'))
                );
                if (emailField && emailField.name !== 'email') {
                    issues.push(`User model email field should be named 'email', not '${emailField.name}'`);
                }

                // Check username field
                const usernameField = properties.find((p: any) =>
                    p?.name && (p.name.toLowerCase().includes('username') || p.name.toLowerCase() === 'name')
                );
                if (usernameField && usernameField.name !== 'username') {
                    issues.push(`User model username field should be named 'username', not '${usernameField.name}'`);
                }
            }

            // Check BulkAddModels
            if (query.queryType === 'BulkAddModels' && query.models) {
                for (const model of query.models) {
                    if (model.name?.toLowerCase() === 'user') {
                        const properties = model.properties || [];

                        for (const prop of properties) {
                            if (prop?.name && invalidVariations.includes(prop.name)) {
                                issues.push(`User model has invalid field '${prop.name}'. Use standard naming: ${requiredFields.join(', ')}`);
                            }
                        }
                    }
                }
            }
        }

        return issues;
    }

    /**
     * Determine the achieved normal form based on issues
     */
    private determineNormalForm(issues: { type: '1NF' | '2NF' | '3NF' }[]): '1NF' | '2NF' | '3NF' | 'BCNF' {
        const has1NFIssues = issues.some(i => i.type === '1NF');
        const has2NFIssues = issues.some(i => i.type === '2NF');
        const has3NFIssues = issues.some(i => i.type === '3NF');

        if (has1NFIssues) return '1NF';
        if (has2NFIssues) return '2NF';
        if (has3NFIssues) return '3NF';
        return 'BCNF'; // No issues means at least 3NF, possibly BCNF
    }

    /**
     * Get list of context types provided in this iteration
     */
    private getContextProvided(context: DatabasePromptContext): string[] {
        const provided: string[] = ['schema_analysis'];

        if (context.previousIterations.length > 0) {
            provided.push(`previous_iterations(${context.previousIterations.length})`);
        }

        if (context.executionHistory.length > 0) {
            provided.push(`execution_history(${context.executionHistory.length})`);
        }

        if (context.conversationHistory && context.conversationHistory.length > 0) {
            provided.push(`conversation_history(${context.conversationHistory.length})`);
        }

        return provided;
    }

    /**
     * Build execution feedback from results
     */
    buildExecutionFeedback(
        queries: ExternalControllerQuery[],
        results: QueryExecutionResult[]
    ): ExecutionFeedback {
        const successful = results.filter(r => r.success);
        const failed = results.filter(r => !r.success);

        return {
            queriesExecuted: results.length,
            queriesSucceeded: successful.length,
            queriesFailed: failed.length,
            successfulQueries: successful.map((r, i) => ({
                queryId: r.queryId,
                queryType: r.queryType,
                modelName: r.modelAffected,
                propertyName: r.propertyAffected,
                summary: `${r.queryType} on ${r.modelAffected || 'unknown'}`
            })),
            failedQueries: failed.map(r => ({
                queryId: r.queryId,
                queryType: r.queryType,
                modelName: r.modelAffected,
                propertyName: r.propertyAffected,
                error: r.error || 'Unknown error'
            }))
        };
    }

    /**
     * Get configuration
     */
    getConfig(): DatabaseAgentExecutionConfig {
        return { ...this.config };
    }

    /**
     * Update configuration
     */
    updateConfig(config: Partial<DatabaseAgentExecutionConfig>): void {
        this.config = { ...this.config, ...config };
    }
}

export default DatabaseAgentExecutionLoop;

