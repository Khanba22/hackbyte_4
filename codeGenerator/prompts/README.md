# Prompt Management System

This directory contains all the prompts used by the AI generators in the code generation system.

## Structure

```
prompts/
├── basePrompts.ts          # Base system prompts and templates
├── templateGeneratorPrompts.ts  # Specific prompts for template generation
├── assessmentGeneratorPrompts.ts # Specific prompts for assessment generation
├── index.ts               # Export all prompts
└── README.md              # This file
```

## Usage

### Basic Usage

```typescript
import { SYSTEM_PROMPTS, PROMPT_TEMPLATES } from './prompts';

// Use a system prompt
const systemPrompt = SYSTEM_PROMPTS.CODE_GENERATOR;

// Use a prompt template
const modelPrompt = PROMPT_TEMPLATES.MODEL_GENERATION("User management system");
```

### With AI Generator

```typescript
import AIGenerator from '../classes/AIGenerators/AiGenerator';
import { SYSTEM_PROMPTS } from '../prompts';

const aiGenerator = new AIGenerator(SYSTEM_PROMPTS.CODE_GENERATOR);
const response = await aiGenerator.generateText("Generate a user model");
```

### With Template Generator

```typescript
import TemplateGenerator from '../classes/AIGenerators/TemplateGenerator';
import { TEMPLATE_GENERATOR_PROMPTS } from '../prompts';

const templateGenerator = new TemplateGenerator();

// Generate a specific template
const fileStorageTemplate = await templateGenerator.generateSpecificTemplate(
    'FILE_STORAGE', 
    'AWS S3'
);

// Generate a custom template
const customTemplate = await templateGenerator.generateTemplate(
    "Create a user management system with authentication"
);
```

## Adding New Prompts

1. **For base prompts**: Add to `basePrompts.ts`
2. **For specific generators**: Create a new file or add to existing specific prompt files
3. **Export**: Make sure to export from `index.ts`

### Example

```typescript
// In basePrompts.ts
export const SYSTEM_PROMPTS = {
    // ... existing prompts
    NEW_GENERATOR: `You are a new AI generator...`
};

export const PROMPT_TEMPLATES = {
    // ... existing templates
    NEW_TEMPLATE: (param: string) => `Generate ${param}...`
};
```

## Best Practices

1. **Keep prompts clear and specific**
2. **Use TypeScript for type safety**
3. **Include examples in prompts when possible**
4. **Use consistent formatting**
5. **Document complex prompts**
6. **Test prompts with different inputs**

## Dependencies

Make sure to install the required dependencies:

```bash
npm install @google/genai mime
npm install -D @types/node
``` 