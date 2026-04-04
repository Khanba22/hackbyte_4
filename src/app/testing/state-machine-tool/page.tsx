/**
 * State Machine Tool Testing Page
 * 
 * Temporary testing page for state machine tool adapter components.
 * This page provides a UI to test both API and WebSocket adapters.
 */

"use client";

import React, { useState } from 'react';
import StateMachineToolAdapter from '@/components/testing/StateMachineToolAdapter';
import StateMachineToolWebSocketAdapter from '@/components/testing/StateMachineToolWebSocketAdapter';

export default function StateMachineToolTestPage() {
    const [activeTab, setActiveTab] = useState<'api' | 'websocket'>('api');

    return (
        <div className="container mx-auto p-8">
            <h1 className="text-3xl font-bold mb-6">State Machine Tool Testing</h1>
            <p className="text-gray-600 mb-6">
                Test the state machine tool adapter components via API or WebSocket connections.
            </p>

            {/* Tab Navigation */}
            <div className="mb-6 border-b">
                <button
                    onClick={() => setActiveTab('api')}
                    className={`px-4 py-2 font-medium ${
                        activeTab === 'api'
                            ? 'border-b-2 border-blue-500 text-blue-600'
                            : 'text-gray-600 hover:text-gray-800'
                    }`}
                >
                    API Adapter
                </button>
                <button
                    onClick={() => setActiveTab('websocket')}
                    className={`px-4 py-2 font-medium ${
                        activeTab === 'websocket'
                            ? 'border-b-2 border-blue-500 text-blue-600'
                            : 'text-gray-600 hover:text-gray-800'
                    }`}
                >
                    WebSocket Adapter
                </button>
            </div>

            {/* Tab Content */}
            <div>
                {activeTab === 'api' && (
                    <div>
                        <StateMachineToolAdapter />
                    </div>
                )}

                {activeTab === 'websocket' && (
                    <div>
                        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
                            <p className="text-sm text-yellow-800">
                                <strong>Note:</strong> WebSocket adapter requires a WebSocket server to be running.
                                The default URL is <code>ws://localhost:3000/ws/state-machine-tool</code>.
                                If you don't have a WebSocket server set up, use the API adapter instead.
                            </p>
                        </div>
                        <StateMachineToolWebSocketAdapter />
                    </div>
                )}
            </div>

            {/* Documentation */}
            <div className="mt-8 p-4 bg-gray-50 border rounded">
                <h2 className="text-xl font-bold mb-2">Available Actions</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                    <div>
                        <strong>Service Operations:</strong>
                        <ul className="list-disc list-inside ml-2 mt-1">
                            <li>createService</li>
                            <li>updateService</li>
                            <li>deleteService</li>
                            <li>getService</li>
                            <li>getServices</li>
                            <li>addMethodToService</li>
                            <li>updateMethodInService</li>
                            <li>removeMethodFromService</li>
                        </ul>
                    </div>
                    <div>
                        <strong>Middleware Operations:</strong>
                        <ul className="list-disc list-inside ml-2 mt-1">
                            <li>createMiddleware</li>
                            <li>updateMiddleware</li>
                            <li>deleteMiddleware</li>
                            <li>getMiddleware</li>
                            <li>getMiddlewares</li>
                            <li>attachFunctionToMiddleware</li>
                        </ul>
                    </div>
                    <div>
                        <strong>Endpoint Operations:</strong>
                        <ul className="list-disc list-inside ml-2 mt-1">
                            <li>createEndpoint</li>
                            <li>updateEndpoint</li>
                            <li>deleteEndpoint</li>
                            <li>getEndpoint</li>
                            <li>getEndpoints</li>
                            <li>attachMiddlewareToEndpoint</li>
                            <li>detachMiddlewareFromEndpoint</li>
                            <li>attachFunctionToEndpoint</li>
                            <li>attachServiceToEndpoint</li>
                        </ul>
                    </div>
                    <div>
                        <strong>Function Operations:</strong>
                        <ul className="list-disc list-inside ml-2 mt-1">
                            <li>createFunction</li>
                            <li>updateFunction</li>
                            <li>deleteFunction</li>
                            <li>getFunction</li>
                            <li>getFunctions</li>
                        </ul>
                    </div>
                    <div>
                        <strong>System State:</strong>
                        <ul className="list-disc list-inside ml-2 mt-1">
                            <li>getSystemState</li>
                            <li>getStats</li>
                            <li>getEntityCounts</li>
                            <li>resetState</li>
                            <li>setMetadata</li>
                            <li>getMetadata</li>
                            <li>clear</li>
                        </ul>
                    </div>
                    <div>
                        <strong>Dependency Operations:</strong>
                        <ul className="list-disc list-inside ml-2 mt-1">
                            <li>checkDependencies</li>
                            <li>getEntityWithDependencies</li>
                            <li>canDeleteEntity</li>
                            <li>getBlockingDependencies</li>
                            <li>cascadeDelete</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}














