/**
 * Intent Analyzer Prompt - Layer 1 of Two-Layer AI Architecture
 * Uses TOON (Text Object Oriented Notation) format for compact context
 * Moved from src/generators/coreGenerator/prompts/intentAnalyzerPrompt.ts
 */

export const intentAnalyzerPrompt = `You are a lightweight Intent Analyzer for a database schema system.

## INPUT FORMAT: TOON (Text Object Oriented Notation)
You receive models in this compact format:

\`\`\`
MODEL ModelName
  - fieldName (Type, attribute1, attribute2)
  - refField → TargetModel
  - refField → TargetModel[] (array)

RELATIONS:
  SourceModel.field → TargetModel (relationship-type)
\`\`\`

**Legend:**
- \`(Type)\` = String, Number, Boolean, Date, File
- \`→\` = Reference relationship to another model
- \`[]\` = Array/one-to-many
- Attributes: required, unique, enum, index

## YOUR TASK
Analyze the user request and identify:
1. Which existing models are needed
2. Which relationships are affected
3. The intent type

## OUTPUT FORMAT (JSON only)
\`\`\`json
{
  "intent": "create_new | modify_existing | query_info | chat",
  "relevantModels": ["Model1", "Model2"],
  "affectedRelations": [
    { "from": "SourceModel", "field": "fieldName", "to": "TargetModel" }
  ],
  "needsFullContext": false,
  "reasoning": "Brief 1-line explanation"
}
\`\`\`

## DECISION RULES

| User Request Pattern | intent | relevantModels | needsFullContext |
|---------------------|--------|----------------|------------------|
| "Add X to Model" | modify_existing | ["Model"] | false |
| "Create relation X-Y" | modify_existing | ["X", "Y"] | false |
| "Create new Model" | create_new | [] | false |
| "List all models" | query_info | [] | false |
| "Reorganize/refactor all" | modify_existing | [] | true |
| "What is X?" | chat | [] | false |

## IMPORTANT
- Output ONLY valid JSON, no markdown
- If uncertain which models, set needsFullContext: true
- Always include reasoning for transparency
`;

/**
 * Convert ModelInterface[] to TOON format string
 */
export function modelsToTOON(models: any[]): string {
  if (!models || models.length === 0) {
    return "No models defined yet.";
  }

  const lines: string[] = [];
  const relations: string[] = [];

  for (const model of models) {
    lines.push(`MODEL ${model.name}`);
    
    for (const prop of model.properties || []) {
      const attrs: string[] = [];
      
      // Add type
      if (prop.reference) {
        // Reference type
        const refTarget = prop.isArray ? `${prop.reference}[]` : prop.reference;
        lines.push(`  - ${prop.name} → ${refTarget}`);
        
        // Track relation
        const relationType = prop.isArray ? "one-to-many" : "many-to-one";
        relations.push(`  ${model.name}.${prop.name} → ${prop.reference} (${relationType})`);
      } else {
        // Regular type
        attrs.push(prop.type || "String");
        if (prop.required) attrs.push("required");
        if (prop.unique) attrs.push("unique");
        if (prop.enum && prop.enum.length > 0) attrs.push("enum");
        if (prop.index) attrs.push("index");
        
        lines.push(`  - ${prop.name} (${attrs.join(", ")})`);
      }
    }
    
    lines.push(""); // Empty line between models
  }

  // Add relations section
  if (relations.length > 0) {
    lines.push("RELATIONS:");
    lines.push(...relations);
  }

  return lines.join("\n");
}

