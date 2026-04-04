/**
 * State Machine Tool API Route
 * 
 * Temporary adapter API endpoint for testing state machine tool operations.
 * This route accepts commands and executes them using the state machine tool.
 * 
 * POST /api/state-machine-tool
 */

import { NextRequest, NextResponse } from 'next/server';
import { EntityManager } from '@/managers/EntityManager';
import { AdvancedStateManager } from '@/managers/stateManagement/AdvancedStateManager';
import { StateMachineTool } from '@/managers/stateManagement/StateMachineTool';
import { IStateMachineTool } from '@/interfaces/stateManagement/StateMachineToolInterface';
import { EntityType } from '@/interfaces/entities/EntityType';
import { ServiceInterface } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { MiddlewareInterface } from '@/interfaces/entities/entity_blueprints/MiddlewareInterface';
import { EndPointInterface } from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import { FunctionInterface } from '@/interfaces/entities/entity_blueprints/FunctionInterface';
import { BackendModel } from '@/data/backendViewData';
import { MetaDataInterface } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';

// In-memory storage for tool instances (in production, this should be per-session or per-project)
// For testing purposes, we use a singleton
let toolInstance: IStateMachineTool | null = null;

function getToolInstance(): IStateMachineTool {
    if (!toolInstance) {
        const entityManager = new EntityManager();
        const stateManager = new AdvancedStateManager(entityManager);
        toolInstance = new StateMachineTool(stateManager, entityManager);
    }
    return toolInstance;
}

/**
 * Tool Command Request Interface
 */
interface ToolCommandRequest {
    action: string;
    params: Record<string, unknown>;
    entityType?: EntityType;
}

/**
 * POST /api/state-machine-tool
 * Execute a tool command
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json() as ToolCommandRequest;
        const { action, params } = body;

        if (!action || typeof action !== 'string') {
            return NextResponse.json(
                { error: 'Action is required and must be a string' },
                { status: 400 }
            );
        }

        const tool = getToolInstance();

        // Execute the requested action
        let result: unknown;

        switch (action) {
            // Service Operations
            case 'createService':
                result = await tool.createService(params.service as ServiceInterface);
                break;
            case 'updateService':
                result = await tool.updateService(
                    params.serviceId as string,
                    params.updates as Partial<ServiceInterface>
                );
                break;
            case 'deleteService':
                result = await tool.deleteService(params.serviceId as string, params.force as boolean);
                break;
            case 'getService':
                result = tool.getService(params.serviceId as string);
                break;
            case 'getServices':
                result = tool.getServices();
                break;
            case 'addMethodToService':
                result = await tool.addMethodToService(
                    params.serviceId as string,
                    params.functionObject as FunctionInterface
                );
                break;
            case 'updateMethodInService':
                result = await tool.updateMethodInService(
                    params.serviceId as string,
                    params.methodId as string,
                    params.updates as Partial<FunctionInterface>
                );
                break;
            case 'removeMethodFromService':
                result = await tool.removeMethodFromService(
                    params.serviceId as string,
                    params.methodId as string
                );
                break;

            // Middleware Operations
            case 'createMiddleware':
                result = await tool.createMiddleware(params.middleware as MiddlewareInterface);
                break;
            case 'updateMiddleware':
                result = await tool.updateMiddleware(
                    params.middlewareId as string,
                    params.updates as Partial<MiddlewareInterface>
                );
                break;
            case 'deleteMiddleware':
                result = await tool.deleteMiddleware(params.middlewareId as string, params.force as boolean);
                break;
            case 'getMiddleware':
                result = tool.getMiddleware(params.middlewareId as string);
                break;
            case 'getMiddlewares':
                result = tool.getMiddlewares();
                break;
            case 'attachFunctionToMiddleware':
                result = await tool.attachFunctionToMiddleware(
                    params.middlewareId as string,
                    params.functionId as string,
                    params.functionObject as FunctionInterface | undefined
                );
                break;

            // Endpoint Operations
            case 'createEndpoint':
                result = await tool.createEndpoint(
                    params.endpoint as EndPointInterface,
                    params.functionObject as FunctionInterface | undefined
                );
                break;
            case 'updateEndpoint':
                result = await tool.updateEndpoint(
                    params.endpointId as string,
                    params.updates as Partial<EndPointInterface>
                );
                break;
            case 'deleteEndpoint':
                result = await tool.deleteEndpoint(params.endpointId as string, params.force as boolean);
                break;
            case 'getEndpoint':
                result = tool.getEndpoint(params.endpointId as string);
                break;
            case 'getEndpoints':
                result = tool.getEndpoints();
                break;
            case 'attachMiddlewareToEndpoint':
                result = await tool.attachMiddlewareToEndpoint(
                    params.endpointId as string,
                    params.middlewareId as string
                );
                break;
            case 'detachMiddlewareFromEndpoint':
                result = await tool.detachMiddlewareFromEndpoint(
                    params.endpointId as string,
                    params.middlewareId as string
                );
                break;
            case 'attachFunctionToEndpoint':
                result = await tool.attachFunctionToEndpoint(
                    params.endpointId as string,
                    params.functionId as string,
                    params.functionObject as FunctionInterface | undefined
                );
                break;
            case 'attachServiceToEndpoint':
                result = await tool.attachServiceToEndpoint(
                    params.endpointId as string,
                    params.serviceId as string
                );
                break;
            case 'updateEndpointModels':
                result = await tool.updateEndpointModels(
                    params.endpointId as string,
                    params.modelIds as string[]
                );
                break;

            // Function Operations
            case 'createFunction':
                result = await tool.createFunction(params.functionObject as FunctionInterface);
                break;
            case 'updateFunction':
                result = await tool.updateFunction(
                    params.functionId as string,
                    params.updates as Partial<FunctionInterface>
                );
                break;
            case 'deleteFunction':
                result = await tool.deleteFunction(params.functionId as string, params.force as boolean);
                break;
            case 'getFunction':
                result = tool.getFunction(params.functionId as string);
                break;
            case 'getFunctions':
                result = tool.getFunctions();
                break;

            // Model Operations
            case 'syncModel':
                result = await tool.syncModel(params.model as BackendModel);
                break;
            case 'deleteModel':
                result = await tool.deleteModel(params.modelId as string, params.force as boolean);
                break;
            case 'getModel':
                result = tool.getModel(params.modelId as string);
                break;
            case 'getModels':
                result = tool.getModels();
                break;

            // Dependency Operations
            case 'checkDependencies':
                result = tool.checkDependencies(
                    params.entityId as string,
                    params.entityType as EntityType
                );
                break;
            case 'getEntityWithDependencies':
                result = tool.getEntityWithDependencies(
                    params.entityId as string,
                    params.entityType as EntityType
                );
                break;
            case 'canDeleteEntity':
                result = tool.canDeleteEntity(
                    params.entityId as string,
                    params.entityType as EntityType
                );
                break;
            case 'getBlockingDependencies':
                result = tool.getBlockingDependencies(
                    params.entityId as string,
                    params.entityType as EntityType
                );
                break;
            case 'cascadeDelete':
                result = await tool.cascadeDelete(
                    params.entityId as string,
                    params.entityType as EntityType,
                    params.force as boolean
                );
                break;

            // System State Operations
            case 'getSystemState':
                result = tool.getSystemState();
                break;
            case 'resetState':
                tool.resetState(params.metadata as MetaDataInterface);
                result = { success: true };
                break;
            case 'setMetadata': 
                tool.setMetadata(params.metadata as MetaDataInterface);
                result = { success: true };
                break;
            case 'getMetadata':
                result = tool.getMetadata();
                break;

            // Query Operations
            case 'getEntitiesByType':
                result = tool.getEntitiesByType(params.entityType as EntityType);
                break;
            case 'getEntity':
                result = tool.getEntity(params.entityId as string, params.entityType as EntityType);
                break;
            case 'entityExists':
                result = tool.entityExists(params.entityId as string, params.entityType as EntityType);
                break;

            // Utility Operations
            case 'getStats':
                result = tool.getStats();
                break;
            case 'getEntityCounts':
                result = tool.getEntityCounts();
                break;
            case 'clear':
                tool.clear();
                result = { success: true };
                break;

            default:
                return NextResponse.json(
                    { error: `Unknown action: ${action}` },
                    { status: 400 }
                );
        }

        return NextResponse.json({
            success: true,
            action,
            result,
        });

    } catch (error) {
        console.error('[State Machine Tool API] Error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : undefined,
            },
            { status: 500 }
        );
    }
}

/**
 * GET /api/state-machine-tool
 * Get available actions and system state
 */
export async function GET(request: NextRequest) {
    try {
        const tool = getToolInstance();
        const stats = tool.getStats();
        const systemState = tool.getSystemState();

        return NextResponse.json({
            success: true,
            stats,
            systemState: {
                services: systemState.services.length,
                middlewares: systemState.middlewares.length,
                endpoints: systemState.endpoints.length,
                functions: systemState.functions.length,
                models: systemState.models.length,
            },
            availableActions: [
                // Service Operations
                'createService', 'updateService', 'deleteService', 'getService', 'getServices',
                'addMethodToService', 'updateMethodInService', 'removeMethodFromService',
                // Middleware Operations
                'createMiddleware', 'updateMiddleware', 'deleteMiddleware', 'getMiddleware', 'getMiddlewares',
                'attachFunctionToMiddleware',
                // Endpoint Operations
                'createEndpoint', 'updateEndpoint', 'deleteEndpoint', 'getEndpoint', 'getEndpoints',
                'attachMiddlewareToEndpoint', 'detachMiddlewareFromEndpoint',
                'attachFunctionToEndpoint', 'attachServiceToEndpoint', 'updateEndpointModels',
                // Function Operations
                'createFunction', 'updateFunction', 'deleteFunction', 'getFunction', 'getFunctions',
                // Model Operations
                'syncModel', 'deleteModel', 'getModel', 'getModels',
                // Dependency Operations
                'checkDependencies', 'getEntityWithDependencies', 'canDeleteEntity',
                'getBlockingDependencies', 'cascadeDelete',
                // System State Operations
                'getSystemState', 'resetState', 'setMetadata', 'getMetadata',
                // Query Operations
                'getEntitiesByType', 'getEntity', 'entityExists',
                // Utility Operations
                'getStats', 'getEntityCounts', 'clear',
            ],
        });
    } catch (error) {
        console.error('[State Machine Tool API] Error:', error);
        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}














