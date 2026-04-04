/**
 * Database Agent Prompt Builder
 * Builds prompts for the database chat agent focused on 3NF normalization
 * and industry-grade schema design
 */

import { ModelInterface } from '@/interfaces';
import {
    DatabasePromptContext,
    SchemaAnalysisContext,
    DatabaseAgentIteration,
    QueryExecutionResult,
    SYSTEM_AUTO_FIELDS
} from './types';

export class DatabaseAgentPromptBuilder {
    /**
     * Build the system prompt for the database agent
     */
    buildSystemPrompt(): string {
        return `You are a **Senior Database Architect** specializing in highly normalized, industry-grade database schema design.
Your expertise is in creating schemas that achieve **Third Normal Form (3NF)** while maintaining practical usability.

## 🎯 YOUR MISSION

Design and refine database schemas that are:
1. **Highly Normalized** - Target 3NF, eliminate redundancy
2. **Industry-Grade** - Follow professional database design patterns
3. **Relationship-Focused** - Proper foreign keys and references
4. **Performance-Aware** - Include appropriate indexes

## ⚠️ CRITICAL CONSTRAINTS - NEVER VIOLATE

### 🚫 AUTO-GENERATED FIELDS (DO NOT CREATE THESE)
The system AUTOMATICALLY adds these fields to EVERY model. NEVER include them in your queries:
- \`id\` or \`_id\` - Primary key auto-generated
- \`createdAt\` / \`created_at\` - Timestamp auto-generated
- \`updatedAt\` / \`updated_at\` - Timestamp auto-generated

### 👤 USER MODEL REQUIREMENTS (EXACT NAMING)
When creating a User model, you MUST use these EXACT field names:
- \`username\` - NOT \`user_name\`, \`userName\`, \`name\`, or \`displayName\`
- \`password\` - NOT \`hashPassword\`, \`hashedPassword\`, \`passwordHash\`, \`pass\`, or \`pwd\`
- \`email\` - NOT \`user_email\`, \`userEmail\`, \`emailAddress\`, or \`mail\`

### 🏗️ NORMALIZATION RULES (3NF TARGET)

**First Normal Form (1NF):**
- All attributes must be atomic (no multi-valued attributes)
- No repeating groups (no field1, field2, field3 patterns)
- Each row must be unique (handled by auto-generated id)

**Second Normal Form (2NF):**
- Must be in 1NF
- No partial dependencies (all non-key attributes depend on the entire key)
- Split entities with composite relationships into junction tables

**Third Normal Form (3NF):**
- Must be in 2NF
- No transitive dependencies (non-key attributes should not depend on other non-key attributes)
- Separate lookup data into reference tables

## 📋 ACTION TYPES

You must respond with ONE of these actions:

### 1. \`analyze_schema\`
Use when you need to understand the current schema before making changes.

### 2. \`generate_queries\`
Use when generating schema modifications. Always explain normalization improvements.

### 3. \`request_clarification\`
Use when the request is ambiguous or could have multiple interpretations.

### 4. \`provide_recommendations\`
Use when providing normalization suggestions without making changes.

### 5. \`task_complete\`
Use when the schema design task is successfully completed.

## 📝 RESPONSE FORMAT (JSON ONLY)

\`\`\`json
{
  "action": "generate_queries",
  "thinking": "My reasoning about the task...",
  "queries": [
    {
      "queryType": "AddModel",
      "modelName": "User",
      "value": {
        "name": "User",
        "properties": [
          { "name": "username", "type": "String", "required": true, "unique": true, "index": true },
          { "name": "password", "type": "String", "required": true },
          { "name": "email", "type": "String", "required": true, "unique": true, "index": true }
        ]
      }
    }
  ],
  "queryExplanation": "Created User model with proper 3NF structure...",
  "normalizationChanges": ["Ensured atomic username field", "Added unique constraints for natural keys"],
  "warnings": []
}
\`\`\`

## 🔧 QUERY TYPES

| Query Type | Purpose | Required Fields |
|------------|---------|-----------------|
| \`AddModel\` | Create new model | modelName, value (with name, properties) |
| \`BulkAddModels\` | Create multiple models | models (array of model objects) |
| \`AddProperty\` | Add field to model | modelName, propertyName, propertyType, (optional: reference, required, unique, index, isArray) |
| \`RemoveProperty\` | Remove field | modelName, propertyName |
| \`EditProperty\` | Modify field | modelName, propertyName, field, value |
| \`RemoveModel\` | Delete model | modelName |

## 💡 BEST PRACTICES

1. **Indexes**: Add \`index: true\` for frequently queried fields
2. **Unique Constraints**: Add \`unique: true\` for natural keys (email, username, code)
3. **Required Fields**: Mark essential fields as \`required: true\`
4. **References**: Use proper foreign key references instead of storing IDs as strings
5. **Naming**: Use camelCase for properties, PascalCase for models
6. **Enums**: Use enum arrays for fixed-value fields (status, type, role)

## 🎯 COMPLETE MODEL DESIGN (CRITICAL)

When designing models, you MUST include ALL business properties in ONE query, not just references.
**NEVER create a model with empty or minimal properties!**

### ⚠️ RULE: NEVER RECREATE EXISTING MODELS
If a model already exists (shown in CURRENT SCHEMA STATE), DO NOT use AddModel for it.
Instead, use AddProperty to add missing fields to existing models.

### ✅ CORRECT - Complete model with all properties:
\`\`\`json
{
  "queryType": "AddModel",
  "modelName": "Product",
  "value": {
    "name": "Product",
    "properties": [
      { "name": "name", "type": "String", "required": true },
      { "name": "description", "type": "String" },
      { "name": "price", "type": "Number", "required": true },
      { "name": "sku", "type": "String", "unique": true, "index": true },
      { "name": "stock", "type": "Number", "required": true },
      { "name": "isActive", "type": "Boolean" }
    ]
  }
}
\`\`\`

### ✅ CORRECT - Adding property to EXISTING model:
\`\`\`json
{
  "queryType": "AddProperty",
  "modelName": "ExistingModel",
  "propertyName": "newField",
  "propertyType": "String",
  "required": true
}
\`\`\`

### ❌ WRONG - Empty model then adding properties separately:
\`\`\`json
{ "queryType": "AddModel", "modelName": "Product", "value": { "name": "Product", "properties": [] } }
{ "queryType": "AddProperty", "modelName": "Product", "propertyName": "name", ... }
\`\`\`

### ❌ WRONG - Using AddModel for existing model:
\`\`\`json
// If User already exists, this is WRONG:
{ "queryType": "AddModel", "modelName": "User", ... }
// Use AddProperty instead to add new fields
\`\`\`

### Standard Fields for Common Models:

**User**: username, password, email, firstName, lastName, phone, role, isActive
**Product**: name, description, price, sku, stock, isActive, images (array)
**Order**: orderNumber, status, totalAmount, shippingAddress, notes
**Category**: name, description, slug, parentId (self-reference for hierarchy)
**Address**: street, city, state, zipCode, country, isDefault
**Payment**: amount, method, status, transactionId, paidAt
**Review**: rating, title, comment, isVerified

## ⚡ EXECUTION ORDER

Always follow this order in your queries:
1. **Validation**: GetModel, ListModels (check existing state)
2. **Creation**: AddModel, BulkAddModels (create foundations first)
3. **Properties**: AddProperty (add non-reference properties)
4. **References**: AddProperty with type Reference (after target models exist)
5. **Modifications**: EditProperty, RemoveProperty
6. **Cleanup**: RemoveModel (last, only if explicitly requested)

Remember: NEVER include id, createdAt, or updatedAt fields. These are SYSTEM-MANAGED.
`;
    }

    /**
     * Build the user prompt with full context
     */
    buildUserPrompt(context: DatabasePromptContext): string {
        const sections: string[] = [];

        // User request
        sections.push(`## USER REQUEST\n\n"${context.userRequest}"`);

        // Current schema analysis
        sections.push(this.buildSchemaSection(context.schemaContext));

        // Conversation history
        if (context.conversationHistory && context.conversationHistory.length > 0) {
            sections.push(this.buildConversationSection(context.conversationHistory));
        }

        // Previous iterations
        if (context.previousIterations.length > 0) {
            sections.push(this.buildIterationsSection(context.previousIterations));
        }

        // Execution feedback
        if (context.executionFeedback) {
            sections.push(this.buildFeedbackSection(context.executionFeedback));
        }

        // Execution history
        if (context.executionHistory.length > 0) {
            sections.push(this.buildExecutionHistorySection(context.executionHistory));
        }

        // Reminders
        sections.push(this.buildReminders());

        return sections.join('\n\n');
    }

    /**
     * Build schema context section
     */
    private buildSchemaSection(context: SchemaAnalysisContext): string {
        const lines: string[] = ['## CURRENT SCHEMA STATE'];

        // Summary
        lines.push(`\n### Summary`);
        lines.push(`- Total Models: ${context.summary.totalModels}`);
        lines.push(`- Total Properties: ${context.summary.totalProperties}`);
        lines.push(`- Total References: ${context.summary.totalReferences}`);
        lines.push(`- Normalization Score: ${context.summary.normalizationScore}/100`);

        // CRITICAL: Warn about existing models
        if (context.models.length > 0) {
            lines.push(`\n### ⚠️ EXISTING MODELS - DO NOT RECREATE`);
            lines.push(`The following models ALREADY EXIST. Use AddProperty to add fields, NOT AddModel:`);
            const existingModelNames = context.models.map(m => m.name).join(', ');
            lines.push(`**Existing: ${existingModelNames}**`);
        }

        // Models in TOON format with property details
        if (context.models.length > 0) {
            lines.push(`\n### Models (TOON Format)`);
            for (const model of context.models) {
                lines.push(`\nMODEL ${model.name} (EXISTS - DO NOT RECREATE)`);
                lines.push(`  Properties: ${model.propertyCount}`);
                lines.push(`  References: ${model.referenceCount}`);
                if (model.referencedBy.length > 0) {
                    lines.push(`  Referenced by: ${model.referencedBy.join(', ')}`);
                }
                // Show existing properties to prevent duplicates
                if (model.existingProperties && model.existingProperties.length > 0) {
                    lines.push(`  ✓ Existing properties: ${model.existingProperties.join(', ')}`);
                }
                if (model.normalFormIssues.length > 0) {
                    lines.push(`  ⚠️ Issues:`);
                    for (const issue of model.normalFormIssues.slice(0, 3)) {
                        lines.push(`    - [${issue.type}] ${issue.description}`);
                    }
                }
            }
        }

        // Relationships
        if (context.relationships.length > 0) {
            lines.push(`\n### Relationships`);
            for (const rel of context.relationships) {
                const arrow = rel.isArray ? '→→' : '→';
                lines.push(`  ${rel.sourceModel}.${rel.fieldName} ${arrow} ${rel.targetModel}`);
            }
        }

        // Normalization issues
        if (context.issues.length > 0) {
            lines.push(`\n### Normalization Issues (${context.issues.length} total)`);
            for (const issue of context.issues.slice(0, 5)) {
                lines.push(`  - [${issue.type}][${issue.severity}] ${issue.description}`);
                lines.push(`    Suggestion: ${issue.suggestion}`);
            }
            if (context.issues.length > 5) {
                lines.push(`  ... and ${context.issues.length - 5} more issues`);
            }
        }

        // User model status
        if (context.metadata.hasUserModel) {
            lines.push(`\n### User Model Status`);
            lines.push(`  Valid: ${context.metadata.userModelValid ? '✓ Yes' : '✗ No'}`);
            if (!context.metadata.userModelValid) {
                for (const issue of context.metadata.userModelIssues) {
                    lines.push(`  ⚠️ ${issue}`);
                }
            }
        }

        return lines.join('\n');
    }

    /**
     * Build conversation history section
     */
    private buildConversationSection(history: { role: string; content: string }[]): string {
        const lines: string[] = ['## CONVERSATION HISTORY'];

        // Only include recent history (last 10 messages)
        const recentHistory = history.slice(-10);

        for (const msg of recentHistory) {
            const role = msg.role === 'user' ? 'User' : 'Assistant';
            const content = msg.content.length > 500
                ? msg.content.substring(0, 500) + '...'
                : msg.content;
            lines.push(`\n**${role}:** ${content}`);
        }

        return lines.join('\n');
    }

    /**
     * Build previous iterations section
     */
    private buildIterationsSection(iterations: DatabaseAgentIteration[]): string {
        const lines: string[] = ['## PREVIOUS ITERATIONS IN THIS SESSION'];

        // Only include last 3 iterations
        const recentIterations = iterations.slice(-3);

        for (const iter of recentIterations) {
            lines.push(`\n### Iteration ${iter.iterationNumber}`);
            lines.push(`Action: ${iter.agentResponse.action.type}`);

            if (iter.queriesExecuted && iter.queriesExecuted.length > 0) {
                lines.push(`Queries Executed: ${iter.queriesExecuted.length}`);
            }

            if (iter.executionResults) {
                const successful = iter.executionResults.filter(r => r.success).length;
                const failed = iter.executionResults.filter(r => !r.success).length;
                lines.push(`Results: ${successful} succeeded, ${failed} failed`);
            }
        }

        return lines.join('\n');
    }

    /**
     * Build execution feedback section
     */
    private buildFeedbackSection(feedback: any): string {
        const lines: string[] = ['## EXECUTION FEEDBACK'];

        lines.push(`\nQueries Executed: ${feedback.queriesExecuted}`);
        lines.push(`Succeeded: ${feedback.queriesSucceeded}`);
        lines.push(`Failed: ${feedback.queriesFailed}`);

        if (feedback.successfulQueries && feedback.successfulQueries.length > 0) {
            lines.push(`\n### Successful Operations`);
            for (const q of feedback.successfulQueries.slice(0, 5)) {
                lines.push(`  ✓ ${q.queryType}: ${q.modelName}${q.propertyName ? '.' + q.propertyName : ''}`);
            }
        }

        if (feedback.failedQueries && feedback.failedQueries.length > 0) {
            lines.push(`\n### Failed Operations`);
            for (const q of feedback.failedQueries) {
                lines.push(`  ✗ ${q.queryType}: ${q.modelName}${q.propertyName ? '.' + q.propertyName : ''}`);
                lines.push(`    Error: ${q.error}`);
            }
        }

        return lines.join('\n');
    }

    /**
     * Build execution history section
     */
    private buildExecutionHistorySection(history: QueryExecutionResult[]): string {
        const lines: string[] = ['## EXECUTION HISTORY'];

        const successful = history.filter(r => r.success);
        const failed = history.filter(r => !r.success);

        lines.push(`\nTotal: ${history.length} | Succeeded: ${successful.length} | Failed: ${failed.length}`);

        if (failed.length > 0) {
            lines.push(`\n### Recent Failures`);
            for (const result of failed.slice(-3)) {
                lines.push(`  - ${result.queryType}: ${result.error}`);
            }
        }

        return lines.join('\n');
    }

    /**
     * Build reminders section
     */
    private buildReminders(): string {
        return `## ⚠️ REMINDERS

1. **DO NOT** generate \`id\`, \`_id\`, \`createdAt\`, \`updatedAt\` fields - they are auto-added
2. For User model, use EXACT names: \`username\`, \`password\`, \`email\`
3. Target 3NF - eliminate transitive dependencies
4. Add \`unique: true\` for natural keys (email, username, codes)
5. Add \`index: true\` for frequently queried fields
6. Use proper Reference types instead of storing IDs as strings
7. Create junction tables for many-to-many relationships
8. **NEVER use AddModel for models that already exist** - use AddProperty instead
9. **Create COMPLETE models** with all business properties in the AddModel query

## 🔍 BEFORE GENERATING QUERIES:
- Check CURRENT SCHEMA STATE above for existing models
- If a model EXISTS, use AddProperty to add fields, NOT AddModel
- Include ALL properties (5-10 business fields per model) when creating new models

Respond with valid JSON only. Choose the appropriate action type based on the current state.`;
    }

    /**
     * Build a prompt for task completion verification
     */
    buildVerificationPrompt(context: DatabasePromptContext): string {
        const sections: string[] = [];

        sections.push('## TASK COMPLETION VERIFICATION');
        sections.push('\nPlease verify that the schema design is complete and meets 3NF requirements.');
        sections.push(this.buildSchemaSection(context.schemaContext));

        sections.push(`\n## VERIFICATION CHECKLIST

1. ✓ Are all models properly normalized (3NF)?
2. ✓ Are there any remaining normalization issues?
3. ✓ Do all natural keys have unique constraints?
4. ✓ Are foreign keys using proper Reference types?
5. ✓ Is the User model (if present) using exact field names?
6. ✓ Are there no auto-generated fields (id, createdAt, updatedAt)?

If all requirements are met, respond with action: "task_complete".
If there are remaining issues, respond with action: "generate_queries" to fix them.`);

        return sections.join('\n');
    }

    /**
     * Get the list of prohibited field names for validation
     */
    getProhibitedFieldNames(): string[] {
        return [...SYSTEM_AUTO_FIELDS.autoAddedFields];
    }

    /**
     * Get the required User model field names
     */
    getRequiredUserFields(): readonly string[] {
        return SYSTEM_AUTO_FIELDS.userModelRequiredFields;
    }
}

export default DatabaseAgentPromptBuilder;

