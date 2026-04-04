/**
 * Database Chat Service (Legacy export - redirects to new agent)
 * This file is maintained for backward compatibility
 * The actual implementation is in src/agents/databaseChatAgent/chatService.ts
 */

export { createChatService } from '@/agents/databaseChatAgent/chatService';

// Re-export types for backward compatibility
export type { ChatService } from "@/interfaces/dashboard/ChatInterfaces";
export type { ChatMessage } from "@/interfaces/dashboard/ChatInterfaces";
export type { ExternalControllerQuery } from "@/interfaces/contextInterfaces/ExternalControllerContext";

