/**
 * Dependency Analyzer
 * Analyzes relationships and dependencies between entities
 * Helps AI understand what needs to be created before other entities
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { DependencyAnalysis, DependencyInfo, EntitySummary } from './types';

export class DependencyAnalyzer {
    /**
     * Get full dependency analysis for an entity
     */
    analyzeEntity(state: SystemState, entityId: string, entityType: string): DependencyAnalysis | null {
        let entity: any = null;
        let name: string = '';

        switch (entityType) {
            case 'service':
                entity = state.services?.find(s => s.id === entityId);
                name = entity?.serviceName || '';
                break;
            case 'middleware':
                entity = state.middlewares?.find(m => m.id === entityId);
                name = entity?.middlewareName || '';
                break;
            case 'endpoint':
                entity = state.endpoints?.find(e => e.id === entityId);
                name = entity?.name || '';
                break;
            case 'function':
                entity = state.functions?.find(f => f.id === entityId);
                name = entity?.functionName || '';
                break;
            case 'model':
                entity = state.models?.find(m => m.id === entityId);
                name = entity?.name || '';
                break;
        }

        if (!entity) return null;

        const dependencies = this.getDependencies(state, entityId, entityType);
        const dependents = this.getDependents(state, entityId, entityType);
        const blockingReasons = dependents.length > 0
            ? [`Cannot delete: ${dependents.length} entities depend on this`]
            : undefined;

        return {
            entity: { id: entityId, name, type: entityType as any },
            dependencies,
            dependents,
            canDelete: dependents.length === 0,
            blockingReasons
        };
    }

    /**
     * Get what an entity depends on
     */
    getDependencies(state: SystemState, entityId: string, entityType: string): DependencyInfo[] {
        const deps: DependencyInfo[] = [];

        switch (entityType) {
            case 'service':
                const service = state.services?.find(s => s.id === entityId);
                if (service) {
                    // Services it depends on
                    for (const svcId of service.servicesRequired || []) {
                        const svc = state.services?.find(s => s.id === svcId);
                        if (svc) {
                            deps.push({
                                entityId: svcId,
                                entityType: 'service',
                                entityName: svc.serviceName,
                                relationship: 'uses'
                            });
                        }
                    }
                    // Functions it contains
                    for (const funcId of service.functionIds || []) {
                        const func = state.functions?.find(f => f.id === funcId);
                        if (func) {
                            deps.push({
                                entityId: funcId,
                                entityType: 'function',
                                entityName: func.functionName,
                                relationship: 'contains'
                            });
                        }
                    }
                }
                break;

            case 'middleware':
                const middleware = state.middlewares?.find(m => m.id === entityId);
                if (middleware) {
                    // Handler function
                    if (middleware.functionId) {
                        const func = state.functions?.find(f => f.id === middleware.functionId);
                        if (func) {
                            deps.push({
                                entityId: middleware.functionId,
                                entityType: 'function',
                                entityName: func.functionName,
                                relationship: 'uses'
                            });
                        }
                    }
                    // Services it depends on
                    for (const svcId of middleware.servicesRequired || []) {
                        const svc = state.services?.find(s => s.id === svcId);
                        if (svc) {
                            deps.push({
                                entityId: svcId,
                                entityType: 'service',
                                entityName: svc.serviceName,
                                relationship: 'uses'
                            });
                        }
                    }
                }
                break;

            case 'endpoint':
                const endpoint = state.endpoints?.find(e => e.id === entityId);
                if (endpoint) {
                    // Handler function
                    if (endpoint.functionId) {
                        const func = state.functions?.find(f => f.id === endpoint.functionId);
                        if (func) {
                            deps.push({
                                entityId: endpoint.functionId,
                                entityType: 'function',
                                entityName: func.functionName,
                                relationship: 'uses'
                            });
                        }
                    }
                    // Middlewares
                    for (const mwId of endpoint.middlewareIds || []) {
                        const mw = state.middlewares?.find(m => m.id === mwId);
                        if (mw) {
                            deps.push({
                                entityId: mwId,
                                entityType: 'middleware',
                                entityName: mw.middlewareName,
                                relationship: 'uses'
                            });
                        }
                    }
                    // Services
                    for (const svcId of endpoint.servicesRequired || []) {
                        const svc = state.services?.find(s => s.id === svcId);
                        if (svc) {
                            deps.push({
                                entityId: svcId,
                                entityType: 'service',
                                entityName: svc.serviceName,
                                relationship: 'uses'
                            });
                        }
                    }
                    // Models
                    for (const modelId of endpoint.modelsRequired || []) {
                        const model = state.models?.find(m => m.id === modelId);
                        if (model) {
                            deps.push({
                                entityId: modelId,
                                entityType: 'model',
                                entityName: model.name,
                                relationship: 'uses'
                            });
                        }
                    }
                }
                break;

            case 'function':
                const func = state.functions?.find(f => f.id === entityId);
                if (func) {
                    // Services it needs
                    for (const svcId of func.servicesNeeded || []) {
                        const svc = state.services?.find(s => s.id === svcId);
                        if (svc) {
                            deps.push({
                                entityId: svcId,
                                entityType: 'service',
                                entityName: svc.serviceName,
                                relationship: 'uses'
                            });
                        }
                    }
                    // External functions it needs
                    for (const extFuncId of func.externalFunctionsNeeded || []) {
                        const extFunc = state.functions?.find(f => f.id === extFuncId);
                        if (extFunc) {
                            deps.push({
                                entityId: extFuncId,
                                entityType: 'function',
                                entityName: extFunc.functionName,
                                relationship: 'uses'
                            });
                        }
                    }
                }
                break;
        }

        return deps;
    }

    /**
     * Get what depends on an entity
     */
    getDependents(state: SystemState, entityId: string, entityType: string): DependencyInfo[] {
        const deps: DependencyInfo[] = [];

        switch (entityType) {
            case 'service':
                // Other services that depend on this
                for (const service of state.services || []) {
                    if (service.servicesRequired?.includes(entityId)) {
                        deps.push({
                            entityId: service.id,
                            entityType: 'service',
                            entityName: service.serviceName,
                            relationship: 'used_by'
                        });
                    }
                }
                // Middlewares that use this service
                for (const mw of state.middlewares || []) {
                    if (mw.servicesRequired?.includes(entityId)) {
                        deps.push({
                            entityId: mw.id,
                            entityType: 'middleware',
                            entityName: mw.middlewareName,
                            relationship: 'used_by'
                        });
                    }
                }
                // Endpoints that use this service
                for (const ep of state.endpoints || []) {
                    if (ep.servicesRequired?.includes(entityId)) {
                        deps.push({
                            entityId: ep.id,
                            entityType: 'endpoint',
                            entityName: ep.name,
                            relationship: 'used_by'
                        });
                    }
                }
                // Functions that need this service
                for (const func of state.functions || []) {
                    if (func.servicesNeeded?.includes(entityId)) {
                        deps.push({
                            entityId: func.id,
                            entityType: 'function',
                            entityName: func.functionName,
                            relationship: 'used_by'
                        });
                    }
                }
                break;

            case 'middleware':
                // Endpoints that use this middleware
                for (const ep of state.endpoints || []) {
                    if (ep.middlewareIds?.includes(entityId)) {
                        deps.push({
                            entityId: ep.id,
                            entityType: 'endpoint',
                            entityName: ep.name,
                            relationship: 'used_by'
                        });
                    }
                }
                break;

            case 'function':
                // Services that contain this function
                for (const service of state.services || []) {
                    if (service.functionIds?.includes(entityId)) {
                        deps.push({
                            entityId: service.id,
                            entityType: 'service',
                            entityName: service.serviceName,
                            relationship: 'attached_to'
                        });
                    }
                }
                // Middlewares that use this function
                for (const mw of state.middlewares || []) {
                    if (mw.functionId === entityId) {
                        deps.push({
                            entityId: mw.id,
                            entityType: 'middleware',
                            entityName: mw.middlewareName,
                            relationship: 'used_by'
                        });
                    }
                }
                // Endpoints that use this function
                for (const ep of state.endpoints || []) {
                    if (ep.functionId === entityId) {
                        deps.push({
                            entityId: ep.id,
                            entityType: 'endpoint',
                            entityName: ep.name,
                            relationship: 'used_by'
                        });
                    }
                }
                // Other functions that depend on this
                for (const func of state.functions || []) {
                    if (func.externalFunctionsNeeded?.includes(entityId)) {
                        deps.push({
                            entityId: func.id,
                            entityType: 'function',
                            entityName: func.functionName,
                            relationship: 'used_by'
                        });
                    }
                }
                break;

            case 'model':
                // Endpoints that use this model
                for (const ep of state.endpoints || []) {
                    if (ep.modelsRequired?.includes(entityId)) {
                        deps.push({
                            entityId: ep.id,
                            entityType: 'endpoint',
                            entityName: ep.name,
                            relationship: 'used_by'
                        });
                    }
                }
                break;
        }

        return deps;
    }

    /**
     * Suggest dependencies for a new entity based on its type and purpose
     */
    suggestDependencies(
        state: SystemState,
        entityType: string,
        entityName: string,
        description: string
    ): { suggested: DependencyInfo[]; reasoning: string } {
        const suggested: DependencyInfo[] = [];
        const reasoning: string[] = [];

        const lowerName = entityName.toLowerCase();
        const lowerDesc = description.toLowerCase();

        // Auth-related suggestions
        if (lowerName.includes('auth') || lowerDesc.includes('auth') || 
            lowerDesc.includes('login') || lowerDesc.includes('token') ||
            lowerDesc.includes('protected')) {
            const authService = state.services?.find(s => 
                s.serviceName.toLowerCase().includes('auth') ||
                s.id.includes('auth')
            );
            if (authService) {
                suggested.push({
                    entityId: authService.id,
                    entityType: 'service',
                    entityName: authService.serviceName,
                    relationship: 'uses'
                });
                reasoning.push(`Suggested AuthService for auth-related functionality`);
            }

            const authMiddleware = state.middlewares?.find(m =>
                m.middlewareType === 'authentication' ||
                m.middlewareName.toLowerCase().includes('auth')
            );
            if (authMiddleware && entityType === 'endpoint') {
                suggested.push({
                    entityId: authMiddleware.id,
                    entityType: 'middleware',
                    entityName: authMiddleware.middlewareName,
                    relationship: 'uses'
                });
                reasoning.push(`Suggested AuthMiddleware for protected endpoint`);
            }
        }

        // File upload suggestions
        if (lowerName.includes('file') || lowerName.includes('upload') ||
            lowerName.includes('media') || lowerDesc.includes('upload')) {
            const fileService = state.services?.find(s =>
                s.serviceName.toLowerCase().includes('file')
            );
            if (fileService) {
                suggested.push({
                    entityId: fileService.id,
                    entityType: 'service',
                    entityName: fileService.serviceName,
                    relationship: 'uses'
                });
                reasoning.push(`Suggested FileService for file handling`);
            }

            const fileMiddleware = state.middlewares?.find(m =>
                m.middlewareName.toLowerCase().includes('file') ||
                m.middlewareName.toLowerCase().includes('upload')
            );
            if (fileMiddleware && entityType === 'endpoint') {
                suggested.push({
                    entityId: fileMiddleware.id,
                    entityType: 'middleware',
                    entityName: fileMiddleware.middlewareName,
                    relationship: 'uses'
                });
                reasoning.push(`Suggested FileUploadMiddleware for file endpoints`);
            }
        }

        // Validation suggestions for endpoints
        if (entityType === 'endpoint' && (lowerName.includes('create') || lowerName.includes('update'))) {
            const validationMiddleware = state.middlewares?.find(m =>
                m.middlewareType === 'validation' ||
                m.middlewareName.toLowerCase().includes('validation')
            );
            if (validationMiddleware) {
                suggested.push({
                    entityId: validationMiddleware.id,
                    entityType: 'middleware',
                    entityName: validationMiddleware.middlewareName,
                    relationship: 'uses'
                });
                reasoning.push(`Suggested ValidationMiddleware for create/update operations`);
            }
        }

        // Model suggestions based on name
        for (const model of state.models || []) {
            if (lowerName.includes(model.name.toLowerCase()) ||
                lowerDesc.includes(model.name.toLowerCase())) {
                if (entityType === 'endpoint') {
                    suggested.push({
                        entityId: model.id,
                        entityType: 'model',
                        entityName: model.name,
                        relationship: 'uses'
                    });
                    reasoning.push(`Suggested ${model.name} model based on name/description`);
                }
            }
        }

        return {
            suggested,
            reasoning: reasoning.join('. ')
        };
    }

    /**
     * Get creation order for a set of entities
     * Returns entities in order they should be created (dependencies first)
     */
    getCreationOrder(
        entitiesToCreate: Array<{ type: string; id: string; dependsOn: string[] }>
    ): Array<{ type: string; id: string; step: number }> {
        const order: Array<{ type: string; id: string; step: number }> = [];
        const created = new Set<string>();
        let step = 1;

        while (created.size < entitiesToCreate.length) {
            const batch: typeof entitiesToCreate = [];

            for (const entity of entitiesToCreate) {
                if (created.has(entity.id)) continue;

                const allDepsCreated = entity.dependsOn.every(depId =>
                    created.has(depId) || !entitiesToCreate.some(e => e.id === depId)
                );

                if (allDepsCreated) {
                    batch.push(entity);
                }
            }

            if (batch.length === 0 && created.size < entitiesToCreate.length) {
                // Circular dependency or missing dependency
                const remaining = entitiesToCreate.filter(e => !created.has(e.id));
                for (const entity of remaining) {
                    order.push({ type: entity.type, id: entity.id, step });
                    created.add(entity.id);
                }
                break;
            }

            for (const entity of batch) {
                order.push({ type: entity.type, id: entity.id, step });
                created.add(entity.id);
            }

            step++;
        }

        return order;
    }

    /**
     * Format dependency analysis for AI consumption
     */
    formatDependencyAnalysisForAI(analysis: DependencyAnalysis): string {
        const lines: string[] = [];

        lines.push(`## DEPENDENCY ANALYSIS: ${analysis.entity.name} (${analysis.entity.id})`);
        lines.push('');

        if (analysis.dependencies.length > 0) {
            lines.push('**This entity uses:**');
            for (const dep of analysis.dependencies) {
                lines.push(`- ${dep.entityType}: ${dep.entityName} (${dep.entityId}) [${dep.relationship}]`);
            }
            lines.push('');
        }

        if (analysis.dependents.length > 0) {
            lines.push('**Used by:**');
            for (const dep of analysis.dependents) {
                lines.push(`- ${dep.entityType}: ${dep.entityName} (${dep.entityId}) [${dep.relationship}]`);
            }
            lines.push('');
        }

        lines.push(`**Can Delete:** ${analysis.canDelete ? 'Yes' : 'No'}`);
        if (analysis.blockingReasons) {
            lines.push(`**Blocking Reasons:** ${analysis.blockingReasons.join(', ')}`);
        }

        return lines.join('\n');
    }
}

