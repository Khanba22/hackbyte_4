/**
 * Chat Storage
 * In-memory storage for chat history
 * Moved from src/lib/chatStorage.ts
 */

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// In-memory storage for chat history
// In production, replace this with a database (e.g., PostgreSQL, MongoDB)
class ChatStorage {
  private histories: Record<string, Message[]> = {};

  getHistory(projectId: string): Message[] {
    return this.histories[projectId] || [];
  }

  addMessage(projectId: string, message: Message): void {
    if (!this.histories[projectId]) {
      this.histories[projectId] = [];
    }
    this.histories[projectId].push(message);
  }

  clearHistory(projectId: string): void {
    delete this.histories[projectId];
  }

  getAllProjectIds(): string[] {
    return Object.keys(this.histories);
  }
}

// Singleton instance
export const chatStorage = new ChatStorage();

