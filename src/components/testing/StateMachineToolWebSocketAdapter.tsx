/**
 * State Machine Tool WebSocket Adapter
 * 
 * WebSocket-based adapter for real-time state machine tool operations.
 * This adapter connects to a WebSocket server and sends/receives commands.
 */

"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CommandExecutionResult } from '@/interfaces/stateManagement/CommandInterfaces';

/**
 * WebSocket Message Types
 */
type WebSocketMessageType = 'command' | 'response' | 'error' | 'subscribe' | 'event';

interface WebSocketMessage {
    type: WebSocketMessageType;
    id?: string;
    action?: string;
    params?: Record<string, unknown>;
    result?: unknown;
    error?: string;
}

/**
 * WebSocket Adapter Hook
 */
export function useStateMachineToolWebSocket(wsUrl?: string) {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [connected, setConnected] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [messages, setMessages] = useState<WebSocketMessage[]>([]);
    
    const pendingRequests = useRef<Map<string, {
        resolve: (value: unknown) => void;
        reject: (error: Error) => void;
    }>>(new Map());

    const defaultUrl = wsUrl || (typeof window !== 'undefined' 
        ? `ws://${window.location.host}/ws/state-machine-tool`
        : '');

    useEffect(() => {
        if (!defaultUrl) return;

        const ws = new WebSocket(defaultUrl);

        ws.onopen = () => {
            console.log('[WebSocket] Connected to state machine tool server');
            setConnected(true);
            setError(null);
        };

        ws.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data) as WebSocketMessage;
                
                // Handle response to a pending request
                if (message.id && pendingRequests.current.has(message.id)) {
                    const { resolve, reject } = pendingRequests.current.get(message.id)!;
                    pendingRequests.current.delete(message.id);
                    
                    if (message.type === 'error' || message.error) {
                        reject(new Error(message.error || 'WebSocket command failed'));
                    } else {
                        // Resolve with message.result - type casting happens at the Promise level
                        resolve(message.result);
                    }
                }

                // Add to messages for display
                setMessages(prev => [...prev, message].slice(-50)); // Keep last 50 messages
            } catch (err) {
                console.error('[WebSocket] Error parsing message:', err);
            }
        };

        ws.onerror = (event) => {
            console.error('[WebSocket] Error:', event);
            setError('WebSocket connection error');
        };

        ws.onclose = () => {
            console.log('[WebSocket] Disconnected');
            setConnected(false);
            // Clear pending requests
            pendingRequests.current.forEach(({ reject }) => {
                reject(new Error('WebSocket connection closed'));
            });
            pendingRequests.current.clear();
        };

        setSocket(ws);

        return () => {
            ws.close();
        };
    }, [defaultUrl]);

    const sendCommand = useCallback(async <T = unknown>(
        action: string,
        params: Record<string, unknown>
    ): Promise<T> => {
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            throw new Error('WebSocket is not connected');
        }

        const messageId = `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const message: WebSocketMessage = {
            type: 'command',
            id: messageId,
            action,
            params,
        };

        return new Promise<T>((resolve, reject) => {
            // Cast resolve to match the Map's expected type signature
            pendingRequests.current.set(messageId, { 
                resolve: resolve as (value: unknown) => void, 
                reject 
            });
            
            try {
                socket.send(JSON.stringify(message));
            } catch (err) {
                pendingRequests.current.delete(messageId);
                reject(err instanceof Error ? err : new Error('Failed to send WebSocket message'));
            }
        });
    }, [socket]);

    const subscribe = useCallback((callback: (event: WebSocketMessage) => void) => {
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            return () => {}; // No-op unsubscribe
        }

        const message: WebSocketMessage = {
            type: 'subscribe',
        };

        socket.send(JSON.stringify(message));

        // For now, we'll use the messages state - in a real implementation,
        // you'd want a proper event emitter pattern
        return () => {
            // Unsubscribe logic would go here
        };
    }, [socket]);

    return {
        socket,
        connected,
        error,
        messages,
        sendCommand,
        subscribe,
        connect: () => {
            // Reconnect logic
        },
        disconnect: () => {
            socket?.close();
        },
    };
}

/**
 * WebSocket Adapter UI Component
 */
export const StateMachineToolWebSocketAdapter: React.FC<{ wsUrl?: string }> = ({ wsUrl }) => {
    const { connected, error, messages, sendCommand } = useStateMachineToolWebSocket(wsUrl);
    const [action, setAction] = useState('getStats');
    const [params, setParams] = useState('{}');
    const [response, setResponse] = useState<unknown>(null);
    const [loading, setLoading] = useState(false);

    const handleExecute = useCallback(async () => {
        setLoading(true);
        try {
            const parsedParams = JSON.parse(params);
            const result = await sendCommand(action, parsedParams);
            setResponse(result);
        } catch (err) {
            console.error('Error executing command:', err);
            setResponse({ error: err instanceof Error ? err.message : 'Unknown error' });
        } finally {
            setLoading(false);
        }
    }, [action, params, sendCommand]);

    return (
        <div className="p-4 border rounded-lg bg-white">
            <h2 className="text-xl font-bold mb-4">State Machine Tool WebSocket Adapter</h2>

            <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                    <div className={`w-3 h-3 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span className={connected ? 'text-green-700' : 'text-red-700'}>
                        {connected ? 'Connected' : 'Disconnected'}
                    </span>
                </div>
                {error && (
                    <div className="p-2 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
                        {error}
                    </div>
                )}
            </div>

            <div className="mb-4 space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Action:</label>
                    <input
                        type="text"
                        value={action}
                        onChange={(e) => setAction(e.target.value)}
                        className="w-full p-2 border rounded"
                        placeholder="e.g., getStats, createService"
                        disabled={!connected}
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
                        disabled={!connected}
                    />
                </div>

                <button
                    onClick={handleExecute}
                    disabled={!connected || loading}
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
                >
                    {loading ? 'Executing...' : 'Execute Command'}
                </button>

                {response !== null && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Response:</label>
                        <pre className="p-3 bg-gray-100 border rounded text-sm overflow-auto max-h-96">
                            {JSON.stringify(response, null, 2)}
                        </pre>
                    </div>
                )}
            </div>

            {messages.length > 0 && (
                <div>
                    <label className="block text-sm font-medium mb-1">Recent Messages ({messages.length}):</label>
                    <div className="p-3 bg-gray-50 border rounded text-sm overflow-auto max-h-64">
                        {messages.slice().reverse().map((msg, idx) => (
                            <div key={idx} className="mb-2 p-2 bg-white rounded border">
                                <div className="font-semibold text-xs text-gray-600">{msg.type}</div>
                                {msg.action && <div className="text-xs text-gray-500">Action: {msg.action}</div>}
                                <pre className="text-xs mt-1 overflow-x-auto">
                                    {JSON.stringify(msg.result || msg.error || msg.params, null, 2)}
                                </pre>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default StateMachineToolWebSocketAdapter;

