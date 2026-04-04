import { ExternalControllerQuery } from "../contextInterfaces/ExternalControllerContext";
import { ModelInterface } from "@/interfaces";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: number;
}

export interface ChatReply{
    reply: string;
    queries:ExternalControllerQuery[]
}

export interface ChatService {
  sendMessage(projectId: string, content: string,currentModels?:ModelInterface[]): Promise<ChatReply>;
  getMessages(projectId: string): Promise<ChatMessage[]>;
}