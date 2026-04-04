/**
 * Software Engineer Feedback System
 * Analyzes completed tasks and provides intelligent recommendations
 * Thinks like a software engineer to suggest next steps
 */

import { SystemState } from "@/interfaces/stateManagement/StateManagerInterfaces";
import { StateCommand, CommandExecutionResult } from "@/interfaces/stateManagement/CommandInterfaces";
import { TaskVerificationResult } from "./TaskVerificationManager";
import { logM } from "@/managers/LogManager";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { EndPointInterface } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { MiddlewareInterface } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";

export interface EngineerFeedback {
    /** Overall assessment */
    assessment: string;

    /** What was accomplished */
    accomplishments: string[];

    /** Potential issues or concerns */
    concerns: string[];

    /** Recommended next steps */
    recommendations: Recommendation[];

    /** Best practices suggestions */
    bestPractices: string[];

    /** Architecture improvements */
    architectureSuggestions: string[];
}

export interface Recommendation {
    /** Priority level (high, medium, low) */
    priority: 'high' | 'medium' | 'low';

    /** Category of recommendation */
    category: 'security' | 'performance' | 'architecture' | 'testing' | 'documentation' | 'functionality';

    /** Recommendation text */
    suggestion: string;

    /** Why this is recommended */
    reasoning: string;

    /** Example prompt to implement */
    examplePrompt?: string;
}

/**
 * Software Engineer Feedback System
 * Provides intelligent feedback and recommendations after task completion
 */
export class SoftwareEngineerFeedbackSystem {
    /**
     * Generate feedback based on completed task
     */
    generateFeedback(
        userRequest: string,
        verificationResult: TaskVerificationResult,
        currentState: SystemState,
        executedCommands: StateCommand[],
        executionResults: CommandExecutionResult[]
    ): EngineerFeedback {
        logM.log('[SoftwareEngineerFeedbackSystem] Generating feedback for:', userRequest);

        const accomplishments = this.analyzeAccomplishments(executionResults, currentState);
        const concerns = this.identifyConcerns(currentState, executedCommands);
        const recommendations = this.generateRecommendations(
            userRequest,
            verificationResult,
            currentState,
            executedCommands
        );
        const bestPractices = this.suggestBestPractices(currentState, executedCommands);
        const architectureSuggestions = this.suggestArchitectureImprovements(currentState);

        const assessment = this.generateAssessment(
            accomplishments,
            concerns,
            verificationResult.isComplete
        );

        return {
            assessment,
            accomplishments,
            concerns,
            recommendations,
            bestPractices,
            architectureSuggestions
        };
    }

    /**
     * Analyze what was accomplished
     */
    private analyzeAccomplishments(
        results: CommandExecutionResult[],
        state: SystemState
    ): string[] {
        const accomplishments: string[] = [];

        let servicesCreated = 0;
        let middlewaresCreated = 0;
        let endpointsCreated = 0;
        let functionsCreated = 0;

        for (const result of results) {
            if (result.affectedEntities.created) {
                servicesCreated += result.affectedEntities.created.filter(id =>
                    state.services.some(s => s.id === id)
                ).length;
                middlewaresCreated += result.affectedEntities.created.filter(id =>
                    state.middlewares.some(m => m.id === id)
                ).length;
                endpointsCreated += result.affectedEntities.created.filter(id =>
                    state.endpoints.some(e => e.id === id)
                ).length;
                functionsCreated += result.affectedEntities.created.filter(id =>
                    state.functions.some(f => f.id === id)
                ).length;
            }
        }

        if (servicesCreated > 0) {
            accomplishments.push(`Created ${servicesCreated} service${servicesCreated > 1 ? 's' : ''}`);
        }

        if (middlewaresCreated > 0) {
            accomplishments.push(`Created ${middlewaresCreated} middleware${middlewaresCreated > 1 ? 's' : ''}`);
        }

        if (endpointsCreated > 0) {
            accomplishments.push(`Created ${endpointsCreated} endpoint${endpointsCreated > 1 ? 's' : ''}`);
        }

        if (functionsCreated > 0) {
            accomplishments.push(`Created ${functionsCreated} function${functionsCreated > 1 ? 's' : ''}`);
        }

        // Check for connections/dependencies
        const hasConnections = results.some(r =>
            r.edges.created && r.edges.created.length > 0
        );
        if (hasConnections) {
            accomplishments.push('Established entity connections and dependencies');
        }

        return accomplishments;
    }

    /**
     * Identify potential concerns
     */
    private identifyConcerns(
        state: SystemState,
        commands: StateCommand[]
    ): string[] {
        const concerns: string[] = [];

        // Check for services without functions
        const servicesWithoutFunctions = state.services.filter(s =>
            (!s.serviceFunctions || s.serviceFunctions.length === 0) &&
            (!s.functionIds || s.functionIds.length === 0)
        );
        if (servicesWithoutFunctions.length > 0) {
            concerns.push(`${servicesWithoutFunctions.length} service(s) have no functions defined`);
        }

        // Check for endpoints without handlers
        const endpointsWithoutHandlers = state.endpoints.filter(e =>
            !e.functionId && !(e as any).handlerFunction
        );
        if (endpointsWithoutHandlers.length > 0) {
            concerns.push(`${endpointsWithoutHandlers.length} endpoint(s) have no handler function`);
        }

        // Check for endpoints without authentication
        const publicEndpoints = state.endpoints.filter(e =>
            e.accessLevel === 'public' && e.requiresAuth === false
        );
        if (publicEndpoints.length > 0) {
            concerns.push(`${publicEndpoints.length} public endpoint(s) without authentication - consider security`);
        }

        // Check for middlewares without functions
        const middlewaresWithoutFunctions = state.middlewares.filter(m =>
            !m.functionId && !(m as any).handlerFunction
        );
        if (middlewaresWithoutFunctions.length > 0) {
            concerns.push(`${middlewaresWithoutFunctions.length} middleware(s) have no handler function`);
        }

        // Check for circular dependencies
        const hasCircularDeps = this.checkCircularDependencies(state);
        if (hasCircularDeps) {
            concerns.push('Potential circular dependencies detected - review service dependencies');
        }

        return concerns;
    }

    /**
     * Generate recommendations
     */
    private generateRecommendations(
        userRequest: string,
        verificationResult: TaskVerificationResult,
        state: SystemState,
        commands: StateCommand[]
    ): Recommendation[] {
        const recommendations: Recommendation[] = [];

        // If task is incomplete, recommend completion
        if (!verificationResult.isComplete) {
            recommendations.push({
                priority: 'high',
                category: 'functionality',
                suggestion: 'Complete the remaining items from your request',
                reasoning: 'Some expected entities or features are missing',
                examplePrompt: verificationResult.completionSuggestions.join('; ')
            });
        }

        // Security recommendations
        const securityRecs = this.generateSecurityRecommendations(state);
        recommendations.push(...securityRecs);

        // Architecture recommendations
        const archRecs = this.generateArchitectureRecommendations(state, userRequest);
        recommendations.push(...archRecs);

        // Testing recommendations
        const testingRecs = this.generateTestingRecommendations(state);
        recommendations.push(...testingRecs);

        // Documentation recommendations
        const docRecs = this.generateDocumentationRecommendations(state);
        recommendations.push(...docRecs);

        return recommendations;
    }

    /**
     * Generate security recommendations
     */
    private generateSecurityRecommendations(state: SystemState): Recommendation[] {
        const recommendations: Recommendation[] = [];

        // Check for authentication
        const endpointsWithoutAuth = state.endpoints.filter(e =>
            e.requiresAuth === false &&
            (e.accessLevel === 'private' || e.accessLevel === 'protected')
        );
        if (endpointsWithoutAuth.length > 0) {
            recommendations.push({
                priority: 'high',
                category: 'security',
                suggestion: `Add authentication middleware to ${endpointsWithoutAuth.length} endpoint(s)`,
                reasoning: 'Endpoints marked as private/protected should have authentication',
                examplePrompt: `Add authentication middleware to endpoints: ${endpointsWithoutAuth.map(e => e.name).join(', ')}`
            });
        }

        // Check for validation middleware
        const endpointsWithoutValidation = state.endpoints.filter(e =>
            !e.middlewareIds?.some(id => {
                const mw = state.middlewares.find(m => m.id === id);
                return mw?.middlewareType === 'validation';
            })
        );
        if (endpointsWithoutValidation.length > 0) {
            recommendations.push({
                priority: 'medium',
                category: 'security',
                suggestion: 'Add input validation middleware to endpoints',
                reasoning: 'Input validation prevents security vulnerabilities and data corruption',
                examplePrompt: 'Add validation middleware to all POST, PUT, and PATCH endpoints'
            });
        }

        return recommendations;
    }

    /**
     * Generate architecture recommendations
     */
    private generateArchitectureRecommendations(
        state: SystemState,
        userRequest: string
    ): Recommendation[] {
        const recommendations: Recommendation[] = [];

        // Check for service organization
        if (state.services.length > 5) {
            recommendations.push({
                priority: 'medium',
                category: 'architecture',
                suggestion: 'Consider organizing services into modules or domains',
                reasoning: 'Large number of services may benefit from better organization',
                examplePrompt: 'Group related services together and document service boundaries'
            });
        }

        // Check for reusable services
        const servicesWithCommonFunctions = this.findCommonPatterns(state.services);
        if (servicesWithCommonFunctions.length > 0) {
            recommendations.push({
                priority: 'low',
                category: 'architecture',
                suggestion: 'Extract common functionality into shared services or utilities',
                reasoning: 'Reducing duplication improves maintainability',
                examplePrompt: 'Create a shared utility service for common operations'
            });
        }

        // Check for proper separation of concerns
        const servicesWithTooManyFunctions = state.services.filter(s => {
            const funcCount = s.serviceFunctions?.length || s.functionIds?.length || 0;
            return funcCount > 10;
        });
        if (servicesWithTooManyFunctions.length > 0) {
            recommendations.push({
                priority: 'medium',
                category: 'architecture',
                suggestion: 'Consider splitting large services into smaller, focused services',
                reasoning: 'Services with too many functions violate single responsibility principle',
                examplePrompt: `Split service "${servicesWithTooManyFunctions[0].serviceName}" into smaller services`
            });
        }

        return recommendations;
    }

    /**
     * Generate testing recommendations
     */
    private generateTestingRecommendations(state: SystemState): Recommendation[] {
        const recommendations: Recommendation[] = [];

        if (state.endpoints.length > 0) {
            recommendations.push({
                priority: 'medium',
                category: 'testing',
                suggestion: 'Add unit tests for your services and integration tests for endpoints',
                reasoning: 'Testing ensures reliability and prevents regressions',
                examplePrompt: 'Create test cases for the newly created endpoints and services'
            });
        }

        return recommendations;
    }

    /**
     * Generate documentation recommendations
     */
    private generateDocumentationRecommendations(state: SystemState): Recommendation[] {
        const recommendations: Recommendation[] = [];

        // Check for services without descriptions
        const servicesWithoutDesc = state.services.filter(s => !s.description || s.description.trim() === '');
        if (servicesWithoutDesc.length > 0) {
            recommendations.push({
                priority: 'low',
                category: 'documentation',
                suggestion: 'Add descriptions to services that are missing them',
                reasoning: 'Good documentation helps other developers understand the codebase',
                examplePrompt: `Add descriptions to services: ${servicesWithoutDesc.map(s => s.serviceName).join(', ')}`
            });
        }

        // Check for endpoints without descriptions
        const endpointsWithoutDesc = state.endpoints.filter(e => !e.description || e.description.trim() === '');
        if (endpointsWithoutDesc.length > 0) {
            recommendations.push({
                priority: 'low',
                category: 'documentation',
                suggestion: 'Add descriptions and API documentation to endpoints',
                reasoning: 'API documentation is essential for frontend developers and API consumers',
                examplePrompt: 'Add Swagger/OpenAPI documentation to all endpoints'
            });
        }

        return recommendations;
    }

    /**
     * Suggest best practices
     */
    private suggestBestPractices(
        state: SystemState,
        commands: StateCommand[]
    ): string[] {
        const practices: string[] = [];

        // Check for proper error handling
        practices.push('Ensure all async operations have proper error handling');

        // Check for input validation
        practices.push('Validate all user inputs before processing');

        // Check for logging
        practices.push('Add logging for important operations and errors');

        // Check for environment configuration
        practices.push('Use environment variables for configuration (API keys, database URLs, etc.)');

        return practices;
    }

    /**
     * Suggest architecture improvements
     */
    private suggestArchitectureImprovements(state: SystemState): string[] {
        const suggestions: string[] = [];

        // Check for dependency injection
        if (state.services.length > 0) {
            suggestions.push('Consider using dependency injection for better testability');
        }

        // Check for proper layering
        suggestions.push('Ensure proper separation between business logic (services) and API layer (endpoints)');

        // Check for data access layer
        if (state.services.some(s => s.serviceFunctions?.some(f =>
            f.implementationSteps?.some(step => step.toLowerCase().includes('database'))
        ))) {
            suggestions.push('Consider creating a dedicated data access layer (repositories)');
        }

        return suggestions;
    }

    /**
     * Generate overall assessment
     */
    private generateAssessment(
        accomplishments: string[],
        concerns: string[],
        isComplete: boolean
    ): string {
        if (isComplete && concerns.length === 0) {
            return 'Task completed successfully with no immediate concerns. The implementation looks solid.';
        }

        if (isComplete && concerns.length > 0) {
            return `Task completed successfully, but there are ${concerns.length} concern(s) to address for production readiness.`;
        }

        if (!isComplete) {
            return `Task is partially complete. ${accomplishments.length} accomplishment(s) made, but additional work is needed.`;
        }

        return 'Task execution completed. Review the results and recommendations.';
    }

    /**
     * Check for circular dependencies
     */
    private checkCircularDependencies(state: SystemState): boolean {
        // Simple check: if service A depends on service B, and service B depends on service A
        for (const service of state.services) {
            if (service.servicesRequired) {
                for (const requiredId of service.servicesRequired) {
                    const requiredService = state.services.find(s => s.id === requiredId);
                    if (requiredService?.servicesRequired?.includes(service.id)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    /**
     * Find common patterns across services
     */
    private findCommonPatterns(services: ServiceInterface[]): string[] {
        // This is a simplified version - in a real implementation, you'd analyze
        // function names, patterns, etc. to find common functionality
        const patterns: string[] = [];

        // Check for common function names
        const functionNames = new Map<string, number>();
        services.forEach(s => {
            s.serviceFunctions?.forEach(f => {
                const name = f.functionName.toLowerCase();
                functionNames.set(name, (functionNames.get(name) || 0) + 1);
            });
        });

        functionNames.forEach((count, name) => {
            if (count >= 2) {
                patterns.push(name);
            }
        });

        return patterns;
    }
}

