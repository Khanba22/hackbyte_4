/**
 * Entity Listing Builder
 * Builds structured entity listings (id, name) for AI context
 * Encourages AI to retrieve entities for context enhancement
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';

export interface EntityListing {
    endpoints: Array<{ id: string; name: string }>;
    services: Array<{ id: string; name: string }>;
    middlewares: Array<{ id: string; name: string }>;
    functions: Array<{ id: string; name: string }>;
    models: Array<{ id: string; name: string }>;
}

/**
 * Build entity listings in JSON format for AI
 */
export function buildEntityListings(systemState: SystemState): EntityListing {
    return {
        endpoints: (systemState.endpoints || []).map(e => ({
            id: e.id,
            name: e.name || `${e.method} ${e.path}`
        })),
        services: (systemState.services || []).map(s => ({
            id: s.id,
            name: s.serviceName
        })),
        middlewares: (systemState.middlewares || []).map(m => ({
            id: m.id,
            name: m.middlewareName
        })),
        functions: (systemState.functions || []).map(f => ({
            id: f.id,
            name: f.functionName
        })),
        models: (systemState.models || []).map(m => ({
            id: m.id,
            name: m.name
        }))
    };
}

/**
 * Build entity listing context string for AI prompt
 */
export function buildEntityListingContext(systemState: SystemState): string {
    const listings = buildEntityListings(systemState);
    
    const sections: string[] = [];
    sections.push('## AVAILABLE ENTITIES (ID and Name)');
    sections.push('You have access to all entities in the system. Use these for context and dependencies.');
    sections.push('');
    
    if (listings.endpoints.length > 0) {
        sections.push(`endpoints: ${JSON.stringify(listings.endpoints, null, 2)}`);
    } else {
        sections.push('endpoints: []');
    }
    
    if (listings.services.length > 0) {
        sections.push(`services: ${JSON.stringify(listings.services, null, 2)}`);
    } else {
        sections.push('services: []');
    }
    
    if (listings.middlewares.length > 0) {
        sections.push(`middlewares: ${JSON.stringify(listings.middlewares, null, 2)}`);
    } else {
        sections.push('middlewares: []');
    }
    
    if (listings.functions.length > 0) {
        sections.push(`functions: ${JSON.stringify(listings.functions, null, 2)}`);
    } else {
        sections.push('functions: []');
    }
    
    if (listings.models.length > 0) {
        sections.push(`models: ${JSON.stringify(listings.models, null, 2)}`);
    } else {
        sections.push('models: []');
    }
    
    sections.push('');
    sections.push('## ENTITY RETRIEVAL INSTRUCTIONS');
    sections.push('If you need more context about any entity, you can request it by including a "entityRequests" array in your response:');
    sections.push('Example: "entityRequests": [{"type": "service", "id": "svc_123"}, {"type": "endpoint", "id": "ep_456"}]');
    sections.push('The system will provide full entity details in the next iteration.');
    sections.push('Available types: "service", "middleware", "endpoint", "function", "model"');
    
    return sections.join('\n');
}

/**
 * Get full entity details by type and id
 */
export function getEntityDetails(
    systemState: SystemState,
    type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model',
    id: string
): any | null {
    switch (type) {
        case 'service':
            return (systemState.services || []).find(s => s.id === id) || null;
        case 'middleware':
            return (systemState.middlewares || []).find(m => m.id === id) || null;
        case 'endpoint':
            return (systemState.endpoints || []).find(e => e.id === id) || null;
        case 'function':
            return (systemState.functions || []).find(f => f.id === id) || null;
        case 'model':
            return (systemState.models || []).find(m => m.id === id) || null;
        default:
            return null;
    }
}

/**
 * Get multiple entity details
 */
export function getMultipleEntityDetails(
    systemState: SystemState,
    requests: Array<{ type: 'service' | 'middleware' | 'endpoint' | 'function' | 'model'; id: string }>
): Record<string, any> {
    const results: Record<string, any> = {};
    
    for (const request of requests) {
        const entity = getEntityDetails(systemState, request.type, request.id);
        if (entity) {
            const key = `${request.type}_${request.id}`;
            results[key] = entity;
        }
    }
    
    return results;
}

