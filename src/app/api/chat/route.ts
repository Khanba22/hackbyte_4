/**
 * Database Chat API Route
 * Handles AI-powered database schema modification requests
 * Supports both single-turn and looping execution modes
 * 
 * This is the server-side API endpoint accessible from outside.
 * The DatabaseChatAgent implementation is in src/agents/databaseChatAgent/
 */

import { NextRequest, NextResponse } from 'next/server';
import { DatabaseChatAgent } from '@/agents/databaseChatAgent/DatabaseChatAgent';
import { ModelConfig } from '@/interfaces/codeGeneratorInterfaces/ModelConfig';
import { ExternalControllerQuery } from '@/interfaces/contextInterfaces/ExternalControllerContext';
import { logM } from '@/managers/LogManager';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

// In-memory storage for chat history (replace with database in production)
const chatHistories: Record<string, Message[]> = {};

export async function POST(request: NextRequest) {
    try {
        const {
            message,
            currentModels,
            projectId,
            modelConfig
        } = await request.json();

        if (!message || typeof message !== 'string') {
            return NextResponse.json(
                { error: 'Message is required' },
                { status: 400 }
            );
        }

        if (!projectId || typeof projectId !== 'string') {
            return NextResponse.json(
                { error: 'Project ID is required' },
                { status: 400 }
            );
        }

        // Log received models for debugging
        logM.log(`[API] Received request - message: "${message.substring(0, 50)}...", models: ${currentModels?.length || 0}`);
        if (currentModels && currentModels.length > 0) {
            const modelDetails = currentModels.map((m: any) => `${m.name}(${m.properties?.length || 0})`).join(', ');
            logM.log(`[API] Model details: ${modelDetails}`);
        }

        // Initialize chat history for this project if it doesn't exist
        if (!chatHistories[projectId]) {
            chatHistories[projectId] = [];
        }

        // Store user message
        chatHistories[projectId].push({
            role: 'user',
            content: message,
        });

        // Initialize AI generator with optional modelConfig
        const aiGenerator = new DatabaseChatAgent({
            modelConfig: modelConfig as ModelConfig | undefined,
            executionConfig: {
                maxIterations: 10,
                enableNormalizationCheck: true,
                targetNormalForm: '3NF',
                autoFixNormalizationIssues: true,
                verboseLogging: false
            }
        });

        const shouldGenerateQueries = aiGenerator.shouldGenerateQueries(message);

        // Get recent history for context (last 5 exchanges = 10 messages)
        const recentHistory = chatHistories[projectId].slice(-10);

        let responseQueries: ExternalControllerQuery[] = [];
        let responseReply = "";
        let responseMode: "chat" | "builder" = "chat";
        let schemaQuality: {
            normalForm: '1NF' | '2NF' | '3NF' | 'BCNF';
            score: number;
            improvements: string[];
        } | undefined;

        // Track if task is complete for looping support
        let isComplete = false;

        // Check if this is a continuation message or requires schema work
        const isContinuation = message.toLowerCase().trim() === 'continue';
        const needsSchemaWork = shouldGenerateQueries || isContinuation;

        if (needsSchemaWork) {
            // Use processMessage for looping-aware response
            try {
                const result = await aiGenerator.processMessage({
                    userMessage: message,
                    currentModels: currentModels || [],
                    conversationHistory: recentHistory
                });

                responseReply = result.message;
                responseQueries = result.queries;
                responseMode = result.mode;
                schemaQuality = result.schemaQuality;
                isComplete = result.isComplete;

                // If no queries after filtering, analyze why
                if (!isComplete && responseQueries.length === 0) {
                    const analysis = aiGenerator.getSchemaAnalysis(currentModels || []);
                    
                    // Check if models need more properties (threshold: at least 3 properties per model)
                    const modelsWithFewProps = (currentModels || []).filter((m: { name: string; properties?: unknown[] }) => 
                        (m.properties?.length || 0) < 3
                    );
                    
                    // Calculate total properties
                    const totalProperties = (currentModels || []).reduce((sum: number, m: { properties?: unknown[] }) => 
                        sum + (m.properties?.length || 0), 0
                    );
                    
                    logM.log(`[API] Schema status: ${currentModels?.length || 0} models, ${totalProperties} total properties, score: ${analysis.summary.normalizationScore}`);
                    
                    if (modelsWithFewProps.length > 0 && totalProperties < (currentModels?.length || 0) * 4) {
                        // Models exist but need more properties
                        const modelNames = modelsWithFewProps.map((m: { name: string }) => m.name).join(', ');
                        logM.log(`[API] Models with few properties: ${modelNames}`);
                        
                        // Don't mark as complete - schema needs more work
                        schemaQuality = {
                            normalForm: analysis.summary.normalizationScore >= 80 ? '3NF' : '2NF',
                            score: Math.min(analysis.summary.normalizationScore, 70), // Cap score if models are incomplete
                            improvements: [`Add properties to: ${modelNames}`]
                        };
                        responseReply += `\n\n⚠️ Models ${modelNames} need more properties. Consider adding business fields using AddProperty.`;
                    } else if (analysis.summary.normalizationScore >= 70 && analysis.issues.length <= 3) {
                        // Schema is reasonably complete - check if we have enough properties
                        const avgPropsPerModel = totalProperties / Math.max((currentModels?.length || 1), 1);
                        
                        if (avgPropsPerModel >= 4) {
                            // Good enough - mark as complete
                            isComplete = true;
                            schemaQuality = {
                                normalForm: analysis.summary.normalizationScore >= 90 ? '3NF' : 
                                           analysis.summary.normalizationScore >= 70 ? '2NF' : '1NF',
                                score: analysis.summary.normalizationScore,
                                improvements: analysis.issues.slice(0, 3).map(i => i.suggestion)
                            };
                            responseReply = `✅ Schema design complete! Your database schema achieves ${analysis.summary.normalizationScore}/100 normalization score with ${analysis.summary.totalModels} models, ${totalProperties} properties, and ${analysis.summary.totalReferences} relationships.`;
                            
                            if (analysis.issues.length > 0) {
                                responseReply += `\n\n📝 Minor improvements (optional):\n${analysis.issues.slice(0, 3).map(i => `• ${i.suggestion}`).join('\n')}`;
                            }
                        }
                    }
                }

                // If not complete and has queries, add a hint for the frontend
                if (!isComplete && responseQueries.length > 0) {
                    responseReply += '\n\n💡 Execute these queries and send the updated models for further refinement.';
                }

            } catch (error) {
                logM.error('[API] Failed to process message:', error);
                
                // Fallback to legacy generateQueries
                try {
                    const { queries, reply, mode } = await aiGenerator.generateQueries(
                        message,
                        currentModels || [],
                        recentHistory
                    );
                    responseReply = reply;
                    responseQueries = queries;
                    responseMode = mode;

                    // Get schema analysis for quality info
                    const analysis = aiGenerator.getSchemaAnalysis(currentModels || []);
                    schemaQuality = {
                        normalForm: '3NF',
                        score: analysis.summary.normalizationScore,
                        improvements: analysis.issues.map(i => i.suggestion).slice(0, 5)
                    };
                } catch (fallbackError) {
                    logM.error('[API] Fallback also failed:', fallbackError);
                }
            }
        } else {
            // Generate conversational reply for questions
            try {
                responseReply = await aiGenerator.generateReply(message, currentModels || []);
                responseMode = "chat";
            } catch (error) {
                logM.error('[API] Failed to generate reply:', error);
                responseReply = "I'm here to help you design your data models with industry-grade 3NF normalization. What would you like to create or modify?";
            }
        }

        // Store assistant response with human-readable operation summary
        let operationSummary = responseReply;
        if (responseQueries.length > 0) {
            const ops = responseQueries.map((q: ExternalControllerQuery) => {
                const action = q.queryType || 'Unknown';
                const target = q.modelName || '';
                const prop = q.propertyName || (q.value as any)?.name || '';
                return `${action}: ${target}${prop ? '.' + prop : ''}`;
            }).join('\n');
            operationSummary = `EXECUTED OPERATIONS:\n${ops}`;
        }

        chatHistories[projectId].push({
            role: 'assistant',
            content: operationSummary,
        });

        logM.log("[API] Generated Response:", JSON.stringify({
            reply: responseReply,
            queriesCount: responseQueries.length,
            mode: responseMode,
            schemaQuality,
            isComplete
        }, null, 2));

        const response: {
            reply: string;
            queries: ExternalControllerQuery[];
            mode: "chat" | "builder";
            isComplete: boolean;
            requiresExecution: boolean;
            schemaQuality?: typeof schemaQuality;
            nextAction?: 'execute_queries' | 'continue' | 'done';
        } = {
            reply: responseReply,
            queries: responseQueries,
            mode: responseMode,
            isComplete,
            requiresExecution: responseQueries.length > 0 && !isComplete
        };

        if (schemaQuality) {
            response.schemaQuality = schemaQuality;
        }

        // Determine next action for frontend
        if (isComplete) {
            response.nextAction = 'done';
        } else if (responseQueries.length > 0) {
            response.nextAction = 'execute_queries';
        } else {
            response.nextAction = 'continue';
        }

        return NextResponse.json(response);

    } catch (error) {
        logM.error('[API] Chat error:', error);
        return NextResponse.json(
            {
                error: 'Failed to process message',
                details: error instanceof Error ? error.message : 'Unknown error'
            },
            { status: 500 }
        );
    }
}

// Optional: Clear history endpoint
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const projectId = searchParams.get('projectId');

        if (!projectId) {
            return NextResponse.json(
                { error: 'Project ID is required' },
                { status: 400 }
            );
        }

        delete chatHistories[projectId];

        return NextResponse.json({ success: true });
    } catch (error) {
        logM.error('[API] Error clearing history:', error);
        return NextResponse.json(
            { error: 'Failed to clear history' },
            { status: 500 }
        );
    }
}
