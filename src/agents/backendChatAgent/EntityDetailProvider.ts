/**
 * Entity Detail Provider
 * Provides full entity details on demand
 * Handles entity retrieval requests from the AI
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { EntityRequest, EntityResponse, DependencyInfo } from './types';

export class EntityDetailProvider {
    /**
     * Get detailed entity information by request
     */
    getEntityDetails(
        state: SystemState,
        request: EntityRequest
    ): EntityResponse {
        const { type, id } = request;

        let entity: any = null;
        let found = false;
        let relatedEntities: EntityResponse['relatedEntities'] = [];

        switch (type) {
            case 'service':
                entity = state.services?.find(s => s.id === id);
                if (entity) {
                    found = true;
                    relatedEntities = this.getServiceRelations(state, entity);
                }
                break;

            case 'middleware':
                entity = state.middlewares?.find(m => m.id === id);
                if (entity) {
                    found = true;
                    relatedEntities = this.getMiddlewareRelations(state, entity);
                }
                break;

            case 'endpoint':
                entity = state.endpoints?.find(e => e.id === id);
                if (entity) {
                    found = true;
                    relatedEntities = this.getEndpointRelations(state, entity);
                }
                break;

            case 'function':
                entity = state.functions?.find(f => f.id === id);
                if (entity) {
                    found = true;
                    relatedEntities = this.getFunctionRelations(state, entity);
                }
                break;

            case 'model':
                entity = state.models?.find(m => m.id === id);
                if (entity) {
                    found = true;
                    relatedEntities = this.getModelRelations(state, entity);
                }
                break;
        }

        return {
            type,
            id,
            found,
            data: entity,
            relatedEntities
        };
    }

    /**
     * Get multiple entity details at once
     */
    getMultipleEntityDetails(
        state: SystemState,
        requests: EntityRequest[]
    ): EntityResponse[] {
        return requests.map(request => this.getEntityDetails(state, request));
    }

    /**
     * Get service relations
     */
    private getServiceRelations(state: SystemState, service: any): EntityResponse['relatedEntities'] {
        const relations: EntityResponse['relatedEntities'] = [];

        // Functions attached to this service
        for (const funcId of service.functionIds || []) {
            const func = state.functions?.find(f => f.id === funcId);
            if (func) {
                relations.push({
                    type: 'function',
                    id: funcId,
                    name: func.functionName,
                    relationship: 'contains'
                });
            }
        }

        // Services this service depends on
        for (const svcId of service.servicesRequired || []) {
            const svc = state.services?.find(s => s.id === svcId);
            if (svc) {
                relations.push({
                    type: 'service',
                    id: svcId,
                    name: svc.serviceName,
                    relationship: 'depends_on'
                });
            }
        }

        // Endpoints that use this service
        for (const endpoint of state.endpoints || []) {
            if (endpoint.servicesRequired?.includes(service.id)) {
                relations.push({
                    type: 'endpoint',
                    id: endpoint.id,
                    name: endpoint.name,
                    relationship: 'used_by'
                });
            }
        }

        // Middlewares that use this service
        for (const middleware of state.middlewares || []) {
            if (middleware.servicesRequired?.includes(service.id)) {
                relations.push({
                    type: 'middleware',
                    id: middleware.id,
                    name: middleware.middlewareName,
                    relationship: 'used_by'
                });
            }
        }

        return relations;
    }

    /**
     * Get middleware relations
     */
    private getMiddlewareRelations(state: SystemState, middleware: any): EntityResponse['relatedEntities'] {
        const relations: EntityResponse['relatedEntities'] = [];

        // Handler function
        if (middleware.functionId) {
            const func = state.functions?.find(f => f.id === middleware.functionId);
            if (func) {
                relations.push({
                    type: 'function',
                    id: middleware.functionId,
                    name: func.functionName,
                    relationship: 'handler'
                });
            }
        }

        // Services this middleware depends on
        for (const svcId of middleware.servicesRequired || []) {
            const svc = state.services?.find(s => s.id === svcId);
            if (svc) {
                relations.push({
                    type: 'service',
                    id: svcId,
                    name: svc.serviceName,
                    relationship: 'depends_on'
                });
            }
        }

        // Endpoints that use this middleware
        for (const endpoint of state.endpoints || []) {
            if (endpoint.middlewareIds?.includes(middleware.id)) {
                relations.push({
                    type: 'endpoint',
                    id: endpoint.id,
                    name: endpoint.name,
                    relationship: 'used_by'
                });
            }
        }

        return relations;
    }

    /**
     * Get endpoint relations
     */
    private getEndpointRelations(state: SystemState, endpoint: any): EntityResponse['relatedEntities'] {
        const relations: EntityResponse['relatedEntities'] = [];

        // Handler function
        if (endpoint.functionId) {
            const func = state.functions?.find(f => f.id === endpoint.functionId);
            if (func) {
                relations.push({
                    type: 'function',
                    id: endpoint.functionId,
                    name: func.functionName,
                    relationship: 'handler'
                });
            }
        }

        // Middlewares
        for (const mwId of endpoint.middlewareIds || []) {
            const mw = state.middlewares?.find(m => m.id === mwId);
            if (mw) {
                relations.push({
                    type: 'middleware',
                    id: mwId,
                    name: mw.middlewareName,
                    relationship: 'uses'
                });
            }
        }

        // Services
        for (const svcId of endpoint.servicesRequired || []) {
            const svc = state.services?.find(s => s.id === svcId);
            if (svc) {
                relations.push({
                    type: 'service',
                    id: svcId,
                    name: svc.serviceName,
                    relationship: 'uses'
                });
            }
        }

        // Models
        for (const modelId of endpoint.modelsRequired || []) {
            const model = state.models?.find(m => m.id === modelId);
            if (model) {
                relations.push({
                    type: 'model',
                    id: modelId,
                    name: model.name,
                    relationship: 'uses'
                });
            }
        }

        return relations;
    }

    /**
     * Get function relations
     */
    private getFunctionRelations(state: SystemState, func: any): EntityResponse['relatedEntities'] {
        const relations: EntityResponse['relatedEntities'] = [];

        // Services that contain this function
        for (const service of state.services || []) {
            if (service.functionIds?.includes(func.id)) {
                relations.push({
                    type: 'service',
                    id: service.id,
                    name: service.serviceName,
                    relationship: 'attached_to'
                });
            }
        }

        // Middlewares that use this function
        for (const middleware of state.middlewares || []) {
            if (middleware.functionId === func.id) {
                relations.push({
                    type: 'middleware',
                    id: middleware.id,
                    name: middleware.middlewareName,
                    relationship: 'attached_to'
                });
            }
        }

        // Endpoints that use this function
        for (const endpoint of state.endpoints || []) {
            if (endpoint.functionId === func.id) {
                relations.push({
                    type: 'endpoint',
                    id: endpoint.id,
                    name: endpoint.name,
                    relationship: 'attached_to'
                });
            }
        }

        // Services this function needs
        for (const svcId of func.servicesNeeded || []) {
            const svc = state.services?.find(s => s.id === svcId);
            if (svc) {
                relations.push({
                    type: 'service',
                    id: svcId,
                    name: svc.serviceName,
                    relationship: 'depends_on'
                });
            }
        }

        // External functions this function needs
        for (const extFuncId of func.externalFunctionsNeeded || []) {
            const extFunc = state.functions?.find(f => f.id === extFuncId);
            if (extFunc) {
                relations.push({
                    type: 'function',
                    id: extFuncId,
                    name: extFunc.functionName,
                    relationship: 'depends_on'
                });
            }
        }

        return relations;
    }

    /**
     * Get model relations
     */
    private getModelRelations(state: SystemState, model: any): EntityResponse['relatedEntities'] {
        const relations: EntityResponse['relatedEntities'] = [];

        // Endpoints that use this model
        for (const endpoint of state.endpoints || []) {
            if (endpoint.modelsRequired?.includes(model.id)) {
                relations.push({
                    type: 'endpoint',
                    id: endpoint.id,
                    name: endpoint.name,
                    relationship: 'used_by'
                });
            }
        }

        // Check for references to other models in schema
        const schema = model.schema || {};
        for (const [fieldName, fieldType] of Object.entries(schema)) {
            if (typeof fieldType === 'string' && fieldType.includes('Reference')) {
                // Extract referenced model name
                const match = fieldType.match(/Reference\s*\((\w+)\)/);
                if (match) {
                    const refModelName = match[1];
                    const refModel = state.models?.find(m => m.name === refModelName);
                    if (refModel) {
                        relations.push({
                            type: 'model',
                            id: refModel.id,
                            name: refModel.name,
                            relationship: `references (${fieldName})`
                        });
                    }
                }
            }
        }

        return relations;
    }

    /**
     * Format entity details for AI consumption
     */
    formatEntityDetailsForAI(responses: EntityResponse[]): string {
        const lines: string[] = [];
        lines.push('## REQUESTED ENTITY DETAILS');
        lines.push('');

        for (const response of responses) {
            if (!response.found) {
                lines.push(`### ${response.type.toUpperCase()}: ${response.id}`);
                lines.push('**NOT FOUND** - This entity does not exist');
                lines.push('');
                continue;
            }

            lines.push(`### ${response.type.toUpperCase()}: ${response.id}`);
            lines.push('```json');
            lines.push(JSON.stringify(response.data, null, 2));
            lines.push('```');

            if (response.relatedEntities && response.relatedEntities.length > 0) {
                lines.push('');
                lines.push('**Related Entities:**');
                for (const rel of response.relatedEntities) {
                    lines.push(`- ${rel.type}: ${rel.name} (${rel.id}) [${rel.relationship}]`);
                }
            }

            lines.push('');
        }

        return lines.join('\n');
    }
}

