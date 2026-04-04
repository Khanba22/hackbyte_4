/**
 * Database Chat Agent
 * AI-powered agent for database schema design and modification
 * Implements looping mechanism for iterative schema design until task completion
 * Targets industry-grade 3NF normalized schemas
 */

import { ExternalControllerQuery } from "@/interfaces/contextInterfaces/ExternalControllerContext";
import { ModelInterface } from "@/interfaces";
import AIGenerator from "@/generators/coreGenerator/classes/AIGenerators/AiGenerator";
import { IntentAnalyzer } from "./IntentAnalyzer";
import { SchemaAnalyzer } from "./SchemaAnalyzer";
import { DatabaseAgentPromptBuilder } from "./DatabaseAgentPromptBuilder";
import { DatabaseAgentExecutionLoop } from "./DatabaseAgentExecutionLoop";

import {
    getEnhancedSystemPrompt,
    getEnhancedModelContextPrompt,
    getEnhancedGenerationInstructions,
} from "@/generators/coreGenerator/prompts/queryGeneratorPrompts";
import { validateQuery } from "@/utils/validation/queryValidator";
import { chatResponseSchema } from "./chatResponseSchema";
import { MessageContent } from "@/interfaces/codeGeneratorInterfaces/MessageContent";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import {
    DatabaseAgentExecutionConfig,
    DatabaseAgentExecutionResult,
    DatabaseAgentCallbacks,
    DatabaseAgentResponse,
    QueryExecutionResult,
    SYSTEM_AUTO_FIELDS
} from "./types";

interface ChatResponse {
    reply: string;
    queries: ExternalControllerQuery[];
    executionOrder?: string[];
    mode: "chat" | "builder";
}

interface QueryValidationResult {
    isValid: boolean;
    error?: string;
    query?: ExternalControllerQuery;
}

export interface DatabaseChatAgentConfig {
    modelConfig?: ModelConfig;
    executionConfig?: Partial<DatabaseAgentExecutionConfig>;
    enableVerboseLogging?: boolean;
}

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    metadata?: {
        action?: string;
        queryCount?: number;
        success?: boolean;
    };
}

export interface AgentChatRequest {
    userMessage: string;
    currentModels: ModelInterface[];
    conversationHistory?: { role: string; content: string }[];
}

export interface AgentChatResponse {
    success: boolean;
    message: string;
    queries: ExternalControllerQuery[];
    warnings: string[];
    errors: string[];
    suggestedFollowUps?: string[];
    isComplete: boolean;
    schemaQuality?: {
        normalForm: '1NF' | '2NF' | '3NF' | 'BCNF';
        score: number;
        improvements: string[];
    };
    mode: "chat" | "builder";
}

/**
 * Database Chat Agent
 * The main class for AI-powered database schema design assistance
 */
export class DatabaseChatAgent extends AIGenerator {
    private intentAnalyzer: IntentAnalyzer;
    private schemaAnalyzer: SchemaAnalyzer;
    private promptBuilder: DatabaseAgentPromptBuilder;
    private executionLoop: DatabaseAgentExecutionLoop;
    private conversationHistory: ChatMessage[] = [];

    constructor(config?: DatabaseChatAgentConfig) {
        // Initialize with the new prompt builder's system prompt
        const promptBuilder = new DatabaseAgentPromptBuilder();
        super(promptBuilder.buildSystemPrompt(), undefined, config?.modelConfig);

        this.intentAnalyzer = new IntentAnalyzer(config?.modelConfig);
        this.schemaAnalyzer = new SchemaAnalyzer();
        this.promptBuilder = promptBuilder;
        this.executionLoop = new DatabaseAgentExecutionLoop(config?.executionConfig);
    }

    /**
     * Process a single chat message and return response
     * This is the main entry point for single-turn interactions
     */
    async processMessage(request: AgentChatRequest): Promise<AgentChatResponse> {
        try {
            console.log("╔═══════════════════════════════════════════════════════════");
            console.log("║ [DatabaseChatAgent] PROCESSING MESSAGE");
            console.log("╠═══════════════════════════════════════════════════════════");
            console.log(`║ User Message: "${request.userMessage}"`);
            console.log(`║ Models Count: ${request.currentModels.length}`);
            
            // Log existing model names to help debug
            if (request.currentModels.length > 0) {
                const modelNames = request.currentModels.map(m => m.name).join(', ');
                console.log(`║ Existing Models: ${modelNames}`);
                
                // Log model details
                for (const model of request.currentModels) {
                    const propCount = model.properties?.length || 0;
                    const propNames = model.properties?.map(p => p?.name).filter(Boolean).join(', ') || 'none';
                    console.log(`║   - ${model.name}: ${propCount} properties [${propNames}]`);
                }
            } else {
                console.log("║ Existing Models: NONE (starting fresh)");
            }
            console.log("╚═══════════════════════════════════════════════════════════");

            // Analyze current schema
            const schemaContext = this.schemaAnalyzer.analyzeSchema(request.currentModels);
            
            console.log(`[Schema Analysis] Score: ${schemaContext.summary.normalizationScore}, Issues: ${schemaContext.issues.length}`);

            // Build prompt context
            const promptContext = {
                schemaContext,
                previousIterations: [],
                userRequest: request.userMessage,
                executionHistory: [],
                conversationHistory: request.conversationHistory
            };

            // Build prompts
            const userPrompt = this.promptBuilder.buildUserPrompt(promptContext);

            // Generate AI response
            const rawResponse = await this.generateText(userPrompt);

            // Parse response
            const agentResponse = this.parseAgentResponse(rawResponse);

            // Filter prohibited fields from queries
            let queries = agentResponse.action.queries || [];
            queries = this.filterProhibitedFields(queries);

            // Validate queries
            const validatedQueries = this.validateQueries(queries, request.currentModels);

            // Update conversation history
            this.conversationHistory.push({
                role: 'user',
                content: request.userMessage,
                timestamp: new Date()
            });

            this.conversationHistory.push({
                role: 'assistant',
                content: this.formatResponseForUser(agentResponse),
                timestamp: new Date(),
                metadata: {
                    action: agentResponse.action.type,
                    queryCount: validatedQueries.length,
                    success: agentResponse.success
                }
            });

            // Determine mode
            const mode = validatedQueries.length > 0 ? "builder" : "chat";

            return {
                success: agentResponse.success,
                message: this.formatResponseForUser(agentResponse),
                queries: validatedQueries,
                warnings: agentResponse.warnings || [],
                errors: agentResponse.errors || [],
                suggestedFollowUps: agentResponse.action.suggestedFollowUps,
                isComplete: agentResponse.action.type === 'task_complete',
                schemaQuality: agentResponse.action.schemaQuality,
                mode
            };

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            console.error("[DatabaseChatAgent] Error:", errorMessage);
            return {
                success: false,
                message: `Error processing request: ${errorMessage}`,
                queries: [],
                warnings: [],
                errors: [errorMessage],
                isComplete: false,
                mode: "chat"
            };
        }
    }

    /**
     * Execute a full agent loop with query execution
     * This handles multi-turn interactions until task completion
     */
    async executeFullLoop(
        userRequest: string,
        callbacks: DatabaseAgentCallbacks,
        conversationHistory?: { role: string; content: string }[]
    ): Promise<DatabaseAgentExecutionResult> {
        const generateAIResponse = async (systemPrompt: string, userPrompt: string): Promise<string> => {
            // Use the parent class generateText method
            return await this.generateText(userPrompt);
        };

        return await this.executionLoop.execute(
            userRequest,
            callbacks,
            generateAIResponse,
            conversationHistory
        );
    }

    /**
     * Generate queries based on user input and current model state
     * Incorporates all context, model state, and ordering rules
     * (Legacy method for backward compatibility)
     */
    async generateQueries(
        userPrompt: string,
        currentModels: ModelInterface[],
        conversationHistory: { role: string; content: string }[] = []
    ): Promise<{ queries: ExternalControllerQuery[]; reply: string; mode: "chat" | "builder" }> {
        try {
            console.log("╔═══════════════════════════════════════════════════════════");
            console.log("║ [DatabaseChatAgent] QUERY GENERATION (3NF FOCUSED)");
            console.log("╠═══════════════════════════════════════════════════════════");
            console.log(`║ User Prompt: "${userPrompt}"`);
            console.log(`║ Total Models Available: ${currentModels.length}`);
            console.log(`║ Conversation History: ${conversationHistory.length} messages`);
            console.log("╚═══════════════════════════════════════════════════════════");

            // LAYER 1: Intent Analysis
            const intentResult = await this.intentAnalyzer.analyze(userPrompt, currentModels, conversationHistory);

            // Filter models based on Layer 1 analysis
            let relevantModels: ModelInterface[];
            if (intentResult.needsFullContext) {
                relevantModels = currentModels;
                console.log("[DatabaseChatAgent] Layer 1: Passing ALL models (full context needed)");
            } else if (intentResult.relevantModels.length === 0) {
                relevantModels = currentModels;
                console.log("[DatabaseChatAgent] Layer 1: No specific models identified, passing full context");
            } else {
                relevantModels = currentModels.filter(m =>
                    m?.name && intentResult.relevantModels.some(name =>
                        name && name.toLowerCase() === m.name.toLowerCase()
                    )
                );
                console.log(`[DatabaseChatAgent] Layer 1: Filtered to ${relevantModels.length} models`);
            }

            // Analyze schema for 3NF compliance
            const schemaAnalysis = this.schemaAnalyzer.analyzeSchema(relevantModels);
            console.log(`[DatabaseChatAgent] Schema Score: ${schemaAnalysis.summary.normalizationScore}/100`);
            if (schemaAnalysis.issues.length > 0) {
                console.log(`[DatabaseChatAgent] Normalization Issues: ${schemaAnalysis.issues.length}`);
            }

            // LAYER 2: Query Generation with 3NF focus
            const historyContext = this.formatConversationHistory(conversationHistory);
            const modelContext = getEnhancedModelContextPrompt(relevantModels);
            const generationInstructions = getEnhancedGenerationInstructions(relevantModels);

            // Add 3NF-specific instructions
            const normalizationContext = this.buildNormalizationContext(schemaAnalysis);

            const fullPrompt = this.constructFullPrompt(
                userPrompt,
                modelContext,
                generationInstructions,
                historyContext,
                normalizationContext
            );

            // Create assistant context message
            const additionalMessages = [
                this.createAssistantContextMessage(currentModels),
            ];

            // Generate JSON response from AI
            console.log("[DatabaseChatAgent] Calling AI with 3NF-focused context...");
            const response = await super.generateJSONData(
                fullPrompt,
                chatResponseSchema,
                additionalMessages
            );

            console.log("[DatabaseChatAgent] Raw AI Response:", response);

            // Parse the response
            let parsedResponse: ChatResponse;
            try {
                parsedResponse = JSON.parse(response);

                // Handle double-encoded JSON
                if (parsedResponse.reply && typeof parsedResponse.reply === 'string') {
                    const trimmedReply = parsedResponse.reply.trim();
                    if (trimmedReply.startsWith('{') && trimmedReply.endsWith('}')) {
                        try {
                            const nestedJson = JSON.parse(trimmedReply);
                            if (nestedJson.reply && Array.isArray(nestedJson.queries)) {
                                console.warn("[DatabaseChatAgent] Detected double-encoded JSON. Fixing...");
                                parsedResponse = {
                                    ...parsedResponse,
                                    reply: nestedJson.reply,
                                    queries: nestedJson.queries.length > 0 ? nestedJson.queries : parsedResponse.queries,
                                    mode: nestedJson.mode || parsedResponse.mode
                                };
                            }
                        } catch (e) {
                            console.log("[DatabaseChatAgent] Reply looked like JSON but failed to parse.");
                        }
                    }
                }

            } catch (parseError) {
                console.error("[DatabaseChatAgent] JSON parsing failed:", parseError);
                throw new Error("AI response is not valid JSON");
            }

            // Validate response structure
            if (!parsedResponse.queries || !Array.isArray(parsedResponse.queries)) {
                console.error("[DatabaseChatAgent] Invalid response structure:", parsedResponse);
                throw new Error("AI response missing or invalid queries array");
            }

            console.log(`[DatabaseChatAgent] AI generated ${parsedResponse.queries.length} queries`);

            // Filter out prohibited fields (id, createdAt, updatedAt)
            parsedResponse.queries = this.filterProhibitedFields(parsedResponse.queries);
            console.log(`[DatabaseChatAgent] After filtering: ${parsedResponse.queries.length} queries`);

            // Validate each query
            const validationResults = parsedResponse.queries.map((query, index) =>
                this.validateQueryWithContext(query, index, currentModels)
            );

            // Filter valid queries
            const validatedQueries = validationResults
                .filter((result) => {
                    if (!result.isValid) {
                        console.warn(`[DatabaseChatAgent] Query invalid: ${result.error}`);
                        return false;
                    }
                    return true;
                })
                .map((result) => result.query as ExternalControllerQuery);

            console.log(`[DatabaseChatAgent] Successfully validated ${validatedQueries.length} queries`);

            // Verify query ordering
            this.verifyQueryOrdering(validatedQueries, currentModels);

            const finalMode = parsedResponse.mode || (validatedQueries.length > 0 ? "builder" : "chat");

            return { queries: validatedQueries, reply: parsedResponse.reply, mode: finalMode };
        } catch (error) {
            console.error("[DatabaseChatAgent] Error generating queries:", error);

            if (error instanceof SyntaxError) {
                console.error("[DatabaseChatAgent] JSON parsing failed. AI returned invalid JSON.");
            }

            throw new Error(
                `Failed to generate queries: ${error instanceof Error ? error.message : "Unknown error"
                }`
            );
        }
    }

    /**
     * Generate a conversational reply without executing queries
     */
    async generateReply(
        userPrompt: string,
        currentModels: ModelInterface[]
    ): Promise<string> {
        try {
            console.log("[DatabaseChatAgent] Generating conversational reply");

            const schemaAnalysis = this.schemaAnalyzer.analyzeSchema(currentModels);
            const modelContext = getEnhancedModelContextPrompt(currentModels);

            const contextualPrompt = `${userPrompt}\n\n${modelContext}\n\n` +
                `Schema Normalization Score: ${schemaAnalysis.summary.normalizationScore}/100\n\n` +
                `Provide a helpful and concise conversational response about the schema.`;

            const response = await this.generateText(contextualPrompt);
            console.log("[DatabaseChatAgent] Reply generated successfully");

            try {
                const parsed = JSON.parse(response);
                if (parsed.reply) {
                    return parsed.reply;
                }
            } catch (e) {
                // Response is likely plain text
            }

            return response;
        } catch (error) {
            console.error("[DatabaseChatAgent] Error generating reply:", error);
            throw new Error(
                `Failed to generate reply: ${error instanceof Error ? error.message : "Unknown error"
                }`
            );
        }
    }

    /**
     * Get schema analysis for current models
     */
    getSchemaAnalysis(models: ModelInterface[]) {
        return this.schemaAnalyzer.analyzeSchema(models);
    }

    /**
     * Clear conversation history
     */
    clearHistory(): void {
        this.conversationHistory = [];
    }

    /**
     * Get conversation history
     */
    getConversationHistory(): ChatMessage[] {
        return [...this.conversationHistory];
    }

    /**
     * Validate if a user prompt requires model modifications
     */
    shouldGenerateQueries(userPrompt: string): boolean {
        const ACTION_KEYWORDS = [
            "create", "add", "remove", "delete", "update", "edit",
            "change", "modify", "build", "generate", "make", "set",
            "design", "schema", "model", "table", "normalize"
        ];

        const lowerPrompt = userPrompt.toLowerCase();
        const shouldGenerate = ACTION_KEYWORDS.some((keyword) =>
            lowerPrompt.includes(keyword)
        );

        console.log(`[DatabaseChatAgent] shouldGenerateQueries: ${shouldGenerate}`);
        return shouldGenerate;
    }

    // ==================== PRIVATE METHODS ====================

    /**
     * Parse agent response from raw AI output
     */
    private parseAgentResponse(rawResponse: string): DatabaseAgentResponse {
        try {
            let jsonStr = rawResponse.trim();

            // Handle markdown code blocks
            const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1].trim();
            }

            const parsed = JSON.parse(jsonStr);

            if (!parsed.action) {
                // Legacy format - treat as generate_queries
                return {
                    success: true,
                    action: {
                        type: 'generate_queries',
                        queries: parsed.queries || [],
                        queryExplanation: parsed.reply
                    }
                };
            }

            return {
                success: true,
                action: parsed,
                thinking: parsed.thinking,
                warnings: parsed.warnings || []
            };

        } catch (error) {
            return {
                success: false,
                action: {
                    type: 'provide_recommendations',
                    recommendations: {
                        summary: 'Failed to parse AI response',
                        normalFormIssues: [],
                        suggestedChanges: []
                    }
                },
                errors: [`Parse error: ${error instanceof Error ? error.message : 'Unknown'}`]
            };
        }
    }

    /**
     * Filter out prohibited fields from queries
     */
    private filterProhibitedFields(queries: ExternalControllerQuery[]): ExternalControllerQuery[] {
        const prohibitedFields = SYSTEM_AUTO_FIELDS.autoAddedFields;

        return queries.map(query => {
            // Filter AddModel
            if (query.queryType === 'AddModel' && query.value && typeof query.value === 'object') {
                const modelValue = query.value as { name?: string; properties?: any[] };
                if (modelValue.properties) {
                    modelValue.properties = modelValue.properties.filter(
                        (p: any) => p?.name && !prohibitedFields.some(f => f.toLowerCase() === p.name.toLowerCase())
                    );
                }
            }

            // Filter BulkAddModels
            if (query.queryType === 'BulkAddModels' && query.models) {
                query.models = query.models.map((model: any) => ({
                    ...model,
                    properties: (model.properties || []).filter(
                        (p: any) => p?.name && !prohibitedFields.some(f => f.toLowerCase() === p.name.toLowerCase())
                    )
                }));
            }

            // Skip AddProperty for prohibited fields
            if (query.queryType === 'AddProperty') {
                const propName = query.propertyName?.toLowerCase();
                if (propName && prohibitedFields.some(f => f.toLowerCase() === propName)) {
                    console.warn(`[DatabaseChatAgent] Skipping prohibited field: ${query.propertyName}`);
                    return null;
                }
            }

            return query;
        }).filter(Boolean) as ExternalControllerQuery[];
    }

    /**
     * Validate queries and filter out duplicate model/property creations
     */
    private validateQueries(queries: ExternalControllerQuery[], models: ModelInterface[]): ExternalControllerQuery[] {
        // Build a map of existing models and their properties
        const existingModelNames = new Set(models.map(m => m.name.toLowerCase()));
        const existingProperties = new Map<string, Set<string>>();
        
        for (const model of models) {
            const modelKey = model.name.toLowerCase();
            const propNames = new Set(
                (model.properties || [])
                    .filter(p => p?.name)
                    .map(p => p.name.toLowerCase())
            );
            existingProperties.set(modelKey, propNames);
        }
        
        console.log(`[DatabaseChatAgent] Validating ${queries.length} queries against ${models.length} existing models`);
        console.log(`[DatabaseChatAgent] Existing models: ${Array.from(existingModelNames).join(', ') || 'none'}`);
        
        // Track what we're adding in this batch to prevent duplicates within the same request
        const addedModels = new Set<string>();
        const addedProperties = new Map<string, Set<string>>();
        
        return queries.filter((query, index) => {
            // Filter out AddModel for models that already exist
            if (query.queryType === 'AddModel') {
                const modelName = query.modelName?.toLowerCase();
                if (modelName && (existingModelNames.has(modelName) || addedModels.has(modelName))) {
                    console.warn(`[DatabaseChatAgent] Query ${index}: Skipping AddModel for existing model '${query.modelName}'`);
                    return false;
                }
                if (modelName) {
                    addedModels.add(modelName);
                }
            }
            
            // Filter out AddProperty for properties that already exist OR models that don't exist
            if (query.queryType === 'AddProperty') {
                const modelName = query.modelName?.toLowerCase();
                const propName = query.propertyName?.toLowerCase();
                
                if (modelName && propName) {
                    // Check if the model exists (either in existing models or being added in this batch)
                    const modelExists = existingModelNames.has(modelName) || addedModels.has(modelName);
                    if (!modelExists) {
                        console.warn(`[DatabaseChatAgent] Query ${index}: Skipping AddProperty '${query.propertyName}' - model '${query.modelName}' does not exist`);
                        return false;
                    }
                    
                    // Check if property already exists on the model
                    const modelProps = existingProperties.get(modelName);
                    if (modelProps && modelProps.has(propName)) {
                        console.warn(`[DatabaseChatAgent] Query ${index}: Skipping AddProperty '${query.propertyName}' - already exists on '${query.modelName}'`);
                        return false;
                    }
                    
                    // Check if we're already adding this property in this batch
                    const batchProps = addedProperties.get(modelName) || new Set<string>();
                    if (batchProps.has(propName)) {
                        console.warn(`[DatabaseChatAgent] Query ${index}: Skipping duplicate AddProperty '${query.propertyName}' in same batch`);
                        return false;
                    }
                    
                    // Track this property
                    batchProps.add(propName);
                    addedProperties.set(modelName, batchProps);
                }
            }
            
            // Filter out EditProperty/RemoveProperty for models that don't exist
            if (query.queryType === 'EditProperty' || query.queryType === 'RemoveProperty') {
                const modelName = query.modelName?.toLowerCase();
                if (modelName && !existingModelNames.has(modelName)) {
                    console.warn(`[DatabaseChatAgent] Query ${index}: Skipping ${query.queryType} - model '${query.modelName}' does not exist`);
                    return false;
                }
            }
            
            // Filter out RemoveModel for models that don't exist
            if (query.queryType === 'RemoveModel') {
                const modelName = query.modelName?.toLowerCase();
                if (modelName && !existingModelNames.has(modelName)) {
                    console.warn(`[DatabaseChatAgent] Query ${index}: Skipping RemoveModel - model '${query.modelName}' does not exist`);
                    return false;
                }
            }
            
            // Filter out BulkAddModels for models that already exist
            if (query.queryType === 'BulkAddModels' && query.models) {
                const filteredModels = query.models.filter((m: any) => {
                    const mName = m.name?.toLowerCase();
                    if (mName && (existingModelNames.has(mName) || addedModels.has(mName))) {
                        console.warn(`[DatabaseChatAgent] Skipping existing model '${m.name}' from BulkAddModels`);
                        return false;
                    }
                    if (mName) {
                        addedModels.add(mName);
                    }
                    return true;
                });
                
                // If all models already exist, skip the entire query
                if (filteredModels.length === 0) {
                    console.warn(`[DatabaseChatAgent] Query ${index}: All models in BulkAddModels already exist, skipping`);
                    return false;
                }
                
                // Update the query with filtered models
                query.models = filteredModels;
            }
            
            const result = this.validateQueryWithContext(query, index, models);
            if (!result.isValid) {
                console.warn(`[DatabaseChatAgent] Query ${index} invalid: ${result.error}`);
            }
            return result.isValid;
        });
    }

    /**
     * Build normalization context for the prompt
     */
    private buildNormalizationContext(analysis: ReturnType<SchemaAnalyzer['analyzeSchema']>): string {
        const lines: string[] = [];

        lines.push('\n## 🎯 NORMALIZATION ANALYSIS');
        lines.push(`Current Score: ${analysis.summary.normalizationScore}/100`);

        if (analysis.issues.length > 0) {
            lines.push('\n### Issues to Address:');
            for (const issue of analysis.issues.slice(0, 5)) {
                lines.push(`- [${issue.type}] ${issue.description}`);
                lines.push(`  Fix: ${issue.suggestion}`);
            }
        }

        if (analysis.metadata.hasUserModel && !analysis.metadata.userModelValid) {
            lines.push('\n### ⚠️ User Model Issues:');
            for (const issue of analysis.metadata.userModelIssues) {
                lines.push(`- ${issue}`);
            }
        }

        lines.push('\n### Remember:');
        lines.push('- DO NOT create id, createdAt, or updatedAt fields');
        lines.push('- For User model: use exactly "username", "password", "email"');
        lines.push('- Target 3NF - eliminate transitive dependencies');

        return lines.join('\n');
    }

    /**
     * Construct the full prompt
     */
    private constructFullPrompt(
        userPrompt: string,
        modelContext: string,
        generationInstructions: string,
        historyContext: string = "",
        normalizationContext: string = ""
    ): string {
        let prompt = userPrompt;

        if (historyContext) {
            prompt = `${historyContext}\n\n## Current Request\n${userPrompt}`;
        }

        return `${prompt}\n${modelContext}\n${normalizationContext}\n${generationInstructions}`;
    }

    /**
     * Format conversation history
     */
    private formatConversationHistory(
        history: { role: string; content: string }[]
    ): string {
        if (!history || history.length === 0) {
            return "";
        }

        const formattedHistory = history
            .map((msg) => {
                const role = msg.role === "user" ? "User" : "Assistant";
                const content = msg.content.length > 500
                    ? msg.content.substring(0, 500) + "..."
                    : msg.content;
                return `${role}: ${content}`;
            })
            .join("\n\n");

        return `## Recent Conversation History

⚠️ CRITICAL RULES:
- ONLY modify the model being discussed
- DO NOT add id, createdAt, or updatedAt fields
- For User model: use exactly "username", "password", "email"

---
${formattedHistory}
---`;
    }

    /**
     * Create assistant context message
     */
    private createAssistantContextMessage(
        currentModels: ModelInterface[]
    ): MessageContent {
        const modelNames = currentModels.map((m) => m.name);
        const totalProperties = currentModels.reduce(
            (sum, m) => sum + (m.properties?.length || 0),
            0
        );
        const referenceCount = currentModels.reduce(
            (sum, m) => sum + (m.properties?.filter((p) => p.reference).length || 0),
            0
        );

        const schemaAnalysis = this.schemaAnalyzer.analyzeSchema(currentModels);

        return {
            role: "model",
            parts: [
                {
                    text: `I understand my role as a Database Schema Architect focused on 3NF normalization. I will:

1. Generate queries targeting Third Normal Form (3NF)
2. NEVER create id, createdAt, or updatedAt fields (system auto-adds these)
3. For User model: use exactly "username", "password", "email"
4. Add proper indexes and unique constraints
5. Create proper foreign key references
6. Eliminate transitive dependencies
7. Return ONLY valid JSON in the specified format
8. Use 'mode': 'builder' when generating queries

Current system state:
- Total models: ${currentModels.length}
- Total properties: ${totalProperties}
- Reference relationships: ${referenceCount}
- Existing models: ${modelNames.length > 0 ? modelNames.join(", ") : "None"}
- Normalization Score: ${schemaAnalysis.summary.normalizationScore}/100
- Issues: ${schemaAnalysis.issues.length}

I'm ready to design industry-grade normalized schemas. What would you like to do?`,
                },
            ],
        };
    }

    /**
     * Validate a single query with context
     */
    private validateQueryWithContext(
        query: ExternalControllerQuery,
        index: number,
        currentModels: ModelInterface[]
    ): QueryValidationResult {
        const result = validateQuery(query, index);

        if (!result.isValid) {
            return result;
        }

        // Additional validation
        switch (query.queryType) {
            case "AddModel":
            case "RemoveModel":
                if (!query.modelName) {
                    return {
                        isValid: false,
                        error: `Query ${index}: ${query.queryType} missing modelName`,
                    };
                }
                break;

            case "AddProperty":
            case "RemoveProperty":
                if (!query.modelName || !query.propertyName) {
                    return {
                        isValid: false,
                        error: `Query ${index}: ${query.queryType} missing modelName or propertyName`,
                    };
                }
                break;

            case "EditProperty":
                if (!query.modelName || !query.propertyName) {
                    return {
                        isValid: false,
                        error: `Query ${index}: EditProperty missing modelName or propertyName`,
                    };
                }
                break;

            case "GetModel":
                if (!query.modelName) {
                    return {
                        isValid: false,
                        error: `Query ${index}: GetModel missing modelName`,
                    };
                }
                break;

            case "GetProperty":
                if (!query.modelName || !query.propertyName) {
                    return {
                        isValid: false,
                        error: `Query ${index}: GetProperty missing modelName or propertyName`,
                    };
                }
                break;
        }

        return result;
    }

    /**
     * Verify query ordering
     */
    private verifyQueryOrdering(
        queries: ExternalControllerQuery[],
        currentModels: ModelInterface[]
    ): void {
        const phases = {
            validation: ["GetModel", "GetProperty", "ListModels"],
            creation: ["BulkAddModels", "AddModel"],
            propertyCreation: ["AddProperty"],
            modification: ["EditProperty"],
            referenceModification: ["RemoveProperty"],
            cleanup: ["RemoveModel"],
        };

        let lastPhaseIndex = -1;
        const phaseOrder = [
            "validation",
            "creation",
            "propertyCreation",
            "modification",
            "referenceModification",
            "cleanup",
        ];

        queries.forEach((query, index) => {
            const phase = phaseOrder.find((p) =>
                phases[p as keyof typeof phases].includes(query.queryType as string)
            );

            if (phase) {
                const phaseIndex = phaseOrder.indexOf(phase);
                if (phaseIndex < lastPhaseIndex) {
                    console.warn(
                        `[DatabaseChatAgent] Query ${index} (${query.queryType}) appears out of order`
                    );
                }
                lastPhaseIndex = Math.max(lastPhaseIndex, phaseIndex);
            }
        });

        console.log("[DatabaseChatAgent] Query ordering verification complete");
    }

    /**
     * Format agent response for user display
     */
    private formatResponseForUser(response: DatabaseAgentResponse): string {
        const lines: string[] = [];

        switch (response.action.type) {
            case 'analyze_schema':
                lines.push('📊 Schema analysis completed.');
                break;

            case 'generate_queries':
                const queries = response.action.queries || [];
                lines.push(`🔧 Generated ${queries.length} schema modifications:`);
                if (response.action.queryExplanation) {
                    lines.push(response.action.queryExplanation);
                }
                if (response.action.normalizationChanges) {
                    lines.push('\n📐 Normalization improvements:');
                    for (const change of response.action.normalizationChanges) {
                        lines.push(`  ✓ ${change}`);
                    }
                }
                break;

            case 'request_clarification':
                lines.push(`❓ ${response.action.clarificationQuestion}`);
                if (response.action.suggestedOptions?.length) {
                    lines.push('Options:');
                    for (const opt of response.action.suggestedOptions) {
                        lines.push(`  - ${opt}`);
                    }
                }
                break;

            case 'provide_recommendations':
                const recs = response.action.recommendations;
                if (recs) {
                    lines.push(`📋 ${recs.summary}`);
                    if (recs.suggestedChanges?.length) {
                        lines.push('\nSuggested changes:');
                        for (const change of recs.suggestedChanges) {
                            lines.push(`  → ${change}`);
                        }
                    }
                }
                break;

            case 'task_complete':
                lines.push(`✅ ${response.action.completionSummary || 'Schema design completed!'}`);
                if (response.action.schemaQuality) {
                    lines.push(`\n📐 Schema Quality: ${response.action.schemaQuality.normalForm} (${response.action.schemaQuality.score}/100)`);
                }
                if (response.action.accomplishments?.length) {
                    lines.push('\nAccomplishments:');
                    for (const acc of response.action.accomplishments) {
                        lines.push(`  ✓ ${acc}`);
                    }
                }
                if (response.action.suggestedFollowUps?.length) {
                    lines.push('\nSuggested next steps:');
                    for (const followUp of response.action.suggestedFollowUps) {
                        lines.push(`  → ${followUp}`);
                    }
                }
                break;
        }

        if (response.warnings?.length) {
            lines.push('\n⚠️ Warnings:');
            for (const warning of response.warnings) {
                lines.push(`  - ${warning}`);
            }
        }

        if (response.errors?.length) {
            lines.push('\n❌ Errors:');
            for (const error of response.errors) {
                lines.push(`  - ${error}`);
            }
        }

        return lines.join('\n');
    }
}

// Export all types and components
export { SchemaAnalyzer } from './SchemaAnalyzer';
export { DatabaseAgentPromptBuilder } from './DatabaseAgentPromptBuilder';
export { DatabaseAgentExecutionLoop } from './DatabaseAgentExecutionLoop';
export * from './types';

export default DatabaseChatAgent;
