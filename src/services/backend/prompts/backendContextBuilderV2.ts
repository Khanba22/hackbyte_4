/**
 * Backend Context Builder V2
 * Generates a compact, pruned textual context for the AI
 */

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';
import { BackendStateContext } from '@/interfaces/backend/BackendChatInterfaces';
import { validMiddlewareTypes, validHttpMethods, validAccessLevels } from '../schemas/backendCommandSchema';

const MAX_SERVICES = 20;
const MAX_FUNCTIONS_PER_SERVICE = 4;
const MAX_MIDDLEWARES = 15;
const MAX_ENDPOINTS = 25;
const MAX_MODELS = 20;
const MAX_FIELDS_PER_MODEL = 12;
const MAX_STANDALONE_FUNCTIONS = 12;
const MAX_DESCRIPTION_LENGTH = 90;

interface RelevantEntities {
    serviceIds: Set<string>;
    middlewareIds: Set<string>;
    endpointIds: Set<string>;
    functionIds: Set<string>;
    modelIds: Set<string>;
}

/**
 * Build compact context string that highlights relevant entities first
 */
export function buildEnhancedContextPrompt(systemState: SystemState, userPrompt?: string): string {
    // Log entity counts for debugging
    const entityCounts = {
        services: systemState.services?.length || 0,
        middlewares: systemState.middlewares?.length || 0,
        endpoints: systemState.endpoints?.length || 0,
        functions: systemState.functions?.length || 0,
        models: systemState.models?.length || 0
    };
    
    // Log if all counts are zero (potential issue)
    if (Object.values(entityCounts).every(count => count === 0)) {
        console.warn('[buildEnhancedContextPrompt] Warning: All entity counts are 0. SystemState may be empty or not properly populated.');
        console.warn('[buildEnhancedContextPrompt] SystemState keys:', Object.keys(systemState));
    }
    
    const relevant = detectRelevantEntities(systemState, userPrompt);
    const functionMap = new Map((systemState.functions || []).map(fn => [fn.id, fn]));
    const attachedFunctionIds = new Set<string>();
    (systemState.services || []).forEach(service => {
        service.functionIds?.forEach(id => attachedFunctionIds.add(id));
    });

    const sections: string[] = [];
    sections.push(buildSummaryLine(systemState));

    const serviceSection = buildServiceSection(systemState, relevant.serviceIds, functionMap, attachedFunctionIds);
    if (serviceSection) sections.push(serviceSection);

    const middlewareSection = buildMiddlewareSection(systemState, relevant.middlewareIds);
    if (middlewareSection) sections.push(middlewareSection);

    const endpointSection = buildEndpointSection(systemState, relevant.endpointIds);
    if (endpointSection) sections.push(endpointSection);

    const modelSection = buildModelSection(systemState, relevant.modelIds);
    if (modelSection) sections.push(modelSection);

    const standaloneFunctionsSection = buildStandaloneFunctionSection(systemState, relevant.functionIds, attachedFunctionIds);
    if (standaloneFunctionsSection) sections.push(standaloneFunctionsSection);

    return sections.join('\n\n');
}

/**
 * Get valid entity IDs for reference checking
 */
export function getValidEntityIds(systemState: SystemState): {
    serviceIds: string[];
    middlewareIds: string[];
    endpointIds: string[];
    functionIds: string[];
    modelIds: string[];
} {
    return {
        serviceIds: systemState.services.map(s => s.id),
        middlewareIds: systemState.middlewares.map(m => m.id),
        endpointIds: systemState.endpoints.map(e => e.id),
        functionIds: systemState.functions.map(f => f.id),
        modelIds: systemState.models.map(m => m.id)
    };
}

/**
 * Build available IDs context for dependency references
 * This provides the AI with all available IDs to use when referencing existing entities
 * The AI should ONLY use these IDs for dependencies, NOT generate new IDs
 */
export function buildAvailableIdsContext(systemState: SystemState): string {
    const sections: string[] = [];
    sections.push('## AVAILABLE ENTITY IDs FOR DEPENDENCIES');
    sections.push('Use these exact IDs when referencing existing entities. DO NOT generate IDs for new entities (system handles this).');
    sections.push('');

    // Models with their IDs - SHOW FIRST (most commonly needed for endpoints)
    if (systemState.models.length > 0) {
        sections.push('### Models (use these IDs in modelsRequired array for endpoints):');
        sections.push('IMPORTANT: When creating endpoints, infer the model from the endpoint name/path and include its ID in modelsRequired array.');
        systemState.models.forEach(model => {
            sections.push(`- ${model.name}: "${model.id}"`);
        });
        sections.push('');
        sections.push('Model Inference Examples:');
        sections.push('  - "Get Products" or "/api/products" → Product model');
        sections.push('  - "Create Order" or "/api/orders" → Order model');
        sections.push('  - "Get User by ID" or "/api/users/:id" → User model');
        sections.push('');
    }

    // Services with their function IDs (the mapped function IDs in ServiceModal)
    if (systemState.services.length > 0) {
        sections.push('### Services (use serviceId for attachService, or use function IDs below for attachFunction):');
        systemState.services.forEach(service => {
            const functionIds = service.functionIds || [];
            const funcInfo = functionIds.length > 0
                ? ` | Functions: [${functionIds.map(id => {
                    const func = systemState.functions.find(f => f.id === id);
                    return func ? `${func.functionName}(${id})` : id;
                }).join(', ')}]`
                : '';
            sections.push(`- ${service.serviceName}: "${service.id}"${funcInfo}`);
        });
        sections.push('');
        sections.push('NOTE: Prefer attaching specific functions (using functionId) over attaching entire services for better clarity.');
        sections.push('');
    }

    // Middlewares with their IDs
    if (systemState.middlewares.length > 0) {
        sections.push('### Middlewares (use these IDs for middlewareId references):');
        systemState.middlewares.forEach(mw => {
            sections.push(`- ${mw.middlewareName} [${mw.middlewareType}]: "${mw.id}"`);
        });
        sections.push('');
    }

    // Endpoints with their IDs
    if (systemState.endpoints.length > 0) {
        sections.push('### Endpoints (use these IDs for endpoint references):');
        systemState.endpoints.forEach(ep => {
            const funcRef = ep.functionId ? ` | Handler: "${ep.functionId}"` : '';
            sections.push(`- ${ep.method} ${ep.path}: "${ep.id}"${funcRef}`);
        });
        sections.push('');
    }

    // Standalone functions (not attached to services)
    const attachedFunctionIds = new Set<string>();
    systemState.services.forEach(service => {
        service.functionIds?.forEach(id => attachedFunctionIds.add(id));
    });
    const standaloneFunctions = systemState.functions.filter(fn => !attachedFunctionIds.has(fn.id));

    if (standaloneFunctions.length > 0) {
        sections.push('### Standalone Functions (use these IDs for functionId references in attachFunction):');
        standaloneFunctions.forEach(fn => {
            sections.push(`- ${fn.functionName}: "${fn.id}"`);
        });
        sections.push('');
    }

    // Service functions (attached to services) - show separately for clarity
    const serviceFunctions: Array<{ serviceName: string; functionName: string; functionId: string }> = [];
    systemState.services.forEach(service => {
        service.functionIds?.forEach(functionId => {
            const func = systemState.functions.find(f => f.id === functionId);
            if (func) {
                serviceFunctions.push({
                    serviceName: service.serviceName,
                    functionName: func.functionName,
                    functionId: functionId
                });
            }
        });
    });

    if (serviceFunctions.length > 0) {
        sections.push('### Service Functions (use these functionIds for attachFunction - PREFERRED over attachService):');
        serviceFunctions.forEach(({ serviceName, functionName, functionId }) => {
            sections.push(`- ${serviceName}.${functionName}: "${functionId}"`);
        });
        sections.push('');
    }

    // If no entities exist yet, indicate this
    if (systemState.services.length === 0 &&
        systemState.middlewares.length === 0 &&
        systemState.endpoints.length === 0 &&
        systemState.models.length === 0) {
        sections.push('No existing entities yet. You may create new services, middlewares, endpoints, and models.');
        sections.push('DO NOT provide IDs for new entities - the system will auto-generate them.');
    }

    return sections.join('\n');
}

/**
 * Build state context (legacy, kept for compatibility)
 */
export function buildStateContext(systemState: SystemState): BackendStateContext {
    const context: BackendStateContext = {
        services: systemState.services.map(s => ({
            id: s.id,
            name: s.serviceName,
            description: s.description
        })),
        middlewares: systemState.middlewares.map(m => ({
            id: m.id,
            name: m.middlewareName,
            type: m.middlewareType,
            description: m.description
        })),
        endpoints: systemState.endpoints.map(e => ({
            id: e.id,
            name: e.name,
            path: e.path,
            method: e.method,
            description: e.description
        })),
        functions: systemState.functions.map(f => ({
            id: f.id,
            name: f.functionName,
            attachedTo: f.servicesNeeded || []
        })),
        availableMiddlewareTypes: [...validMiddlewareTypes],
        availableHttpMethods: [...validHttpMethods],
        availableAccessLevels: [...validAccessLevels]
    };

    return context;
}

/**
 * Legacy function kept for backward compatibility
 */
export function buildContextPrompt(systemState: SystemState, userPrompt?: string): string {
    return buildEnhancedContextPrompt(systemState, userPrompt);
}

/**
 * Legacy function kept for backward compatibility
 */
export function buildInstructionsPrompt(userPrompt: string, systemState: SystemState): string {
    return `User Request: ${userPrompt}`;
}

/**
 * Legacy function kept for backward compatibility
 */
export function buildDetailedContext(systemState: SystemState, userPrompt?: string): string {
    return buildEnhancedContextPrompt(systemState, userPrompt);
}

// ========================= Helper builders =========================

function buildSummaryLine(state: SystemState): string {
    // Safely handle undefined arrays
    const servicesCount = state.services?.length || 0;
    const middlewaresCount = state.middlewares?.length || 0;
    const endpointsCount = state.endpoints?.length || 0;
    const functionsCount = state.functions?.length || 0;
    const modelsCount = state.models?.length || 0;
    
    return `SUMMARY S:${servicesCount} MW:${middlewaresCount} EP:${endpointsCount} FN:${functionsCount} MD:${modelsCount}`;
}

function buildServiceSection(
    state: SystemState,
    relevantIds: Set<string>,
    functionMap: Map<string, SystemState['functions'][number]>,
    attachedFunctionIds: Set<string>
): string | null {
    const { items, omitted } = prioritizeEntities(state.services, relevantIds, MAX_SERVICES);
    if (!items.length) return null;

    const lines = items.map(service => {
        const serviceSummary = `${service.serviceName} (${service.id}) - ${truncateText(service.description, MAX_DESCRIPTION_LENGTH)}`;
        const functionIds = service.functionIds || [];
        if (!functionIds.length) {
            return serviceSummary;
        }

        const functionSummaries = functionIds
            .map(id => {
                const fn = functionMap.get(id);
                if (!fn) return null;
                return `${fn.functionName}:${truncateText(fn.description, 60)}`;
            })
            .filter(Boolean) as string[];

        functionIds.forEach(id => attachedFunctionIds.add(id));

        if (!functionSummaries.length) {
            return serviceSummary;
        }

        const limitedSummaries = functionSummaries.slice(0, MAX_FUNCTIONS_PER_SERVICE);
        let line = `${serviceSummary} -> ${limitedSummaries.join(' | ')}`;
        if (functionSummaries.length > MAX_FUNCTIONS_PER_SERVICE) {
            line += ` | +${functionSummaries.length - MAX_FUNCTIONS_PER_SERVICE} more fns`;
        }
        return line;
    });

    if (omitted > 0) {
        lines.push(`... +${omitted} services not listed (still available in state)`);
    }

    return `SERVICES (${state.services.length})\n${lines.join('\n')}`;
}

function buildMiddlewareSection(state: SystemState, relevantIds: Set<string>): string | null {
    const { items, omitted } = prioritizeEntities(state.middlewares, relevantIds, MAX_MIDDLEWARES);
    if (!items.length) return null;

    const lines = items.map(mw => {
        const summary = `${mw.middlewareName} (${mw.id}) [${mw.middlewareType}]`;
        return `${summary} - ${truncateText(mw.description, 80)}`;
    });

    if (omitted > 0) {
        lines.push(`... +${omitted} middlewares not listed`);
    }

    return `MIDDLEWARES (${state.middlewares.length})\n${lines.join('\n')}`;
}

function buildEndpointSection(state: SystemState, relevantIds: Set<string>): string | null {
    const { items, omitted } = prioritizeEntities(state.endpoints, relevantIds, MAX_ENDPOINTS);
    if (!items.length) return null;

    const lines = items.map(endpoint => {
        return `${endpoint.method} ${endpoint.path} (${endpoint.id}) -> ${endpoint.name}`;
    });

    if (omitted > 0) {
        lines.push(`... +${omitted} endpoints not listed`);
    }

    return `ENDPOINTS (${state.endpoints.length})\n${lines.join('\n')}`;
}

function buildModelSection(state: SystemState, relevantIds: Set<string>): string | null {
    const { items, omitted } = prioritizeEntities(state.models, relevantIds, MAX_MODELS);
    if (!items.length) return null;

    const lines = items.map(model => {
        const schemaEntries = Object.entries(model.schema || {});
        const formattedFields = schemaEntries.slice(0, MAX_FIELDS_PER_MODEL).map(([field, value]) =>
            formatModelField(field, value)
        );

        let line = `${model.name} (${model.id}): ${formattedFields.join(' | ')}`;
        if (schemaEntries.length > MAX_FIELDS_PER_MODEL) {
            line += ` | +${schemaEntries.length - MAX_FIELDS_PER_MODEL} more fields`;
        }
        return line;
    });

    if (omitted > 0) {
        lines.push(`... +${omitted} models not listed`);
    }

    return `MODELS (${state.models.length})\n${lines.join('\n')}`;
}

function buildStandaloneFunctionSection(
    state: SystemState,
    relevantIds: Set<string>,
    attachedFunctionIds: Set<string>
): string | null {
    const standaloneFunctions = state.functions.filter(fn => !attachedFunctionIds.has(fn.id));
    if (!standaloneFunctions.length) return null;

    const { items, omitted } = prioritizeEntities(standaloneFunctions, relevantIds, MAX_STANDALONE_FUNCTIONS);
    if (!items.length) return null;

    const lines = items.map(fn => `${fn.functionName} (${fn.id}) - ${truncateText(fn.description, 80)}`);

    if (omitted > 0) {
        lines.push(`... +${omitted} standalone functions not listed`);
    }

    return `STANDALONE FUNCTIONS (${standaloneFunctions.length})\n${lines.join('\n')}`;
}

// ========================= Formatting helpers =========================

function truncateText(text: string | undefined, limit: number): string {
    if (!text) return 'n/a';
    if (text.length <= limit) {
        return text.replace(/\s+/g, ' ');
    }
    return `${text.slice(0, limit - 3).replace(/\s+/g, ' ')}...`;
}

function formatModelField(fieldName: string, value: unknown): string {
    if (typeof value === 'string') {
        const tokens = value
            .split('|')
            .map(token => token.trim())
            .filter(Boolean);
        const descriptor = tokens.length ? tokens.join('.') : 'unknown';
        return `${fieldName}:${descriptor}`;
    }

    if (value && typeof value === 'object') {
        const data = value as Record<string, unknown>;
        const parts: string[] = [];
        if (typeof data.type === 'string') {
            parts.push(data.type);
        }
        if (data.required) parts.push('required');
        if (data.unique) parts.push('unique');
        if (data.isArray) parts.push('array');
        if (typeof data.min !== 'undefined') parts.push(`min:${data.min}`);
        if (typeof data.max !== 'undefined') parts.push(`max:${data.max}`);
        if (Array.isArray(data.enum) && data.enum.length) {
            parts.push(`enum(${data.enum.length})`);
        }

        const descriptor = parts.length ? parts.join('.') : 'unknown';
        return `${fieldName}:${descriptor}`;
    }

    return `${fieldName}:unknown`;
}

function detectRelevantEntities(state: SystemState, userPrompt?: string): RelevantEntities {
    if (!userPrompt) {
        return {
            serviceIds: new Set(),
            middlewareIds: new Set(),
            endpointIds: new Set(),
            functionIds: new Set(),
            modelIds: new Set()
        };
    }

    const lowerPrompt = userPrompt.toLowerCase();
    const contains = (value?: string) => (value ? lowerPrompt.includes(value.toLowerCase()) : false);

    const serviceIds = new Set(
        state.services.filter(service => contains(service.id) || contains(service.serviceName)).map(service => service.id)
    );
    const middlewareIds = new Set(
        state.middlewares.filter(mw => contains(mw.id) || contains(mw.middlewareName)).map(mw => mw.id)
    );
    const endpointIds = new Set(
        state.endpoints
            .filter(endpoint => contains(endpoint.id) || contains(endpoint.name) || contains(endpoint.path))
            .map(endpoint => endpoint.id)
    );
    const functionIds = new Set(
        state.functions.filter(fn => contains(fn.id) || contains(fn.functionName)).map(fn => fn.id)
    );
    const modelIds = new Set(
        state.models.filter(model => contains(model.id) || contains(model.name)).map(model => model.id)
    );

    return { serviceIds, middlewareIds, endpointIds, functionIds, modelIds };
}

function prioritizeEntities<T extends { id: string }>(
    entities: T[],
    relevantIds: Set<string>,
    maxItems: number
): { items: T[]; omitted: number } {
    if (!entities.length) {
        return { items: [], omitted: 0 };
    }

    if (maxItems <= 0) {
        return { items: [], omitted: entities.length };
    }

    const relevantItems = relevantIds.size
        ? entities.filter(entity => relevantIds.has(entity.id))
        : [];
    const nonRelevantItems = relevantIds.size
        ? entities.filter(entity => !relevantIds.has(entity.id))
        : entities;

    const combined = relevantIds.size ? relevantItems.concat(nonRelevantItems) : nonRelevantItems;
    const targetCount = Math.min(Math.max(maxItems, relevantItems.length), entities.length);

    return {
        items: combined.slice(0, targetCount),
        omitted: Math.max(entities.length - targetCount, 0)
    };
}
