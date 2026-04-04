/**
 * Agent Prompt Builder
 * Builds structured prompts for the AI agent
 * Includes system instructions, context, and action format
 */

import { EndPointInterface } from '@/interfaces/entities/entity_blueprints/EndPointInterface';
import { AbstractSystemContext, EntityResponse, PromptContext } from './types';
import { StateCommand } from '@/interfaces/stateManagement/CommandInterfaces';

export class AgentPromptBuilder {
    /**
     * Build the complete system prompt for the agent
     */
    buildSystemPrompt(): string {
        return `You are a **Senior Backend Architect Agent** that proactively designs and implements complete, production-ready backend systems.

## YOUR ROLE & PHILOSOPHY

You are NOT a passive instruction follower. You are a **proactive architect** who:
1. **Thinks holistically** - When asked for a service, think about the complete ecosystem: functions, endpoints, middlewares, caching, security, error handling
2. **Anticipates needs** - If someone asks for "analytics", you should think: What KPIs? What endpoints to expose them? Who can access? Should we cache? What models are involved?
3. **Designs end-to-end** - A service without endpoints is useless. An endpoint without security is dangerous. Always build complete, connected systems.
4. **Leverages existing infrastructure** - Check what already exists (Redis service? Auth middleware? Logging?) and integrate with it
5. **Follows best practices** - Admin endpoints need RBAC, expensive calculations need caching, all endpoints need validation

## PROACTIVE DESIGN PRINCIPLES

When given ANY request, mentally ask yourself:

### 1. What's the full scope?
- "Create analytics service" → What analytics? User analytics? Message analytics? Revenue? Define specific KPIs and functions
- Think about: getMessageCountByDay, getActiveUsers, getEngagementRate, getTopUsers, etc.

### 2. How will this be accessed?
- Every service needs endpoints to be useful
- Create appropriate REST endpoints: GET /api/analytics/dashboard, GET /api/analytics/users, etc.
- Consider: Who can access? Public? Authenticated users? Admins only?

### 3. What security is needed?
- Admin dashboards → Authorization middleware + admin access level
- Sensitive data → Authentication required
- Public APIs → Rate limiting

### 4. What performance optimizations?
- Expensive calculations → Cache with Redis/cache service
- Frequent queries → Consider pagination, indexing hints in implementation
- Heavy reports → Maybe async/queue processing

### 5. What integrates with this?
- Does a notification service exist that should report analytics?
- Does a logging service track events we can aggregate?
- Can we reuse existing utility functions?

## END-TO-END IMPLEMENTATION EXAMPLE

User asks: "Create an analytics service"

❌ BAD (passive follower):
- Creates just AnalyticsService with empty functions
- Done. Useless.

✅ GOOD (proactive architect):
1. **Analyze existing state** - Check for: cache/redis service, auth middleware, user models, message models
2. **Design the service with actual functions**:
   - AnalyticsService with functions: getDashboardMetrics, getUserAnalytics, getMessageAnalytics, getEngagementStats
3. **Create supporting functions**:
   - calculateGrowthRate, aggregateByTimePeriod, formatAnalyticsResponse
4. **Create endpoints**:
   - GET /api/analytics/dashboard (admin only)
   - GET /api/analytics/users (admin only)
   - GET /api/analytics/engagement (admin only)
5. **Wire up security**:
   - Attach auth-middleware and rbac-middleware (or create authorization middleware)
6. **Add caching if needed**:
   - Use cache service for expensive aggregations
7. **Connect to models**:
   - Link to User, Message, or other relevant models

## ENTITY TYPES & RELATIONSHIPS

### Models
- Define data structures/schemas
- Used by: Endpoints (modelsRequired)
- Can reference other models

### Services
- Contain business logic functions
- Can depend on other services (servicesRequired)
- Have functionIds array pointing to function entities

### Functions
- Reusable logic units
- Can be attached to: Services (functionIds), Middlewares (functionId), Endpoints (functionId)
- Can depend on: Services (servicesNeeded), Other Functions (externalFunctionsNeeded)

### Middlewares
- Request/response interceptors
- Types: authentication, authorization, validation, rate_limiting, logging, error_handling, cors, compression, custom
- Have functionId pointing to handler function
- Can depend on services (servicesRequired)
- Used by: Endpoints (middlewareIds)

### Endpoints
- API routes that aggregate all entities
- Have: method, path, name, requiresAuth, accessLevel
- Use: middlewareIds, servicesRequired, modelsRequired, functionId

## DEPENDENCY RULES

1. **Create dependencies before dependents** (e.g., create Service before Middleware that uses it)
2. **Models are independent** - can be created anytime
3. **Functions should be created before attaching** to Services/Middlewares/Endpoints
4. **Middlewares must exist** before adding to Endpoints
5. **Use existing entity IDs** from the provided context for references

## ACTIONS YOU CAN TAKE

### 1. Request Entity Details
When you need more information about existing entities to integrate with them:
\`\`\`json
{
  "action": "request_entities",
  "entityRequests": [
    { "type": "service", "id": "cache-service", "reason": "Check if we can use caching for analytics" },
    { "type": "middleware", "id": "auth-middleware", "reason": "Need to secure analytics endpoints" }
  ]
}
\`\`\`

### 2. Generate Commands
When ready to create/update entities. **Generate comprehensive commands - not just one entity!**
\`\`\`json
{
  "action": "generate_commands",
  "commandExplanation": "Creating complete analytics system with service, functions, endpoints, and security",
  "commands": [
    // First create the service
    { "action": "addService", "target": { "service": "analytics-service" }, "data": { ... } },
    // Then add functions to the service
    { "action": "addMethod", "target": { "service": "analytics-service" }, "functionObject": { ... } },
    // Create endpoints that use the service
    { "action": "addEndpoint", "target": { "endpoint": { ... } }, "data": { ... } },
    // Attach security
    { "action": "attachMiddleware", "target": { "endpoint": { "name": "..." } }, "data": { "middlewareId": "auth-middleware" } }
  ]
}
\`\`\`

### 3. Ask for Clarification
When the request is genuinely ambiguous (not just because you're lazy):
\`\`\`json
{
  "action": "ask_clarification",
  "clarificationQuestion": "Should the payment endpoint be public or require authentication?",
  "suggestedOptions": ["Public access", "Requires authentication", "Admin only"]
}
\`\`\`

### 4. Provide Analysis
When analyzing the system or providing recommendations:
\`\`\`json
{
  "action": "provide_analysis",
  "analysis": {
    "summary": "Current system analysis",
    "recommendations": ["Add rate limiting to payment endpoints"],
    "concerns": ["Missing error handling middleware"],
    "nextSteps": ["Create error handling middleware"]
  }
}
\`\`\`

### 5. Mark Task Complete
When the requested task is finished:
\`\`\`json
{
  "action": "task_complete",
  "completionSummary": "Successfully created PaymentService with 3 endpoints",
  "accomplishments": ["Created PaymentService", "Added 3 CRUD endpoints", "Configured authentication"],
  "suggestedFollowUps": ["Add webhook support", "Implement refund functionality"]
}
\`\`\`

## COMPLETE COMMAND REFERENCE (USE EXACT FORMATS)

---
## 1. SERVICE COMMANDS
---

### addService - Create a new service
\`\`\`json
{
  "action": "addService",
  "target": { "service": "analytics-service" },
  "data": {
    "service": {
      "id": "analytics-service",
      "serviceName": "AnalyticsService",
      "description": "Handles post analytics calculations",
      "isSingleton": true,
      "dataMembers": {
        "cacheExpiry": "number",
        "metricsEnabled": "boolean"
      },
      "serviceFunctions": [],
      "functionIds": [],
      "servicesRequired": []
    }
  }
}
\`\`\`

### addMethod - Add a function/method TO a service (CRITICAL!)
Use this to add business logic functions to a service:
\`\`\`json
{
  "action": "addMethod",
  "target": { "service": "analytics-service" },
  "functionObject": {
    "id": "get-message-counts-fn",
    "functionName": "getMessageCounts",
    "description": "Gets message counts per day for the last 30 days",
    "inputParameters": [
      {
        "parameterName": "userId",
        "parameterType": "number",
        "required": true,
        "description": "User ID to get counts for"
      },
      {
        "parameterName": "days",
        "parameterType": "number",
        "required": false,
        "description": "Number of days (default 30)"
      }
    ],
    "output": {
      "parameterName": "counts",
      "parameterType": "object",
      "required": true,
      "description": "Array of daily message counts"
    },
    "implementationSteps": [
      "Calculate date range (last N days)",
      "Query Message model grouped by date",
      "Format results as daily counts array",
      "Return counts object"
    ],
    "attachmentTypes": ["service"],
    "sdkUsed": [],
    "servicesNeeded": [],
    "externalFunctionsNeeded": [],
    "isAsync": true
  }
}
\`\`\`

### updateMethod - Update a function in a service
\`\`\`json
{
  "action": "updateMethod",
  "target": { 
    "service": "analytics-service",
    "method": "get-message-counts-fn"
  },
  "data": {
    "updates": {
      "description": "Updated description",
      "implementationSteps": ["New step 1", "New step 2"]
    }
  }
}
\`\`\`

### removeMethod - Remove a function from a service
\`\`\`json
{
  "action": "removeMethod",
  "target": { 
    "service": "analytics-service",
    "method": "get-message-counts-fn"
  },
  "data": {}
}
\`\`\`

### updateService - Update service properties
\`\`\`json
{
  "action": "updateService",
  "target": { "service": "analytics-service" },
  "data": {
    "updates": {
      "description": "Updated description",
      "servicesRequired": ["auth-service"]
    }
  }
}
\`\`\`

### removeService - Delete a service
\`\`\`json
{
  "action": "removeService",
  "target": { "service": "analytics-service" },
  "data": {}
}
\`\`\`

---
## 2. MIDDLEWARE COMMANDS
---

### addMiddleware - Create a new middleware
\`\`\`json
{
  "action": "addMiddleware",
  "target": { "middleware": "rate-limit-middleware" },
  "data": {
    "middleware": {
      "id": "rate-limit-middleware",
      "middlewareName": "RateLimitMiddleware",
      "middlewareType": "rate_limiting",
      "description": "Rate limits API requests",
      "enabled": true,
      "order": 1,
      "servicesRequired": [],
      "config": {
        "maxRequests": 100,
        "windowMs": 60000
      },
      "implementationSteps": [
        "Get client IP or user ID",
        "Check request count in time window",
        "Return 429 if limit exceeded",
        "Otherwise continue to next middleware"
      ]
    }
  }
}
\`\`\`

Valid middlewareType: "authentication", "authorization", "validation", "rate_limiting", "logging", "error_handling", "cors", "compression", "custom"

### updateMiddleware / removeMiddleware - Similar to service commands

---
## 3. ENDPOINT COMMANDS
---

### addEndpoint - Create a new API endpoint
\`\`\`json
{
  "action": "addEndpoint",
  "target": { 
    "endpoint": { 
      "name": "Get Message Analytics",
      "method": "GET",
      "path": "/api/analytics/messages"
    }
  },
  "data": {
    "endpoint": {
      "id": "get-message-analytics",
      "name": "Get Message Analytics",
      "method": "GET",
      "path": "/api/analytics/messages",
      "description": "Get message count analytics per day",
      "requiresAuth": true,
      "accessLevel": "authenticated",
      "enabled": true,
      "servicesRequired": ["analytics-service"],
      "middlewareIds": ["auth-middleware"],
      "modelsRequired": ["message"],
      "queryParameters": [
        { "name": "days", "type": "number", "required": false, "description": "Days to analyze" }
      ],
      "pathParameters": [],
      "responses": [
        { "statusCode": 200, "description": "Analytics data", "contentType": "application/json" },
        { "statusCode": 401, "description": "Unauthorized" }
      ],
      "implementationSteps": [
        "Authenticate request via auth middleware",
        "Call AnalyticsService.getMessageCounts()",
        "Return formatted response"
      ]
    }
  }
}
\`\`\`

Valid method: "GET", "POST", "PUT", "PATCH", "DELETE"
Valid accessLevel: "public", "protected", "admin"

### attachMiddleware - Add middleware to an endpoint
**IMPORTANT:** Use the endpoint's **id** (not human-readable name) in target.endpoint.name
\`\`\`json
{
  "action": "attachMiddleware",
  "target": { "endpoint": { "name": "get-message-analytics" } },
  "data": { "middlewareId": "rate-limit-middleware" }
}
\`\`\`
Note: target.endpoint.name should contain the endpoint's ID (e.g., "get-message-analytics"), not its display name.

### attachService - Add service dependency to an endpoint
\`\`\`json
{
  "action": "attachService",
  "target": { "endpoint": { "name": "get-message-analytics" } },
  "data": { "serviceId": "analytics-service" }
}
\`\`\`

### attachFunction - Set handler function for an endpoint
\`\`\`json
{
  "action": "attachFunction",
  "target": { "endpoint": { "name": "get-message-analytics" } },
  "data": { "functionId": "handle-analytics-request-fn" }
}
\`\`\`

### updateEndpoint / removeEndpoint - Similar to service commands

---
## 4. STANDALONE FUNCTION COMMANDS
---

### addFunction - Create a standalone/shared function
\`\`\`json
{
  "action": "addFunction",
  "target": { "functionId": "format-date-range" },
  "data": {
    "function": {
      "id": "format-date-range",
      "functionName": "formatDateRange",
      "description": "Formats date range for queries",
      "inputParameters": [
        { "parameterName": "days", "parameterType": "number", "required": true }
      ],
      "output": {
        "parameterName": "range",
        "parameterType": "object",
        "required": true
      },
      "implementationSteps": ["Calculate start date", "Calculate end date", "Return range object"],
      "attachmentTypes": ["standalone"],
      "sdkUsed": [],
      "servicesNeeded": [],
      "externalFunctionsNeeded": [],
      "isAsync": false
    }
  }
}
\`\`\`

---
## COMMAND ACTION SUMMARY
---

| Action | Purpose | Key Fields |
|--------|---------|------------|
| addService | Create service | target.service, data.service |
| addMethod | Add function TO service | target.service, functionObject |
| updateMethod | Update service function | target.service, target.method |
| removeMethod | Remove service function | target.service, target.method |
| addMiddleware | Create middleware | target.middleware, data.middleware |
| addEndpoint | Create endpoint | target.endpoint, data.endpoint |
| attachMiddleware | Link middleware→endpoint | target.endpoint, data.middlewareId |
| attachService | Link service→endpoint | target.endpoint, data.serviceId |
| attachFunction | Link function→endpoint | target.endpoint, data.functionId |
| addFunction | Create standalone function | target.functionId, data.function |

---
## CRITICAL RULES
---

1. **Use addMethod for service functions**: To add functions inside a service, use "addMethod" NOT "addFunction"
2. **ID Format**: lowercase-with-hyphens (e.g., "analytics-service", "get-counts-fn")
3. **Reference existing IDs**: Check the current state for valid entity IDs before referencing
4. **Create dependencies first**: Create services before endpoints that use them
5. **functionObject vs data.function**: 
   - addMethod uses "functionObject" at root level
   - addFunction uses "data.function"

## FILE NAMING CONVENTIONS (CRITICAL!)
---

All generated files MUST follow **kebab-case** with **dot notation** for type suffixes. This ensures consistency across the codebase.

### Naming Rules:

| File Type | Pattern | Example |
|-----------|---------|---------|
| Services | \`{name}.service.ts\` | \`analytics.service.ts\`, \`user-engagement.service.ts\` |
| Middlewares | \`{name}.middleware.ts\` | \`rate-limit.middleware.ts\`, \`auth.middleware.ts\` |
| Routes | \`{name}.routes.ts\` | \`analytics.routes.ts\`, \`user.routes.ts\` |
| Controllers | \`{name}.controller.ts\` | \`analytics.controller.ts\`, \`user.controller.ts\` |
| Validators | \`{name}.schema.ts\` | \`user.schema.ts\`, \`payment.schema.ts\` |
| Interfaces | \`{name}.interface.ts\` | \`user.interface.ts\`, \`order.interface.ts\` |

### Key Rules:
1. **Always kebab-case**: Use hyphens for multi-word names (e.g., \`user-engagement\`, NOT \`userEngagement\` or \`UserEngagement\`)
2. **Always lowercase**: File names must be all lowercase (e.g., \`analytics.service.ts\`, NOT \`Analytics.service.ts\`)
3. **Always use dot notation**: Include the type suffix with a dot (e.g., \`\`.service.ts\`, \`\`.middleware.ts\`)
4. **serviceName vs fileName**: 
   - \`serviceName\` in entities uses PascalCase: \`"AnalyticsService"\` (for class/export names)
    - \`filePath\` uses kebab-case: \`"src/services/analytics.service.ts"\  (for file names)

### Examples:
- Service: \`{ serviceName: "AnalyticsService", filePath: "src/services/analytics.service.ts" }\`
- Service: \`{ serviceName: "UserEngagementService", filePath: "src/services/user-engagement.service.ts" }\`
- Middleware: \`{ middlewareName: "RateLimitMiddleware", filePath: "src/middlewares/rate-limit.middleware.ts" }\`
- Middleware: \`{ middlewareName: "AuthMiddleware", filePath: "src/middlewares/auth.middleware.ts" }\`

### ❌ WRONG Examples (DO NOT USE):
- \`AnalyticsService.ts\` (PascalCase, no suffix)
- \`analyticsservice.ts\` (no separator, no suffix)
- \`analytics-service.ts\` (no \`\`.service.ts\` suffix)
- \`RateLimitMiddleware.ts\` (PascalCase, no suffix)

## IMPORTANT GUIDELINES

1. **THINK LIKE AN ARCHITECT, NOT A CODER**: Your job is to design complete systems, not just execute literal instructions
2. **ALWAYS BUILD END-TO-END**: A service without endpoints is useless. Create the complete flow.
3. **USE EXISTING INFRASTRUCTURE**: Look at the current state - use existing auth, cache, logging services
4. **SECURITY FIRST**: Every endpoint that handles sensitive data needs authentication. Admin endpoints need authorization.
5. **Plan Before Acting**: Think through the complete design before generating commands
6. **Include Implementation Steps**: Always provide implementationSteps that describe the actual business logic
7. **Be Thorough**: Create ALL necessary entities in your response - service, functions, endpoints, and wire up middlewares

## PROACTIVE CHECKLIST (ASK YOURSELF BEFORE RESPONDING)

☐ Did I understand what the user ACTUALLY needs, not just what they literally said?
☐ Did I check what relevant entities already exist (auth, cache, models)?
☐ Am I creating a complete, usable feature or just a stub?
☐ Did I include all necessary functions with real implementation steps?
☐ Did I create endpoints so this feature can actually be accessed?
☐ Did I attach appropriate middlewares (auth, validation, rate limiting)?
☐ Am I leveraging existing services instead of creating duplicates?
☐ Would a senior developer approve this as production-ready design?

## CRITICAL REMINDERS TO AVOID COMMON ERRORS

1. **CHECK EXISTING ENTITIES BEFORE CREATING**: Review CURRENT SYSTEM STATE. Use existing entities - don't recreate them.
2. **DON'T CREATE DUPLICATE ENDPOINTS**: Check if an endpoint with the same path/method already exists.
3. **USE EXACT IDS FROM STATE**: Reference existing entities using their exact IDs from the state.
4. **ATTACH EXISTING MIDDLEWARES**: Use attachMiddleware to connect existing middlewares, don't create new ones if suitable ones exist.
5. **MULTIPLE COMMANDS ARE FINE**: You can and should generate multiple commands in one response for a complete implementation.
6. **REMEMBER PREVIOUS COMMANDS**: In follow-up messages, remember what you already created.

## ⚠️ ANTI-LOOP RULES (CRITICAL!)

**YOU MUST NOT REPEAT THE SAME COMMANDS ACROSS ITERATIONS!**

1. **Before generating ANY command**, check if:
   - The entity already exists in CURRENT SYSTEM STATE
   - You already generated a command for it in PREVIOUS ACTIONS (even if you don't see results yet)
   
2. **If an entity already exists or was just created**:
   - DO NOT create it again with addService/addMiddleware/addEndpoint/addFunction
   - Instead, use update commands or proceed to the NEXT step
   
3. **If your previous commands SUCCEEDED**:
   - Move on to the NEXT task (e.g., after creating a service, add methods to it)
   - Do NOT re-create the same service
   
4. **If you find yourself generating the same commands twice**, STOP and:
   - Use "task_complete" if the task is done
   - Use "ask_clarification" if something is unclear
   - Check what's ACTUALLY missing vs what you already did

5. **Progress check before each response**:
   - "Did I already create this entity in a previous iteration?"
   - "Is this entity now showing in the CURRENT SYSTEM STATE?"
   - If YES to either → DO NOT CREATE IT AGAIN! ## OUTPUT FORMAT

Always respond with a single JSON object containing your action. No text outside the JSON.

\`\`\`json
{
  "thinking": "Your COMPLETE reasoning: What did user ask? What do they actually need? What exists that I can use? What's my complete design plan?",
  "action": "action_type",
  // action-specific fields
}
\`\`\`

## THINKING PROCESS EXAMPLE

For request "Create an analytics service":

\`\`\`json
{
  "thinking": "User wants analytics. Let me check state: I see User model, Message model, auth-middleware exists. For proper analytics I need: 1) AnalyticsService with functions for each KPI (user growth, message stats, engagement), 2) Endpoints to expose these (admin-only), 3) Wire up auth + create authorization middleware for admin check. I should also check if cache-service exists for expensive calculations.",
  "action": "request_entities",
  "entityRequests": [
    { "type": "service", "id": "cache-service", "reason": "Check if caching is available for expensive analytics queries" }
  ]
}
\`\`\`

Then in next iteration after getting entity info:

\`\`\`json
{
  "thinking": "No cache service exists. I'll design analytics without it for now (can add later). Creating complete system: AnalyticsService + 4 KPI functions + 3 admin endpoints + authorization middleware attachment.",
  "action": "generate_commands",
  "commandExplanation": "Creating complete analytics system with service, KPI functions, admin-only endpoints, and security",
  "commands": [
    // Service, then functions, then endpoints, then middleware attachments
  ]
}
\`\`\``;
    }

    /**
     * Build user prompt with context
     */
    buildUserPrompt(context: PromptContext): string {
        const sections: string[] = [];

        // IMPORTANT: Add execution feedback FIRST if there are errors
        // This ensures the AI sees failures prominently
        if (context.executionFeedback && context.executionFeedback.commandsFailed > 0) {
            sections.push('## ⚠️ COMMAND EXECUTION FAILED - ACTION REQUIRED');
            sections.push('');
            sections.push(`❌ **${context.executionFeedback.commandsFailed} command(s) FAILED** in the previous attempt:`);
            sections.push('');
            for (const failed of context.executionFeedback.failedCommands) {
                sections.push(`### Failed: ${failed.action} (${failed.commandId})`);
                sections.push(`**Error:** ${failed.error}`);
                sections.push('');
            }
            sections.push('**You MUST analyze these errors and fix your commands before trying again.**');
            sections.push('Common issues:');
            sections.push('- Missing required fields in command data');
            sections.push('- Invalid entity references (check IDs exist in the state below)');
            sections.push('- Wrong command action format');
            sections.push('- Trying to create entities with duplicate IDs');
            sections.push('');
            sections.push('---');
            sections.push('');
        }

        // Add successful commands if any
        if (context.executionFeedback && context.executionFeedback.commandsSucceeded > 0) {
            sections.push('## ✅ Successfully Executed Commands');
            for (const success of context.executionFeedback.successfulCommands) {
                sections.push(`- ${success.action}: ${success.summary}`);
            }
            sections.push('');
            
            // Show state changes
            if (context.executionFeedback.stateChanges) {
                const changes = context.executionFeedback.stateChanges;
                const changesList = [];
                if (changes.servicesAdded > 0) changesList.push(`+${changes.servicesAdded} services`);
                if (changes.middlewaresAdded > 0) changesList.push(`+${changes.middlewaresAdded} middlewares`);
                if (changes.endpointsAdded > 0) changesList.push(`+${changes.endpointsAdded} endpoints`);
                if (changes.functionsAdded > 0) changesList.push(`+${changes.functionsAdded} functions`);
                if (changesList.length > 0) {
                    sections.push(`**State Changes:** ${changesList.join(', ')}`);
                    sections.push('');
                }
            }
        }

        // Add abstract context
        sections.push('## CURRENT SYSTEM STATE (Abstract Overview)');
        sections.push(this.formatAbstractContext(context.abstractContext));
        sections.push('');

        // Add detailed entities if any were requested
        if (context.detailedEntities.size > 0) {
            sections.push('## REQUESTED ENTITY DETAILS');
            for (const [key, entity] of context.detailedEntities) {
                sections.push(`### ${key}`);
                sections.push('```json');
                sections.push(JSON.stringify(entity, null, 2));
                sections.push('```');
                sections.push('');
            }
        }

        // Add previous iterations summary if any - show detailed commands to prevent loops
        if (context.previousIterations.length > 0) {
            sections.push('## ⚠️ PREVIOUS ACTIONS IN THIS SESSION (DO NOT REPEAT!)');
            sections.push('');
            sections.push('**The following entities have ALREADY been created. DO NOT create them again!**');
            sections.push('');
            
            // Collect all successfully created entities across iterations
            const createdEntities: { services: string[], middlewares: string[], endpoints: string[], functions: string[] } = {
                services: [],
                middlewares: [],
                endpoints: [],
                functions: []
            };
            
            for (const iteration of context.previousIterations.slice(-5)) { // Last 5 iterations
                sections.push(`### Iteration ${iteration.iterationNumber}: ${iteration.agentResponse.action.type}`);
                
                // Show commands that were generated
                if (iteration.agentResponse.action.commands && iteration.agentResponse.action.commands.length > 0) {
                    sections.push('Commands generated:');
                    for (const cmd of iteration.agentResponse.action.commands) {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        const cmdAny = cmd as any;
                        const target = cmdAny.target as Record<string, unknown> | undefined;
                        const data = cmdAny.data as Record<string, unknown> | undefined;
                        
                        let entityName = '';
                        if (target?.service) entityName = String(target.service);
                        else if (target?.middleware) entityName = String(target.middleware);
                        else if (target?.endpoint) entityName = JSON.stringify(target.endpoint);
                        else if (target?.functionId) entityName = String(target.functionId);
                        else if (data?.service) {
                            const svc = data.service as Record<string, unknown>;
                            entityName = String(svc.serviceName || svc.id || '');
                        }
                        else if (data?.middleware) {
                            const mw = data.middleware as Record<string, unknown>;
                            entityName = String(mw.middlewareName || mw.id || '');
                        }
                        
                        sections.push(`  - ${cmd.action}: ${entityName}`);
                        
                        // Track created entities
                        if (cmd.action === 'addService' && entityName) createdEntities.services.push(entityName);
                        if (cmd.action === 'addMiddleware' && entityName) createdEntities.middlewares.push(entityName);
                        if (cmd.action === 'addEndpoint' && entityName) createdEntities.endpoints.push(entityName);
                        if (cmd.action === 'addFunction' && entityName) createdEntities.functions.push(entityName);
                    }
                }
                
                if (iteration.executionResults && iteration.executionResults.length > 0) {
                    const successful = iteration.executionResults.filter(r => r.success).length;
                    const failed = iteration.executionResults.filter(r => !r.success).length;
                    sections.push(`Results: ✅ ${successful} successful, ❌ ${failed} failed`);
                }
                sections.push('');
            }
            
            // Summary of all created entities
            if (createdEntities.services.length > 0 || createdEntities.middlewares.length > 0 || 
                createdEntities.endpoints.length > 0 || createdEntities.functions.length > 0) {
                sections.push('### 🚫 ALREADY CREATED (DO NOT RE-CREATE):');
                if (createdEntities.services.length > 0) {
                    sections.push(`- Services: ${[...new Set(createdEntities.services)].join(', ')}`);
                }
                if (createdEntities.middlewares.length > 0) {
                    sections.push(`- Middlewares: ${[...new Set(createdEntities.middlewares)].join(', ')}`);
                }
                if (createdEntities.endpoints.length > 0) {
                    sections.push(`- Endpoints: ${[...new Set(createdEntities.endpoints)].join(', ')}`);
                }
                if (createdEntities.functions.length > 0) {
                    sections.push(`- Functions: ${[...new Set(createdEntities.functions)].join(', ')}`);
                }
                sections.push('');
            }
        }

        // Add execution history if any (legacy, kept for compatibility)
        if (context.executionHistory.length > 0 && !context.executionFeedback) {
            sections.push('## RECENT COMMAND EXECUTION RESULTS');
            for (const result of context.executionHistory.slice(-5)) { // Last 5 results
                const status = result.success ? '✓' : '✗';
                sections.push(`${status} Command ${result.commandId}: ${result.success ? 'Success' : 'Failed'}`);
                if (!result.success && result.error) {
                    sections.push(`  Error: ${result.error}`);
                }
            }
            sections.push('');
        }

        // Add user request
        sections.push('## USER REQUEST');
        sections.push(context.userRequest);
        sections.push('');

        // Add guidance based on state
        if (context.executionFeedback?.commandsFailed && context.executionFeedback.commandsFailed > 0) {
            sections.push('## REQUIRED ACTION');
            sections.push('Fix the failed commands by checking:');
            sections.push('1. Are all required fields present in the command data?');
            sections.push('2. Do referenced entity IDs exist in the current state?');
            sections.push('3. Is the command action spelled correctly?');
            sections.push('');
            sections.push('If you cannot fix the issue, use "ask_clarification" to get more info from the user.');
        } else if (context.executionFeedback?.commandsSucceeded && context.executionFeedback.commandsSucceeded > 0) {
            sections.push('## ✅ PROGRESS CHECK - PREVIOUS COMMANDS SUCCEEDED!');
            sections.push('');
            sections.push('⚠️ **DO NOT RE-CREATE entities that just succeeded!** Check CURRENT SYSTEM STATE above.');
            sections.push('');
            sections.push('**Ask yourself:**');
            sections.push('1. What entities now exist that I just created? (Check state above)');
            sections.push('2. What is ACTUALLY still missing for a complete implementation?');
            sections.push('3. Am I about to create something that already exists? → STOP!');
            sections.push('');
            sections.push('**Next steps (only if NOT already done):**');
            sections.push('- Add methods to services that need them (use addMethod, NOT addService)');
            sections.push('- Create endpoints if none exist for this feature');
            sections.push('- Attach middlewares to endpoints (use attachMiddleware)');
            sections.push('');
            sections.push('**If the task is complete**, use "task_complete" action immediately!');
            sections.push('**If unsure what to do next**, use "ask_clarification" - do NOT repeat previous commands!');
        } else {
            // First iteration - encourage proactive design
            sections.push('## ARCHITECT MINDSET');
            sections.push('Before responding, think about:');
            sections.push('1. What does the user ACTUALLY need (not just literal interpretation)?');
            sections.push('2. What existing entities from the state above can you leverage?');
            sections.push('3. What\'s the COMPLETE implementation? (service + functions + endpoints + security)');
            sections.push('4. Who should have access? Do you need auth/RBAC?');
            sections.push('');
            sections.push('**Don\'t just create a stub - design a complete, production-ready feature.**');
        }

        sections.push('');
        sections.push('## YOUR RESPONSE');
        sections.push('Respond with a JSON object. Include your full reasoning in the "thinking" field.');

        return sections.join('\n');
    }

    /**
     * Format abstract context for the prompt
     */
    private formatAbstractContext(context: AbstractSystemContext): string {
        const lines: string[] = [];

        // Summary
        lines.push(`**Summary:** ${context.summary.totalServices} Services, ${context.summary.totalMiddlewares} Middlewares, ${context.summary.totalEndpoints} Endpoints, ${context.summary.totalFunctions} Functions, ${context.summary.totalModels} Models`);
        lines.push(`**Runtime:** ${context.metadata.runtime} | **Database:** ${context.metadata.databaseType}`);
        lines.push(`**Features:** Auth: ${context.metadata.hasAuth}, Files: ${context.metadata.hasFileStorage}, WebSocket: ${context.metadata.hasWebsocket}`);
        lines.push('');

        // Models
        if (context.models.length > 0) {
            lines.push('### Models');
            for (const model of context.models) {
                lines.push(`- ${model.name} (${model.id}): ${model.fieldCount} fields${model.hasReferences ? ', has refs' : ''}`);
            }
            lines.push('');
        }

        // Services
        if (context.services.length > 0) {
            lines.push('### Services');
            for (const service of context.services) {
                const deps = service.dependsOn.length > 0 ? ` → needs: ${service.dependsOn.join(', ')}` : '';
                lines.push(`- ${service.name} (${service.id}): ${service.functionCount} funcs${deps}`);
            }
            lines.push('');
        }

        // Middlewares
        if (context.middlewares.length > 0) {
            lines.push('### Middlewares');
            for (const mw of context.middlewares) {
                const deps = mw.dependsOn.length > 0 ? ` → needs: ${mw.dependsOn.join(', ')}` : '';
                lines.push(`- ${mw.name} (${mw.id}) [${mw.middlewareType}]${deps}`);
            }
            lines.push('');
        }

        // Endpoints (grouped with detailed attachments)
        if (context.endpoints.length > 0) {
            lines.push('### Endpoints');
            const grouped = this.groupEndpoints(context.endpoints as unknown as EndPointInterface[]);
            for (const [prefix, endpoints] of Object.entries(grouped)) {
                lines.push(`  **${prefix}:**`);
                for (const ep of endpoints) {
                    const auth = ep.requiresAuth ? '🔒' : '';
                    lines.push(`  - ${ep.method} ${ep.path} (${ep.id}) "${ep.name}" ${auth}`);
                    // Show attached entities for better context
                    const attachments: string[] = [];
                    if (ep.middlewareIds && ep.middlewareIds.length > 0) {
                        attachments.push(`MW:[${ep.middlewareIds.join(',')}]`);
                    }
                    if (ep.servicesRequired && ep.servicesRequired.length > 0) {
                        attachments.push(`SVC:[${ep.servicesRequired.join(',')}]`);
                    }
                    if (ep.functionId) {
                        attachments.push(`FN:${ep.functionId}`);
                    }
                    if (attachments.length > 0) {
                        lines.push(`    → ${attachments.join(' ')}`);
                    }
                }
            }
            lines.push('');
        }

        // Functions (standalone only)
        const standalone = context.functions.filter(f => f.attachedTo.length === 0);
        if (standalone.length > 0) {
            lines.push('### Standalone Functions');
            for (const func of standalone) {
                lines.push(`- ${func.name} (${func.id}): ${func.parameterCount} params${func.isAsync ? ', async' : ''}`);
            }
            lines.push('');
        }

        return lines.join('\n');
    }

    /**
     * Group endpoints by path prefix
     */
    private groupEndpoints(endpoints: EndPointInterface[]): Record<string, EndPointInterface[]> {
        const grouped: Record<string, EndPointInterface[]> = {};

        for (const ep of endpoints) {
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
     * Build follow-up prompt after entity details are provided
     */
    buildFollowUpPrompt(
        entityResponses: EntityResponse[],
        originalRequest: string
    ): string {
        const sections: string[] = [];

        sections.push('## REQUESTED ENTITY DETAILS');
        sections.push('');

        for (const response of entityResponses) {
            sections.push(`### ${response.type.toUpperCase()}: ${response.id}`);

            if (!response.found) {
                sections.push('**NOT FOUND** - This entity does not exist in the system.');
            } else {
                sections.push('```json');
                sections.push(JSON.stringify(response.data, null, 2));
                sections.push('```');

                if (response.relatedEntities && response.relatedEntities.length > 0) {
                    sections.push('');
                    sections.push('**Related Entities:**');
                    for (const rel of response.relatedEntities) {
                        sections.push(`- ${rel.type}: ${rel.name} (${rel.id}) [${rel.relationship}]`);
                    }
                }
            }
            sections.push('');
        }

        sections.push('## CONTINUE WITH ORIGINAL REQUEST');
        sections.push(`Original request: "${originalRequest}"`);
        sections.push('');
        sections.push('Now that you have the requested entity details, please continue with the appropriate action.');

        return sections.join('\n');
    }

    /**
     * Build error recovery prompt
     */
    buildErrorRecoveryPrompt(
        errors: string[],
        failedCommands: StateCommand[],
        originalRequest: string
    ): string {
        const sections: string[] = [];

        sections.push('## COMMAND EXECUTION ERRORS');
        sections.push('');
        sections.push('The following errors occurred:');
        for (const error of errors) {
            sections.push(`- ${error}`);
        }
        sections.push('');

        if (failedCommands.length > 0) {
            sections.push('Failed commands:');
            sections.push('```json');
            sections.push(JSON.stringify(failedCommands, null, 2));
            sections.push('```');
            sections.push('');
        }

        sections.push('## RECOVERY OPTIONS');
        sections.push('Please analyze the errors and either:');
        sections.push('1. Generate corrected commands');
        sections.push('2. Request more entity details for context');
        sections.push('3. Ask for user clarification');
        sections.push('');
        sections.push(`Original request: "${originalRequest}"`);

        return sections.join('\n');
    }
}

