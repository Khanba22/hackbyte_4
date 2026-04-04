
import React, { useState, useEffect } from "react";
import { BackendModel } from "@/data/backendViewData";
import { X, Check } from "lucide-react";

interface ModelGroupCreationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (name: string, selectedModelIds: string[]) => void;
    availableModels: BackendModel[];
}

export const ModelGroupCreationModal: React.FC<ModelGroupCreationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    availableModels,
}) => {
    const [groupName, setGroupName] = useState("");
    const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setGroupName("");
            setSelectedModelIds([]);
            setError(null);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleToggleModel = (modelId: string) => {
        setSelectedModelIds((prev) =>
            prev.includes(modelId)
                ? prev.filter((id) => id !== modelId)
                : [...prev, modelId]
        );
    };

    const handleSelectAll = () => {
        if (selectedModelIds.length === availableModels.length) {
            setSelectedModelIds([]);
        } else {
            setSelectedModelIds(availableModels.map((m) => m.id));
        }
    };

    const handleConfirm = () => {
        if (!groupName.trim()) {
            setError("Please enter a group name");
            return;
        }
        if (selectedModelIds.length < 2) {
            setError("Please select at least 2 models to group");
            return;
        }
        onConfirm(groupName, selectedModelIds);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
            <div className="bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded-xl shadow-2xl w-[500px] max-h-[80vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-4 border-b border-[var(--primaryBorder)] flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-[var(--primaryText)]">
                        Create Model Group
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-[var(--hoverBackground)] rounded-full transition-colors text-[var(--primaryText)]"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* content */}
                <div className="p-4 flex-1 overflow-y-auto">
                    {/* Group Name Input */}
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-[var(--primaryText)] mb-2">
                            Group Name
                        </label>
                        <input
                            type="text"
                            value={groupName}
                            onChange={(e) => {
                                setGroupName(e.target.value);
                                setError(null);
                            }}
                            placeholder="e.g., User Management, E-commerce Core"
                            className="w-full p-2 rounded-lg border border-[var(--primaryBorder)] bg-[var(--hoverBackground)] text-[var(--primaryText)] focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:opacity-50"
                            autoFocus
                        />
                    </div>

                    {/* Model Selection */}
                    <div className="mb-2 flex justify-between items-center">
                        <label className="block text-sm font-medium text-[var(--primaryText)]">
                            Select Models
                        </label>
                        <button
                            onClick={handleSelectAll}
                            className="text-xs text-blue-500 hover:text-blue-400 font-medium px-2 py-1 rounded hover:bg-blue-500/10 transition-colors"
                        >
                            {selectedModelIds.length === availableModels.length ? "Deselect All" : "Select All"}
                        </button>
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                        {availableModels.length === 0 ? (
                            <div className="text-sm text-[var(--primaryText)] opacity-60 italic py-4 text-center border border-dashed border-[var(--primaryBorder)] rounded-lg">
                                No ungrouped models available.
                            </div>
                        ) : (
                            availableModels.map((model) => (
                                <div
                                    key={model.id}
                                    onClick={() => handleToggleModel(model.id)}
                                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${selectedModelIds.includes(model.id)
                                            ? "bg-blue-500/10 border-blue-500/50"
                                            : "bg-[var(--hoverBackground)] border-transparent hover:border-[var(--primaryBorder)]"
                                        }`}
                                >
                                    <div
                                        className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${selectedModelIds.includes(model.id)
                                                ? "bg-blue-500 border-blue-500"
                                                : "border-[var(--primaryBorder)] bg-[var(--primaryBackground)]"
                                            }`}
                                    >
                                        {selectedModelIds.includes(model.id) && (
                                            <Check size={12} className="text-white" />
                                        )}
                                    </div>
                                    <span className="text-sm text-[var(--primaryText)] font-medium">
                                        {model.name}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>

                    {error && (
                        <div className="mt-4 text-sm text-red-500 font-medium px-3 py-2 bg-red-500/10 rounded-lg flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                            {error}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[var(--primaryBorder)] flex justify-end gap-3 rounded-b-xl bg-[var(--primaryBackground)]">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-[var(--primaryText)] hover:bg-[var(--hoverBackground)] rounded-lg transition-colors border border-transparent"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!groupName.trim() || selectedModelIds.length < 2}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                        Merge Models
                    </button>
                </div>
            </div>
        </div>
    );
};
