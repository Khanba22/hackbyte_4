/**
 * State Machine Tool Adapter Component
 * 
 * Temporary adapter component for testing state machine tool operations via API.
 * This component provides a UI to trigger tool methods and display results.
 */

"use client";

import React, { useState, useCallback, useEffect } from 'react';
import { IStateMachineTool } from '@/interfaces/stateManagement/StateMachineToolInterface';
import { EntityType } from '@/interfaces/entities/EntityType';
import { ServiceInterface } from '@/interfaces/entities/entity_blueprints/ServiceInterface';
import { CommandExecutionResult } from '@/interfaces/stateManagement/CommandInterfaces';

/**
 * Tool Command Request
 */
interface ToolCommandRequest {
    action: string;
    params: Record<string, unknown>;
}

/**
 * Tool Command Response
 */
interface ToolCommandResponse {
    success: boolean;
    action: string;
    result: unknown;
    error?: string;
    stack?: string;
}

/**
 * Adapter class that makes API calls to the state machine tool endpoint
 */
class StateMachineToolAPIAdapter {
    private baseUrl: string;

    constructor(baseUrl: string = '/api/state-machine-tool') {
        this.baseUrl = baseUrl;
    }

    /**
     * Execute a tool command via API
     */
    async executeCommand<T = unknown>(action: string, params: Record<string, unknown>): Promise<T> {
        const response = await fetch(this.baseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ action, params }),
        });

        const data = await response.json() as ToolCommandResponse;

        if (!data.success) {
            throw new Error(data.error || 'Command execution failed');
        }

        return data.result as T;
    }

    // Service Operations
    async createService(service: ServiceInterface): Promise<CommandExecutionResult> {
        return this.executeCommand<CommandExecutionResult>('createService', { service });
    }

    async updateService(serviceId: string, updates: Partial<ServiceInterface>): Promise<CommandExecutionResult> {
        return this.executeCommand<CommandExecutionResult>('updateService', { serviceId, updates });
    }

    async deleteService(serviceId: string, force: boolean = false): Promise<CommandExecutionResult> {
        return this.executeCommand<CommandExecutionResult>('deleteService', { serviceId, force });
    }

    getService(serviceId: string): ServiceInterface | null {
        // Note: This is async but interface requires sync - will need to handle differently
        throw new Error('getService requires async API call - use getServiceAsync instead');
    }

    async getServiceAsync(serviceId: string): Promise<ServiceInterface | null> {
        return this.executeCommand<ServiceInterface | null>('getService', { serviceId });
    }

    async getServicesAsync(): Promise<ServiceInterface[]> {
        return this.executeCommand<ServiceInterface[]>('getServices', {});
    }

    // Utility methods
    async getStatsAsync() {
        return this.executeCommand('getStats', {});
    }

    async getSystemStateAsync() {
        return this.executeCommand('getSystemState', {});
    }
}

/**
 * React Hook for State Machine Tool API Adapter
 */
export function useStateMachineToolAPI() {
    const [adapter] = useState(() => new StateMachineToolAPIAdapter());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastResult, setLastResult] = useState<unknown>(null);

    const executeCommand = useCallback(async <T = unknown>(action: string, params: Record<string, unknown>): Promise<T> => {
        setLoading(true);
        setError(null);
        try {
            const result = await adapter.executeCommand<T>(action, params);
            setLastResult(result);
            return result;
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Unknown error';
            setError(errorMessage);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [adapter]);

    return {
        adapter,
        executeCommand,
        loading,
        error,
        lastResult,
    };
}

/**
 * State Machine Tool Adapter UI Component
 */
export const StateMachineToolAdapter: React.FC = () => {
    const { executeCommand, loading, error, lastResult } = useStateMachineToolAPI();
    const [action, setAction] = useState('getStats');
    const [params, setParams] = useState('{}');
    const [response, setResponse] = useState<unknown>(null);

    const handleExecute = useCallback(async () => {
        try {
            const parsedParams = JSON.parse(params);
            const result = await executeCommand(action, parsedParams);
            setResponse(result);
        } catch (err) {
            console.error('Error executing command:', err);
            setResponse({ error: err instanceof Error ? err.message : 'Unknown error' });
        }
    }, [action, params, executeCommand]);

    const handleTestCreateService = useCallback(async () => {
        try {
            const testService: ServiceInterface = {
                id: `svc_test_${Date.now()}`,
                serviceName: 'TestService',
                description: 'A test service created via API',
                functionIds: [],
                dataMembers: {},
            };
            const result = await executeCommand<CommandExecutionResult>('createService', { service: testService });
            setResponse(result);
            setAction('createService');
            setParams(JSON.stringify({ service: testService }, null, 2));
        } catch (err) {
            console.error('Error creating test service:', err);
            setResponse({ error: err instanceof Error ? err.message : 'Unknown error' });
        }
    }, [executeCommand]);

    return (
        <div className="p-4 border rounded-lg bg-white">
            <h2 className="text-xl font-bold mb-4">State Machine Tool API Adapter (Testing)</h2>

            <div className="mb-4 space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Action:</label>
                    <input
                        type="text"
                        value={action}
                        onChange={(e) => setAction(e.target.value)}
                        className="w-full p-2 border rounded"
                        placeholder="e.g., getStats, createService, getServices"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Parameters (JSON):</label>
                    <textarea
                        value={params}
                        onChange={(e) => setParams(e.target.value)}
                        className="w-full p-2 border rounded font-mono text-sm"
                        rows={6}
                        placeholder='{"serviceId": "svc_123", ...}'
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={handleExecute}
                        disabled={loading}
                        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
                    >
                        {loading ? 'Executing...' : 'Execute Command'}
                    </button>

                    <button
                        onClick={handleTestCreateService}
                        disabled={loading}
                        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400"
                    >
                        Test: Create Service
                    </button>
                </div>

                {error && (
                    <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                        <strong>Error:</strong> {error}
                    </div>
                )}

                {response !== null && response !== undefined && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Response:</label>
                        <pre className="p-3 bg-gray-100 border rounded text-sm overflow-auto max-h-96">
                            {typeof response === 'string' ? response : JSON.stringify(response, null, 2)}
                        </pre>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StateMachineToolAdapter;

