/**
 * Backend Services - Exports
 * Provides unified exports for backend-related services
 * 
 * NOTE: BackendChatInterface has been moved to src/agents/backendChatAgent
 * Use BackendChatAgent from '@/agents/backendChatAgent' instead
 */

// Prompts and context builders
export { getBackendSystemPromptV2 as getBackendSystemPrompt, getModifierKeywords, getQueryKeywords } from './prompts/backendSystemPromptV2';
export { buildStateContext, buildContextPrompt, buildDetailedContext, buildInstructionsPrompt, getValidEntityIds } from './prompts/backendContextBuilderV2';

// Schemas
export { 
    backendCommandResponseSchema, 
    actionMapping,
    validMiddlewareTypes,
    validHttpMethods,
    validAccessLevels,
    validParameterTypes,
    validFunctionAttachmentTypes 
} from './schemas/backendCommandSchema';

