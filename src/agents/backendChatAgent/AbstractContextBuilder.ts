/**
 * Abstract Context Builder
 * Creates compact, abstract summaries of the system state
 * Provides high-level overview without full entity details
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import {
    AbstractSystemContext,
    ServiceSummary,
    MiddlewareSummary,
    EndpointSummary,
    FunctionSummary,
    ModelSummary
} from './types';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';

export class AbstractContextBuilder {
    /**
     * Build abstract context from full system state
     * This provides a compact summary with IDs and names only
     */
    buildAbstractContext(state: SystemState): AbstractSystemContext {
        return {
            summary: this.buildSummary(state),
            services: this.buildServiceSummaries(state),
            middlewares: this.buildMiddlewareSummaries(state),
            endpoints: this.buildEndpointSummaries(state),
            functions: this.buildFunctionSummaries(state),
            models: this.buildModelSummaries(state),
            metadata: this.buildMetadataSummary(state)
        };
    }

    /**
     * Build overall summary counts
     */
    private buildSummary(state: SystemState) {
        return {
            totalServices: state.services?.length || 0,
            totalMiddlewares: state.middlewares?.length || 0,
            totalEndpoints: state.endpoints?.length || 0,
            totalFunctions: state.functions?.length || 0,
            totalModels: state.models?.length || 0
        };
    }

    /**
     * Build service summaries (id, name, dependencies)
     */
    private buildServiceSummaries(state: SystemState): ServiceSummary[] {
        return (state.services || []).map(service => ({
            id: service.id,
            name: service.serviceName,
            type: 'service' as const,
            functionCount: service.functionIds?.length || service.serviceFunctions?.length || 0,
            dependsOn: service.servicesRequired || []
        }));
    }

    /**
     * Build middleware summaries
     */
    private buildMiddlewareSummaries(state: SystemState): MiddlewareSummary[] {
        return (state.middlewares || []).map(middleware => ({
            id: middleware.id,
            name: middleware.middlewareName,
            type: 'middleware' as const,
            middlewareType: middleware.middlewareType,
            dependsOn: middleware.servicesRequired || []
        }));
    }

    /**
     * Build endpoint summaries
     */
    private buildEndpointSummaries(state: SystemState): EndpointSummary[] {
        return (state.endpoints || []).map(endpoint => ({
            id: endpoint.id,
            name: endpoint.name,
            type: 'endpoint' as const,
            method: endpoint.method,
            path: endpoint.path,
            hasAuth: endpoint.requiresAuth || false,
            middlewareCount: endpoint.middlewareIds?.length || 0,
            // Include attached entity IDs for better context
            middlewareIds: endpoint.middlewareIds || [],
            servicesRequired: endpoint.servicesRequired || [],
            modelsRequired: endpoint.modelsRequired || [],
            functionId: endpoint.functionId
        }));
    }

    /**
     * Build function summaries
     */
    private buildFunctionSummaries(state: SystemState): FunctionSummary[] {
        // Build a map of function ID -> entities it's attached to
        const attachmentMap = new Map<string, string[]>();

        // Check services for attached functions
        for (const service of state.services || []) {
            for (const funcId of service.functionIds || []) {
                const current = attachmentMap.get(funcId) || [];
                current.push(service.id);
                attachmentMap.set(funcId, current);
            }
        }

        // Check middlewares for attached functions
        for (const middleware of state.middlewares || []) {
            if (middleware.functionId) {
                const current = attachmentMap.get(middleware.functionId) || [];
                current.push(middleware.id);
                attachmentMap.set(middleware.functionId, current);
            }
        }

        // Check endpoints for attached functions
        for (const endpoint of state.endpoints || []) {
            if (endpoint.functionId) {
                const current = attachmentMap.get(endpoint.functionId) || [];
                current.push(endpoint.id);
                attachmentMap.set(endpoint.functionId, current);
            }
        }

        return (state.functions || []).map(func => ({
            id: func.id,
            name: func.functionName,
            type: 'function' as const,
            isAsync: func.isAsync || false,
            parameterCount: func.inputParameters?.length || 0,
            attachedTo: attachmentMap.get(func.id) || []
        }));
    }

    /**
     * Build model summaries
     */
    private buildModelSummaries(state: SystemState): ModelSummary[] {
        return (state.models || []).map(model => {
            const schema = model.schema || {};
            const fieldCount = Object.keys(schema).length;
            const hasReferences = Object.values(schema).some(
                (value: any) => typeof value === 'string' && value.includes('Reference')
            );

            return {
                id: model.id,
                name: model.name,
                type: 'model' as const,
                fieldCount,
                hasReferences
            };
        });
    }

    /**
     * Build metadata summary
     */
    private buildMetadataSummary(state: SystemState) {
        const meta = state.metadata as MetaDataInterface;
        return {
            runtime: meta.runtime || 'unknown',
            databaseType: meta.databaseType || 'unknown',
            hasAuth: meta.authentication || false,
            hasFileStorage: meta.fileStorage || false,
            hasWebsocket: meta.websocketEnabled || false
        };
    }

    /**
     * Convert abstract context to compact text format for AI
     */
    toCompactText(context: AbstractSystemContext): string {
        const lines: string[] = [];

        // Summary line
        lines.push(`## SYSTEM OVERVIEW`);
        lines.push(`Runtime: ${context.metadata.runtime} | DB: ${context.metadata.databaseType}`);
        lines.push(`Auth: ${context.metadata.hasAuth ? 'Yes' : 'No'} | Files: ${context.metadata.hasFileStorage ? 'Yes' : 'No'} | WebSocket: ${context.metadata.hasWebsocket ? 'Yes' : 'No'}`);
        lines.push(`Entities: ${context.summary.totalServices}S ${context.summary.totalMiddlewares}MW ${context.summary.totalEndpoints}EP ${context.summary.totalFunctions}FN ${context.summary.totalModels}MD`);
        lines.push('');

        // Models (most important for understanding data structure)
        if (context.models.length > 0) {
            lines.push(`## MODELS (${context.models.length})`);
            for (const model of context.models) {
                const refs = model.hasReferences ? ' [has refs]' : '';
                lines.push(`- ${model.name} (${model.id}): ${model.fieldCount} fields${refs}`);
            }
            lines.push('');
        }

        // Services
        if (context.services.length > 0) {
            lines.push(`## SERVICES (${context.services.length})`);
            for (const service of context.services) {
                const deps = service.dependsOn.length > 0 ? ` → depends: [${service.dependsOn.join(', ')}]` : '';
                lines.push(`- ${service.name} (${service.id}): ${service.functionCount} functions${deps}`);
            }
            lines.push('');
        }

        // Middlewares
        if (context.middlewares.length > 0) {
            lines.push(`## MIDDLEWARES (${context.middlewares.length})`);
            for (const mw of context.middlewares) {
                const deps = mw.dependsOn.length > 0 ? ` → uses: [${mw.dependsOn.join(', ')}]` : '';
                lines.push(`- ${mw.name} (${mw.id}) [${mw.middlewareType}]${deps}`);
            }
            lines.push('');
        }

        // Endpoints (grouped by path prefix)
        if (context.endpoints.length > 0) {
            lines.push(`## ENDPOINTS (${context.endpoints.length})`);
            const grouped = this.groupEndpointsByPath(context.endpoints);
            for (const [prefix, endpoints] of Object.entries(grouped)) {
                lines.push(`  ${prefix}:`);
                for (const ep of endpoints) {
                    const auth = ep.hasAuth ? ' 🔒' : '';
                    const mw = ep.middlewareCount > 0 ? ` [${ep.middlewareCount}mw]` : '';
                    lines.push(`    - ${ep.method} ${ep.path} (${ep.id}) "${ep.name}"${auth}${mw}`);
                }
            }
            lines.push('');
        }

        // Standalone Functions
        const standaloneFunctions = context.functions.filter(f => f.attachedTo.length === 0);
        if (standaloneFunctions.length > 0) {
            lines.push(`## STANDALONE FUNCTIONS (${standaloneFunctions.length})`);
            for (const func of standaloneFunctions) {
                const async = func.isAsync ? 'async ' : '';
                lines.push(`- ${async}${func.name} (${func.id}): ${func.parameterCount} params`);
            }
            lines.push('');
        }

        return lines.join('\n');
    }

    /**
     * Group endpoints by path prefix
     */
    private groupEndpointsByPath(endpoints: EndpointSummary[]): Record<string, EndpointSummary[]> {
        const grouped: Record<string, EndpointSummary[]> = {};

        for (const ep of endpoints) {
            // Extract first two path segments as prefix
            const parts = ep.path.split('/').filter(Boolean);
            const prefix = '/' + parts.slice(0, 2).join('/');

            if (!grouped[prefix]) {
                grouped[prefix] = [];
            }
            grouped[prefix].push(ep);
        }

        return grouped;
    }

    /**
     * Build entity listing JSON (for AI to request specific entities)
     */
    toEntityListingJson(context: AbstractSystemContext): string {
        const listing = {
            models: context.models.map(m => ({ id: m.id, name: m.name })),
            services: context.services.map(s => ({ id: s.id, name: s.name })),
            middlewares: context.middlewares.map(mw => ({ id: mw.id, name: mw.name })),
            endpoints: context.endpoints.map(ep => ({ id: ep.id, name: ep.name, method: ep.method, path: ep.path })),
            functions: context.functions.map(f => ({ id: f.id, name: f.name }))
        };

        return JSON.stringify(listing, null, 2);
    }
}

