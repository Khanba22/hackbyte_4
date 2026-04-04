"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Send,
    Bot,
    User,
    X,
    Minimize2,
    Maximize2,
    Sparkles,
    AlertCircle,
    CheckCircle2,
    Loader2,
    MessageSquare,
    Zap,
    Search,
    Lightbulb,
    HelpCircle,
    CheckCheck,
    RefreshCw,
} from "lucide-react";
import { useStateManager } from "@/context/StateManagerContext";
import { EntityColors } from "@/constants/backend/entityColors";
import { 
    sendAgentMessage, 
    executeAgentIteratively,
    clearAgentSession,
    AgentChatResponse,
    AgentAction
} from "@/utils/backend/agentChatExecutor";

interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
    status?: "pending" | "success" | "error" | "thinking";
    commandsCount?: number;
    mode?: "modify" | "query";
    action?: AgentAction;
    suggestedFollowUps?: string[];
    iteration?: number;
}

interface BackendChatPanelProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: string;
}

export const BackendChatPanel: React.FC<BackendChatPanelProps> = ({
    isOpen,
    onClose,
    projectId,
}) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [currentIteration, setCurrentIteration] = useState(0);

    const { systemState, executeCommand } = useStateManager();
    
    // Get current state function - systemState is reactive, so we can use it directly
    const getCurrentState = useCallback(() => systemState, [systemState]);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Focus input when panel opens
    useEffect(() => {
        if (isOpen && !isMinimized) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen, isMinimized]);

    const generateMessageId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const handleSend = useCallback(async (textOverride?: string) => {
        const textToSend = textOverride || input;
        if (!textToSend.trim() || loading) return;

        const userMessage: Message = {
            id: generateMessageId(),
            role: "user",
            content: textToSend.trim(),
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput("");
        setLoading(true);
        setError(null);
        setCurrentIteration(0);

        try {
            // Use the new agent system for iterative execution
            const result = await executeAgentIteratively(
                textToSend.trim(),
                systemState,
                async (commands) => {
                    const results = [];
                    for (const command of commands) {
                        const result = await executeCommand(command);
                        results.push(result);
                    }
                    return results;
                },
                getCurrentState,
                {
                    maxIterations: 10,
                    projectId,
                    onIteration: (iteration, response) => {
                        setCurrentIteration(iteration);
                        
                        // Add iteration message based on action type
                        const iterationMessage: Message = {
                            id: generateMessageId(),
                            role: "assistant",
                            content: formatAgentMessage(response),
                            timestamp: new Date(),
                            action: response.action,
                            commandsCount: response.commands?.length || 0,
                            status: getStatusFromAction(response.action),
                            iteration,
                            suggestedFollowUps: response.suggestedFollowUps,
                        };
                        setMessages((prev) => [...prev, iterationMessage]);
                    },
                    onComplete: (executionResult) => {
                        console.log('[BackendChatPanel] Execution complete:', executionResult);
                    },
                    onError: (error) => {
                        console.error('[BackendChatPanel] Agent error:', error);
                        setError(error);
                    }
                }
            );

            // Add final summary message if there were multiple iterations
            if (result.totalIterations > 1) {
                const summaryMessage: Message = {
                    id: generateMessageId(),
                    role: "assistant",
                    content: `✅ **Task ${result.isComplete ? 'completed' : 'paused'}** in ${result.totalIterations} iteration(s)\n\n` +
                        `📊 **Summary:**\n` +
                        `• Commands executed: ${result.totalCommandsExecuted}\n` +
                        `• Errors: ${result.errors.length}\n` +
                        `• Warnings: ${result.warnings.length}\n\n` +
                        (result.finalMessage ? result.finalMessage : ''),
                    timestamp: new Date(),
                    status: result.success ? "success" : "error",
                };
                setMessages((prev) => [...prev, summaryMessage]);
            }

        } catch (err) {
            console.error("[BackendChatPanel] Error:", err);
            const errorMessage: Message = {
                id: generateMessageId(),
                role: "assistant",
                content: `Sorry, I encountered an error: ${err instanceof Error ? err.message : "Unknown error"}. Please try again.`,
                timestamp: new Date(),
                status: "error",
            };
            setMessages((prev) => [...prev, errorMessage]);
            setError(err instanceof Error ? err.message : "Unknown error");
        } finally {
            setLoading(false);
            setCurrentIteration(0);
        }
    }, [input, loading, projectId, systemState, executeCommand, getCurrentState]);

    // Helper function to format agent response message
    const formatAgentMessage = (response: AgentChatResponse): string => {
        const action = response.action;
        let content = response.message;

        switch (action.type) {
            case 'request_entities':
                const requests = action.entityRequests || [];
                content = `🔍 **Requesting context** for ${requests.length} entities:\n` +
                    requests.map(r => `• ${r.type}: ${r.id}${r.reason ? ` (${r.reason})` : ''}`).join('\n');
                break;

            case 'generate_commands':
                const commands = action.commands || [];
                content = `🔧 **Generating ${commands.length} commands**\n\n` +
                    (action.commandExplanation || response.message);
                break;

            case 'ask_clarification':
                content = `❓ **Clarification needed:**\n\n${action.clarificationQuestion}`;
                if (action.suggestedOptions && action.suggestedOptions.length > 0) {
                    content += `\n\n**Options:**\n${action.suggestedOptions.map(o => `• ${o}`).join('\n')}`;
                }
                break;

            case 'provide_analysis':
                const analysis = action.analysis;
                if (analysis) {
                    content = `📊 **Analysis:** ${analysis.summary}`;
                    if (analysis.recommendations && analysis.recommendations.length > 0) {
                        content += `\n\n**Recommendations:**\n${analysis.recommendations.map(r => `✓ ${r}`).join('\n')}`;
                    }
                    if (analysis.concerns && analysis.concerns.length > 0) {
                        content += `\n\n**Concerns:**\n${analysis.concerns.map(c => `⚠ ${c}`).join('\n')}`;
                    }
                    if (analysis.nextSteps && analysis.nextSteps.length > 0) {
                        content += `\n\n**Next Steps:**\n${analysis.nextSteps.map(s => `→ ${s}`).join('\n')}`;
                    }
                }
                break;

            case 'task_complete':
                content = `✅ **Task Complete!**\n\n${action.completionSummary || ''}`;
                if (action.accomplishments && action.accomplishments.length > 0) {
                    content += `\n\n**Accomplishments:**\n${action.accomplishments.map(a => `✓ ${a}`).join('\n')}`;
                }
                break;
        }

        // Add warnings if any
        if (response.warnings && response.warnings.length > 0) {
            content += `\n\n⚠️ **Warnings:**\n${response.warnings.map(w => `• ${w}`).join('\n')}`;
        }

        // Add errors if any
        if (response.errors && response.errors.length > 0) {
            content += `\n\n❌ **Errors:**\n${response.errors.map(e => `• ${e}`).join('\n')}`;
        }

        return content;
    };

    // Helper function to get status from action type
    const getStatusFromAction = (action: AgentAction): Message['status'] => {
        switch (action.type) {
            case 'request_entities':
                return 'thinking';
            case 'generate_commands':
                return 'pending';
            case 'ask_clarification':
                return 'pending';
            case 'provide_analysis':
                return 'success';
            case 'task_complete':
                return 'success';
            default:
                return 'pending';
        }
    };

    // Get icon for action type
    const getActionIcon = (action?: AgentAction) => {
        if (!action) return null;
        
        switch (action.type) {
            case 'request_entities':
                return <Search size={12} className="text-blue-400" />;
            case 'generate_commands':
                return <Zap size={12} className="text-yellow-400" />;
            case 'ask_clarification':
                return <HelpCircle size={12} className="text-orange-400" />;
            case 'provide_analysis':
                return <Lightbulb size={12} className="text-purple-400" />;
            case 'task_complete':
                return <CheckCheck size={12} className="text-emerald-400" />;
            default:
                return null;
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const suggestedPrompts = [
        "Build a complete analytics dashboard with KPIs for user engagement and system metrics",
        "I need a notification system that supports email, SMS, and push notifications",
        "Create a complete user management system with roles and permissions",
        "Add a caching layer for expensive database queries",
    ];

    // Clear chat history
    const handleClearChat = async () => {
        await clearAgentSession(projectId);
        setMessages([]);
        setError(null);
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className={`
                    fixed z-[100] shadow-2xl rounded-2xl overflow-hidden
                    border border-[var(--borderColor)]
                    ${isMinimized
                        ? "bottom-4 right-4 w-80 h-14"
                        : "bottom-4 right-4 w-[420px] h-[600px]"
                    }
                `}
                style={{
                    background: "linear-gradient(180deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.98) 100%)",
                    backdropFilter: "blur(20px)",
                }}
            >
                {/* Header */}
                <div
                    className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50 cursor-pointer"
                    onClick={() => isMinimized && setIsMinimized(false)}
                    style={{
                        background: "linear-gradient(90deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)",
                    }}
                >
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                                <Zap className="w-5 h-5 text-white" />
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900"></span>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-white">Backend AI</h3>
                            {!isMinimized && (
                                <p className="text-xs text-slate-400">Ready to help</p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        {!isMinimized && messages.length > 0 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleClearChat();
                                }}
                                className="p-2 rounded-lg hover:bg-white/10 transition-colors text-slate-400 hover:text-white"
                                title="Clear chat"
                            >
                                <RefreshCw size={14} />
                            </button>
                        )}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsMinimized(!isMinimized);
                            }}
                            className="p-2 rounded-lg hover:bg-white/10 transition-colors text-slate-400 hover:text-white"
                        >
                            {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                            }}
                            className="p-2 rounded-lg hover:bg-red-500/20 transition-colors text-slate-400 hover:text-red-400"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>

                {/* Body - Only show when not minimized */}
                {!isMinimized && (
                    <>
                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ height: "calc(100% - 130px)" }}>
                            {messages.length === 0 && (
                                <div className="flex flex-col items-center justify-center h-full text-center px-4">
                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center mb-4 border border-indigo-500/30">
                                        <Sparkles className="w-8 h-8 text-indigo-400" />
                                    </div>
                                    <h3 className="text-base font-semibold text-white mb-2">
                                        Backend Architect AI
                                    </h3>
                                    <p className="text-sm text-slate-400 mb-6 max-w-xs">
                                        I'm a proactive architect that designs complete backend systems. Tell me what you need, and I'll create services, functions, endpoints, and wire up security.
                                    </p>
                                    <div className="grid grid-cols-1 gap-2 w-full">
                                        {suggestedPrompts.map((prompt, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => handleSend(prompt)}
                                                className="text-xs text-slate-300 bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 hover:border-indigo-500/50 rounded-lg p-2.5 text-left transition-all"
                                            >
                                                <span className="text-indigo-400 mr-1">→</span> {prompt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {messages.map((msg) => (
                                <motion.div
                                    key={msg.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                                >
                                    {/* Avatar */}
                                    <div
                                        className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${msg.role === "assistant"
                                            ? "bg-gradient-to-br from-indigo-500 to-purple-600"
                                            : "bg-gradient-to-br from-orange-500 to-amber-500"
                                            }`}
                                    >
                                        {msg.role === "assistant" ? (
                                            <Bot className="w-4 h-4 text-white" />
                                        ) : (
                                            <User className="w-4 h-4 text-white" />
                                        )}
                                    </div>

                                    {/* Message Content */}
                                    <div className={`flex flex-col gap-1 max-w-[85%] ${msg.role === "user" ? "items-end" : ""}`}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-medium text-slate-400">
                                                {msg.role === "assistant" ? "Backend AI" : "You"}
                                            </span>
                                            {msg.mode && (
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded ${msg.mode === "modify"
                                                    ? "bg-indigo-500/20 text-indigo-300"
                                                    : "bg-slate-500/20 text-slate-300"
                                                    }`}>
                                                    {msg.mode}
                                                </span>
                                            )}
                                            {msg.action && (
                                                <span className="flex items-center gap-1">
                                                    {getActionIcon(msg.action)}
                                                </span>
                                            )}
                                            {msg.iteration && (
                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/50 text-slate-400">
                                                    #{msg.iteration}
                                                </span>
                                            )}
                                            {msg.status && msg.role === "assistant" && (
                                                <span className={`flex items-center gap-1 ${
                                                    msg.status === "success" ? "text-emerald-400" : 
                                                    msg.status === "thinking" ? "text-blue-400" :
                                                    msg.status === "pending" ? "text-yellow-400" : "text-red-400"
                                                }`}>
                                                    {msg.status === "success" ? (
                                                        <CheckCircle2 size={12} />
                                                    ) : msg.status === "thinking" ? (
                                                        <RefreshCw size={12} className="animate-spin" />
                                                    ) : msg.status === "pending" ? (
                                                        <Loader2 size={12} className="animate-spin" />
                                                    ) : (
                                                        <AlertCircle size={12} />
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                        <div
                                            className={`p-3 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "assistant"
                                                ? "bg-slate-800/80 text-slate-200 rounded-tl-sm border border-slate-700/50"
                                                : "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-tr-sm"
                                                }`}
                                        >
                                            {msg.content}
                                        </div>

                                        {/* Suggested Follow-ups */}
                                        {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mt-2">
                                                {msg.suggestedFollowUps.slice(0, 3).map((followUp, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => handleSend(followUp)}
                                                        className="text-[10px] px-2 py-1 rounded-full bg-slate-800/50 text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 border border-slate-700/50 hover:border-indigo-500/50 transition-all"
                                                    >
                                                        {followUp}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            ))}

                            {loading && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex gap-3"
                                >
                                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                                        <Bot className="w-4 h-4 text-white" />
                                    </div>
                                    <div className="bg-slate-800/80 p-3 rounded-xl rounded-tl-sm border border-slate-700/50">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2 text-slate-400">
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span className="text-xs">
                                                    {currentIteration > 0 
                                                        ? `Iteration ${currentIteration} - Processing...` 
                                                        : 'Analyzing request...'
                                                    }
                                                </span>
                                            </div>
                                            {currentIteration > 0 && (
                                                <div className="flex items-center gap-1 mt-1">
                                                    {[...Array(Math.min(currentIteration, 5))].map((_, i) => (
                                                        <div
                                                            key={i}
                                                            className="w-2 h-2 rounded-full bg-indigo-500"
                                                            style={{ opacity: 0.3 + (i / 5) * 0.7 }}
                                                        />
                                                    ))}
                                                    {currentIteration > 5 && (
                                                        <span className="text-[10px] text-slate-500">+{currentIteration - 5}</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-slate-700/50 bg-slate-900/90 backdrop-blur-sm">
                            <div className="relative flex items-center gap-2">
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Describe what you want to build..."
                                    className="flex-1 bg-slate-800/50 border border-slate-700/50 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                                    disabled={loading}
                                />
                                <button
                                    onClick={() => handleSend()}
                                    disabled={!input.trim() || loading}
                                    className={`p-2.5 rounded-xl transition-all ${input.trim() && !loading
                                        ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-500/25"
                                        : "bg-slate-800 text-slate-500 cursor-not-allowed"
                                        }`}
                                >
                                    <Send size={18} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </motion.div>
        </AnimatePresence>
    );
};

/**
 * Toggle Button Component for the Backend Chat
 */
interface BackendChatToggleProps {
    isOpen: boolean;
    onClick: () => void;
}

export const BackendChatToggle: React.FC<BackendChatToggleProps> = ({ isOpen, onClick }) => {
    return (
        <motion.button
            onClick={onClick}
            className={`
                fixed bottom-[100px] right-8 z-[99]
                w-14 h-14 rounded-2xl
                flex items-center justify-center
                shadow-2xl shadow-indigo-500/30
                transition-all duration-300
                ${isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"}
            `}
            style={{
                background: `linear-gradient(135deg, ${EntityColors.databaseModel} 0%, ${EntityColors.function} 50%, ${EntityColors.function} 100%)`,
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: isOpen ? 0 : 1, opacity: isOpen ? 0 : 1 }}
        >
            <MessageSquare className="w-6 h-6 text-white" />
            {/* Notification dot */}
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
                <span className="text-[8px] text-white font-bold">AI</span>
            </span>
        </motion.button>
    );
};

export default BackendChatPanel;

