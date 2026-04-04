/**
 * Task Verification Manager
 * Verifies if tasks requested by users are actually completed
 * Compares expected state with actual state after command execution
 */

import { SystemState } from "@/interfaces/stateManagement/StateManagerInterfaces";
import { StateCommand, CommandExecutionResult } from "@/interfaces/stateManagement/CommandInterfaces";
import { logM } from "@/managers/LogManager";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";

export interface TaskVerificationResult {
    /** Whether the task is complete */
    isComplete: boolean;
    
    /** What was expected to be done */
    expectedChanges: string[];
    
    /** What was actually done */
    actualChanges: string[];
    
    /** Missing or incomplete items */
    missingItems: string[];
    
    /** Confidence level (0-1) */
    confidence: number;
    
    /** Detailed analysis */
    analysis: string;
    
    /** Suggestions for completion if incomplete */
    completionSuggestions: string[];
}

export interface TaskIntent {
    /** The original user request */
    originalRequest: string;
    
    /** Extracted intent (what the user wants) */
    intent: string;
    
    /** Expected entities to be created/modified */
    expectedEntities: {
        services?: string[];
        middlewares?: string[];
        endpoints?: string[];
        functions?: string[];
    };
    
    /** Expected properties/features */
    expectedFeatures: string[];
}

/**
 * Task Verification Manager
 * Verifies if user requests have been fully completed
 */
export class TaskVerificationManager {
    /**
     * Verify if a task is complete by comparing expected vs actual state
     */
    verifyTaskCompletion(
        userRequest: string,
        expectedState: SystemState,
        actualState: SystemState,
        executedCommands: StateCommand[],
        executionResults: CommandExecutionResult[]
    ): TaskVerificationResult {
        logM.log('[TaskVerificationManager] Verifying task completion:', userRequest);

        // Extract intent from user request
        const intent = this.extractIntent(userRequest);
        
        // Analyze expected changes from commands
        const expectedChanges = this.analyzeExpectedChanges(executedCommands, expectedState);
        
        // Analyze actual changes from execution results
        const actualChanges = this.analyzeActualChanges(executionResults, actualState);
        
        // Compare expected vs actual
        const comparison = this.compareStates(expectedState, actualState, intent);
        
        // Generate completion suggestions
        const completionSuggestions = this.generateCompletionSuggestions(
            comparison.missingItems,
            intent,
            actualState
        );

        const confidence = this.calculateConfidence(comparison, expectedChanges, actualChanges);

        return {
            isComplete: comparison.isComplete,
            expectedChanges,
            actualChanges,
            missingItems: comparison.missingItems,
            confidence,
            analysis: comparison.analysis,
            completionSuggestions
        };
    }

    /**
     * Extract intent from user request
     */
    private extractIntent(userRequest: string): TaskIntent {
        const lowerRequest = userRequest.toLowerCase();
        
        // Extract entity names mentioned
        const services = this.extractEntityNames(userRequest, ['service', 'services']);
        const middlewares = this.extractEntityNames(userRequest, ['middleware', 'middlewares']);
        const endpoints = this.extractEntityNames(userRequest, ['endpoint', 'endpoints', 'route', 'routes', 'api']);
        const functions = this.extractEntityNames(userRequest, ['function', 'functions', 'method', 'methods']);

        // Extract action keywords
        const actions = this.extractActions(userRequest);

        return {
            originalRequest: userRequest,
            intent: this.summarizeIntent(userRequest, actions),
            expectedEntities: {
                services: services.length > 0 ? services : undefined,
                middlewares: middlewares.length > 0 ? middlewares : undefined,
                endpoints: endpoints.length > 0 ? endpoints : undefined,
                functions: functions.length > 0 ? functions : undefined
            },
            expectedFeatures: this.extractFeatures(userRequest)
        };
    }

    /**
     * Extract entity names from request
     */
    private extractEntityNames(request: string, keywords: string[]): string[] {
        const names: string[] = [];
        const lowerRequest = request.toLowerCase();
        
        for (const keyword of keywords) {
            const regex = new RegExp(`${keyword}\\s+(?:called|named|with name|for)\\s+['"]?([a-zA-Z0-9_]+)['"]?`, 'gi');
            let match;
            while ((match = regex.exec(lowerRequest)) !== null) {
                names.push(match[1]);
            }
            
            // Also look for patterns like "create a service UserService"
            const createRegex = new RegExp(`(?:create|add|make)\\s+(?:a\\s+)?${keyword}\\s+(?:called\\s+)?['"]?([A-Z][a-zA-Z0-9_]*)['"]?`, 'gi');
            while ((match = createRegex.exec(lowerRequest)) !== null) {
                names.push(match[1]);
            }
        }
        
        return [...new Set(names)];
    }

    /**
     * Extract action keywords
     */
    private extractActions(request: string): string[] {
        const actions: string[] = [];
        const lowerRequest = request.toLowerCase();
        
        const actionKeywords = [
            'create', 'add', 'make', 'build',
            'update', 'modify', 'change', 'edit',
            'delete', 'remove', 'drop',
            'connect', 'link', 'attach',
            'implement', 'add functionality'
        ];
        
        for (const keyword of actionKeywords) {
            if (lowerRequest.includes(keyword)) {
                actions.push(keyword);
            }
        }
        
        return actions;
    }

    /**
     * Summarize intent
     */
    private summarizeIntent(request: string, actions: string[]): string {
        if (actions.length === 0) {
            return request;
        }
        
        const primaryAction = actions[0];
        const entityType = this.detectEntityType(request);
        
        return `${primaryAction} ${entityType}`;
    }

    /**
     * Detect entity type from request
     */
    private detectEntityType(request: string): string {
        const lowerRequest = request.toLowerCase();
        
        if (lowerRequest.includes('service')) return 'service';
        if (lowerRequest.includes('middleware')) return 'middleware';
        if (lowerRequest.includes('endpoint') || lowerRequest.includes('route') || lowerRequest.includes('api')) return 'endpoint';
        if (lowerRequest.includes('function') || lowerRequest.includes('method')) return 'function';
        
        return 'entity';
    }

    /**
     * Extract features from request
     */
    private extractFeatures(request: string): string[] {
        const features: string[] = [];
        const lowerRequest = request.toLowerCase();
        
        // Authentication features
        if (lowerRequest.includes('auth') || lowerRequest.includes('authentication') || lowerRequest.includes('login')) {
            features.push('authentication');
        }
        
        // CRUD features
        if (lowerRequest.includes('crud') || lowerRequest.includes('create') || lowerRequest.includes('read') || 
            lowerRequest.includes('update') || lowerRequest.includes('delete')) {
            features.push('crud');
        }
        
        // Validation features
        if (lowerRequest.includes('validate') || lowerRequest.includes('validation')) {
            features.push('validation');
        }
        
        // File upload features
        if (lowerRequest.includes('file') || lowerRequest.includes('upload')) {
            features.push('file-upload');
        }
        
        return features;
    }

    /**
     * Analyze expected changes from commands
     */
    private analyzeExpectedChanges(commands: StateCommand[], state: SystemState): string[] {
        const changes: string[] = [];
        
        for (const command of commands) {
            const action = command.action;
            const target = command.target;
            
            if (action.includes('ADD_SERVICE') || action.includes('addService')) {
                const serviceName = (command.data?.service as any)?.serviceName || target.service;
                changes.push(`Create service: ${serviceName}`);
            }
            
            if (action.includes('ADD_MIDDLEWARE') || action.includes('addMiddleware')) {
                const middlewareName = (command.data?.middleware as any)?.middlewareName || target.middleware;
                changes.push(`Create middleware: ${middlewareName}`);
            }
            
            if (action.includes('ADD_ENDPOINT') || action.includes('addEndpoint')) {
                const endpointName = target.endpoint?.name || 'endpoint';
                changes.push(`Create endpoint: ${endpointName}`);
            }
            
            if (action.includes('ADD_FUNCTION') || action.includes('addFunction')) {
                const functionName = (command.functionObject as any)?.functionName || target.functionId;
                changes.push(`Create function: ${functionName}`);
            }
            
            if (action.includes('UPDATE')) {
                const entityType = this.getEntityTypeFromAction(action);
                const entityId = this.getEntityIdFromTarget(target, action);
                changes.push(`Update ${entityType}: ${entityId}`);
            }
        }
        
        return changes;
    }

    /**
     * Analyze actual changes from execution results
     */
    private analyzeActualChanges(results: CommandExecutionResult[], state: SystemState): string[] {
        const changes: string[] = [];
        
        for (const result of results) {
            if (result.affectedEntities.created && result.affectedEntities.created.length > 0) {
                changes.push(`Created ${result.affectedEntities.created.length} entities`);
            }
            
            if (result.affectedEntities.modified && result.affectedEntities.modified.length > 0) {
                changes.push(`Modified ${result.affectedEntities.modified.length} entities`);
            }
            
            if (result.affectedEntities.deleted && result.affectedEntities.deleted.length > 0) {
                changes.push(`Deleted ${result.affectedEntities.deleted.length} entities`);
            }
        }
        
        return changes;
    }

    /**
     * Compare expected vs actual state
     */
    private compareStates(
        expectedState: SystemState,
        actualState: SystemState,
        intent: TaskIntent
    ): { isComplete: boolean; missingItems: string[]; analysis: string } {
        const missingItems: string[] = [];
        let isComplete = true;
        
        // Check for expected services
        if (intent.expectedEntities.services) {
            for (const serviceName of intent.expectedEntities.services) {
                const found = actualState.services.some(s => 
                    s.serviceName.toLowerCase().includes(serviceName.toLowerCase())
                );
                if (!found) {
                    missingItems.push(`Service: ${serviceName}`);
                    isComplete = false;
                }
            }
        }
        
        // Check for expected middlewares
        if (intent.expectedEntities.middlewares) {
            for (const middlewareName of intent.expectedEntities.middlewares) {
                const found = actualState.middlewares.some(m => 
                    m.middlewareName.toLowerCase().includes(middlewareName.toLowerCase())
                );
                if (!found) {
                    missingItems.push(`Middleware: ${middlewareName}`);
                    isComplete = false;
                }
            }
        }
        
        // Check for expected endpoints
        if (intent.expectedEntities.endpoints) {
            for (const endpointName of intent.expectedEntities.endpoints) {
                const found = actualState.endpoints.some(e => 
                    e.name.toLowerCase().includes(endpointName.toLowerCase())
                );
                if (!found) {
                    missingItems.push(`Endpoint: ${endpointName}`);
                    isComplete = false;
                }
            }
        }
        
        // Check for expected functions
        if (intent.expectedEntities.functions) {
            for (const functionName of intent.expectedEntities.functions) {
                const found = actualState.functions.some(f => 
                    f.functionName.toLowerCase().includes(functionName.toLowerCase())
                );
                if (!found) {
                    missingItems.push(`Function: ${functionName}`);
                    isComplete = false;
                }
            }
        }
        
        // Generate analysis
        const analysis = this.generateAnalysis(intent, missingItems, actualState);
        
        return { isComplete, missingItems, analysis };
    }

    /**
     * Generate analysis text
     */
    private generateAnalysis(
        intent: TaskIntent,
        missingItems: string[],
        actualState: SystemState
    ): string {
        if (missingItems.length === 0) {
            return `Task appears to be complete. All expected entities have been created.`;
        }
        
        return `Task is incomplete. Missing: ${missingItems.join(', ')}. ` +
               `Current state has ${actualState.services.length} services, ` +
               `${actualState.middlewares.length} middlewares, ` +
               `${actualState.endpoints.length} endpoints, ` +
               `${actualState.functions.length} functions.`;
    }

    /**
     * Generate completion suggestions
     */
    private generateCompletionSuggestions(
        missingItems: string[],
        intent: TaskIntent,
        actualState: SystemState
    ): string[] {
        const suggestions: string[] = [];
        
        for (const missing of missingItems) {
            if (missing.startsWith('Service:')) {
                const serviceName = missing.replace('Service:', '').trim();
                suggestions.push(`Create the service "${serviceName}" with appropriate functions and dependencies`);
            }
            
            if (missing.startsWith('Middleware:')) {
                const middlewareName = missing.replace('Middleware:', '').trim();
                suggestions.push(`Create the middleware "${middlewareName}" with proper configuration`);
            }
            
            if (missing.startsWith('Endpoint:')) {
                const endpointName = missing.replace('Endpoint:', '').trim();
                suggestions.push(`Create the endpoint "${endpointName}" with proper HTTP method and path`);
            }
            
            if (missing.startsWith('Function:')) {
                const functionName = missing.replace('Function:', '').trim();
                suggestions.push(`Create the function "${functionName}" with implementation steps`);
            }
        }
        
        return suggestions;
    }

    /**
     * Calculate confidence level
     */
    private calculateConfidence(
        comparison: { isComplete: boolean; missingItems: string[] },
        expectedChanges: string[],
        actualChanges: string[]
    ): number {
        if (comparison.isComplete) {
            return 1.0;
        }
        
        const expectedCount = expectedChanges.length;
        const actualCount = actualChanges.length;
        const missingCount = comparison.missingItems.length;
        
        if (expectedCount === 0) {
            return 0.5; // Can't verify if no expectations
        }
        
        const completionRatio = (expectedCount - missingCount) / expectedCount;
        return Math.max(0, Math.min(1, completionRatio));
    }

    /**
     * Get entity type from action
     */
    private getEntityTypeFromAction(action: string): string {
        if (action.includes('SERVICE') || action.includes('Service')) return 'service';
        if (action.includes('MIDDLEWARE') || action.includes('Middleware')) return 'middleware';
        if (action.includes('ENDPOINT') || action.includes('Endpoint')) return 'endpoint';
        if (action.includes('FUNCTION') || action.includes('Function')) return 'function';
        return 'entity';
    }

    /**
     * Get entity ID from target
     */
    private getEntityIdFromTarget(target: any, action: string): string {
        if (target.service) return target.service;
        if (target.middleware) return target.middleware;
        if (target.endpoint?.name) return target.endpoint.name;
        if (target.functionId) return target.functionId;
        return 'unknown';
    }
}

