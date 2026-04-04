import { createChatService, ChatResponse } from "@/agents/databaseChatAgent/chatService";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useExternalController } from "@/context/ExternalControlContext";
import {
  ExternalControllerQuery,
  QueryResultStatus,
} from "@/interfaces/contextInterfaces/ExternalControllerContext";
import { useModelNodeStore } from "@/stores/modelNodeStore";
import { useNodes } from "@/context/NodeContext";
import { Send, Bot, User, Sparkles, RefreshCw, Plus, X, Paperclip, Mic, Loader2 } from "lucide-react";
import mammoth from "mammoth";

interface ChatContentProps {
  projectId: string;
}

export const ChatContent: React.FC<ChatContentProps> = ({ projectId }) => {
  const service = useMemo(() => createChatService(), []);
  const [input, setInput] = useState("");
  const { executeBatchQueries } = useExternalController();
  const [loading, setLoading] = useState(false);
  const [iterationStatus, setIterationStatus] = useState<string>("");
  const { modelNodes } = useNodes();

  // Get current models from the store
  const getModelsFromModelNodes = useModelNodeStore((state) => state.getModelsFromModelNodes);
  const currentModels = getModelsFromModelNodes();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const history = await service.getMessages(projectId);
        if (mounted) {
          const typedHistory = history as {
            role: "assistant" | "user";
            content: string;
          }[];
          setMessages(
            typedHistory.map((m) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
            }))
          );
        }
      } catch (e) {
        console.error("Failed to load chat history:", e);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [projectId, service]);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedExtensions = ['.txt', '.md', '.doc', '.docx'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

      if (allowedExtensions.includes(fileExtension)) {
        setSelectedFile(file);
      } else {
        alert('Only .txt, .md, and .doc/.docx files are allowed');
        e.target.value = ''; // Reset input
      }
    }
  };


  // ... existing imports ...

  const readFileContent = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

      reader.onload = async (e) => {
        const result = e.target?.result;
        if (!result) {
          reject(new Error("Failed to read file"));
          return;
        }

        if (fileExtension === '.docx') {
          try {
            const arrayBuffer = result as ArrayBuffer;
            const { value } = await mammoth.extractRawText({ arrayBuffer });
            resolve(value);
          } catch (error) {
            reject(error);
          }
        } else {
          // For .txt and .md, result is already string because we use readAsText
          resolve(result as string);
        }
      };

      reader.onerror = () => reject(new Error("File reading error"));

      if (fileExtension === '.docx') {
        reader.readAsArrayBuffer(file);
      } else {
        reader.readAsText(file);
      }
    });
  };

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if ((!textToSend.trim() && !selectedFile) || loading) return;

    let content = textToSend.trim();
    let fileContent = "";

    if (selectedFile) {
      try {
        fileContent = await readFileContent(selectedFile);
        content = content
          ? `${content}\n\n[Attached File: ${selectedFile.name}]\n${fileContent}`
          : `[Attached File: ${selectedFile.name}]\n${fileContent}`;
      } catch (error) {
        console.error("Error reading file:", error);
        alert("Failed to read file content. Please try again.");
        return;
      }
    }

    setInput("");
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    // Optimistically update UI (truncate long file content for display if needed, but here we show it all or maybe just a snippet?)
    // For now, let's show the full content in the chat bubble so the user knows what was sent.
    setMessages((prev) => [...prev, { role: "user", content }]);
    setLoading(true);
    setIterationStatus("");

    try {
      // Helper to execute queries and return updated models
      const executeQueriesAndGetModels = async (queries: ExternalControllerQuery[]) => {
        console.log(`[ChatPanel] Executing ${queries.length} queries...`);
        
        // Log models BEFORE execution
        const modelsBefore = useModelNodeStore.getState().getModelsFromModelNodes();
        console.log(`[ChatPanel] Models BEFORE execution: ${modelsBefore.length}`);
        if (modelsBefore.length > 0) {
          console.log(`[ChatPanel] Before: ${modelsBefore.map(m => m.name).join(', ')}`);
        }
        
        const results = await executeBatchQueries(queries);
        
        const successCount = results.filter(r => r.status === QueryResultStatus.Success).length;
        const allSuccess = successCount === results.length;

        // Build task breakdown for display
        let taskBreakdown = "\n\n📋 **Task Execution Summary:**\n";
        results.forEach((result, index) => {
          const query = queries[index];
          const isSuccess = result.status === QueryResultStatus.Success;
          const statusIcon = isSuccess ? "✅" : "❌";
          const statusText = isSuccess ? "Success" : "Failed";

          let operationDesc: string = String(query.queryType) || "Unknown Operation";
          if (query.modelName) operationDesc += ` → ${query.modelName}`;
          if (query.propertyName) operationDesc += `.${query.propertyName}`;

          taskBreakdown += `\n${statusIcon} **${operationDesc}**\n`;
          taskBreakdown += `   Status: ${statusText}\n`;
          if (result.message) taskBreakdown += `   ${result.message}\n`;
          if (!isSuccess && result.error) taskBreakdown += `   ⚠️ Error: ${result.error}\n`;
        });

        if (successCount < results.length) {
          taskBreakdown += `\n\n⚠️ **Result:** ${successCount} succeeded, ${results.length - successCount} failed`;
        } else {
          taskBreakdown += `\n\n✅ **All ${successCount} operation(s) completed successfully!**`;
        }

        // Get updated models from store
        const updatedModels = useModelNodeStore.getState().getModelsFromModelNodes();
        
        // Log models AFTER execution
        console.log(`[ChatPanel] Models AFTER execution: ${updatedModels.length}`);
        if (updatedModels.length > 0) {
          const modelDetails = updatedModels.map(m => `${m.name}(${m.properties?.length || 0} props)`).join(', ');
          console.log(`[ChatPanel] After: ${modelDetails}`);
        }

        return { 
          success: allSuccess, 
          updatedModels, 
          taskBreakdown,
          successCount,
          failureCount: results.length - successCount
        };
      };

      // Use the new looping mechanism
      const response = await service.sendMessageWithLoop(
        projectId,
        content,
        currentModels,
        async (queries) => {
          const result = await executeQueriesAndGetModels(queries);
          
          // Add progress message for each iteration
          setMessages((prev) => [
            ...prev,
            { 
              role: "assistant", 
              content: `🔄 Iteration complete: ${result.successCount} operations executed.${result.taskBreakdown}` 
            },
          ]);
          
          return { success: result.success, updatedModels: result.updatedModels };
        },
        (message, iteration) => {
          setIterationStatus(`${message} (Iteration ${iteration})`);
          console.log(`[ChatContent] Progress: ${message}, iteration ${iteration}`);
        },
        5 // max 5 iterations
      );

      console.log("[CHATPANEL] Final response:", response);

      // Add final message
      let finalMessage = response.reply;
      if (response.isComplete && response.schemaQuality) {
        finalMessage += `\n\n📐 **Schema Quality:**\n`;
        finalMessage += `   Normal Form: ${response.schemaQuality.normalForm}\n`;
        finalMessage += `   Score: ${response.schemaQuality.score}/100\n`;
        if (response.schemaQuality.improvements.length > 0) {
          finalMessage += `   Suggestions:\n`;
          response.schemaQuality.improvements.forEach(imp => {
            finalMessage += `   • ${imp}\n`;
          });
        }
      }

      if (response.isComplete) {
        finalMessage += `\n\n✅ **Schema design complete!**`;
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: finalMessage },
      ]);

    } catch (e) {
      console.error("[ChatContent] Error:", e);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I encountered an error processing your request. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
      setIterationStatus("");
    }
  };

  const suggestedPrompts = [
    "Summarize my pending tasks.",
    "Create a new marketing campaign workflow.",
    "Identify bottlenecks in the 'Project Alpha' workflow.",
    "Draft an email to the design team."
  ];

  return (
    <div className="flex flex-col h-full w-full bg-white font-sans overflow-hidden">
      {/* Messages List */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto p-6 pb-[72px] space-y-6 bg-white min-h-0"
        style={{ scrollbarWidth: 'thin' }}
      >

        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-4 opacity-80">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Bot className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              How can I help you today?
            </h3>
            <p className="text-sm text-gray-500 mb-6 max-w-sm">
              I can help you design your data models and workflows.
            </p>
            <div className="grid grid-cols-1 gap-2 w-full max-w-md">
              {suggestedPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(prompt)}
                  className="text-sm text-gray-600 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg p-3 text-left transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => (
          <div key={idx} className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden ${m.role === 'assistant' ? 'bg-gray-800' : 'bg-orange-400'}`}>
              {m.role === 'assistant' ? (
                <img src="https://api.dicebear.com/7.x/bottts/svg?seed=ai" alt="AI" className="w-full h-full object-cover" />
              ) : (
                <User className="text-white w-5 h-5" />
              )}
            </div>

            {/* Message Content */}
            <div className="flex flex-col gap-1 max-w-[80%]">
              <div className="flex items-baseline gap-2">
                <span className="font-semibold text-sm text-gray-900">
                  {m.role === 'assistant' ? 'AI Assistant' : 'You'}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className={`p-3 rounded-lg text-sm leading-relaxed whitespace-pre-wrap ${m.role === 'assistant'
                ? 'bg-gray-100 text-gray-800 rounded-tl-none'
                : 'bg-blue-600 text-white rounded-tr-none'
                }`}>
                {/* Render message with bold text support */}
                {m.content.split(/(\*\*[^*]+\*\*)/).map((part, i) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={i}>{part.slice(2, -2)}</strong>;
                  }
                  return <span key={i}>{part}</span>;
                })}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img src="https://api.dicebear.com/7.x/bottts/svg?seed=ai" alt="AI" className="w-full h-full object-cover" />
            </div>
            <div className="bg-gray-100 p-3 rounded-lg rounded-tl-none">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
                <span className="text-sm text-gray-600">
                  {iterationStatus || "Thinking..."}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="flex-none fixed bottom-0 left-0 right-0 p-2 border-t border-gray-200 bg-white z-20 h-[56px]">
        {selectedFile && (
          <div className="absolute bottom-full left-4 mb-2 bg-gray-100 border border-gray-200 rounded-lg px-3 py-1 text-xs text-gray-600 flex items-center gap-2">
            <Paperclip size={12} />
            <span className="truncate max-w-[200px]">{selectedFile.name}</span>
            <button onClick={() => {
              setSelectedFile(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }} className="hover:text-red-500">
              <X size={12} />
            </button>
          </div>
        )}
        <div className="relative flex items-center bg-gray-50 border border-gray-200 rounded-xl px-2 focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-400 transition-all">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".txt,.md,.doc,.docx"
            onChange={handleFileSelect}
          />
          <button
            className={`p-2 transition-colors ${selectedFile ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
            onClick={() => fileInputRef.current?.click()}
            title="Attach file (.txt, .md, .doc, .docx)"
          >
            <Paperclip size={18} />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask me to create a workflow..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-3 px-2 text-gray-700 placeholder-gray-400"
            disabled={loading}
          />
          <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
            <Mic size={18} />
          </button>
          <button
            onClick={() => handleSend()}
            disabled={(!input.trim() && !selectedFile) || loading}
            className={`ml-1 p-2 rounded-lg transition-all ${(input.trim() || selectedFile) && !loading
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
