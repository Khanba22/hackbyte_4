"use client";
import React, { useMemo, useCallback } from "react";
import { Handle, Position } from "@xyflow/react";
import { Expand, Shrink, ChevronRight, Split } from "lucide-react";
import { ModelGroupNodeDataInterface } from "@/interfaces/uiNodeInterfaces/ModelGroupNodeInterface";
import { EntityColors } from "@/constants/backend/entityColors";
import { VisualDesignSchema } from "@/constants/backend/visualDesignSchema";

interface CustomNodeProps {
    id: string;
    data: ModelGroupNodeDataInterface;
}

const BackendModelGroupNodeComponent: React.FC<CustomNodeProps> = ({ id, data }) => {
    const modelGroup = data.modelGroup;
    const isExpanded = (data.isExpanded ?? modelGroup.ui?.isExpanded) ?? true;
    const models = data.models || [];

    // Memoize expenses
    const themeColor = useMemo(() => EntityColors.databaseModel, []);

    // Handler to toggle expansion state
    const handleToggleExpand = useCallback(() => {
        if (data.setModelGroupExpanded) {
            data.setModelGroupExpanded(id, !isExpanded);
        }
    }, [id, isExpanded, data]);

    // Handler to ungroup
    const handleUngroup = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        if (data.onUngroup) {
            data.onUngroup();
        }
    }, [data]);

    return (
        <div
            className={`bg-[var(--primaryBackground)] border-2 rounded-xl shadow-lg relative transition-all duration-300 ease-out ${isExpanded ? 'w-72 scale-100' : 'w-auto inline-block scale-95'} hover:shadow-xl`}
            style={{
                borderColor: themeColor,
                boxShadow: `0 4px 8px -2px ${themeColor}30, 0 2px 4px -1px ${themeColor}20`,
            }}
        >
            {/* 
         Manage Handles: 
         - We need a source handle for each model to maintain connections. 
         - If Expanded: Position them next to the model item.
         - If Collapsed: Stack them all on the right side.
      */}
            {models.map((model, index) => {
                // Handle ID: Matches the original model handle ID expected by edges
                // Original Model Node Handle ID: `${nodeId}-model-source` where nodeId is `model-${model.id}`
                const nodeId = `model-${model.id}`;
                const sourceHandleId = `${nodeId}-model-source`;

                // Calculate position style
                const handleStyle: React.CSSProperties = {
                    background: themeColor,
                    width: "10px",
                    height: "10px",
                    border: "2px solid white",
                    zIndex: 10,
                };

                if (isExpanded) {
                    // In expanded mode, we'll position these relative to the list items.
                    // Since we can't easily calculate absolute pixel top for each item in a dynamic list from here without refs,
                    // we will render the Handle INSIDE the map loop below in the JSX.
                    // BUT, React Flow handles inside scrolling divs sometimes have issues. 
                    // Standard practice: Render handles absolute relative to node. 
                    // However, putting them inside the list item div works for simple nodes usually.
                    // Let's try rendering them inside the list items.
                    return null; // Will render in Body
                } else {
                    // Collapsed: Stack them on the Right Center
                    return (
                        <Handle
                            key={model.id}
                            type="source"
                            position={Position.Right}
                            id={sourceHandleId}
                            style={{
                                ...handleStyle,
                                top: "50%",
                                right: "-5px",
                                position: "absolute",
                                opacity: index === 0 ? 1 : 0, // Only show one visual handle, but keep others interactive/presnt
                                pointerEvents: "none", // Prevent capturing all clicks if stacked? No, edges need to point here.
                            }}
                        />
                    );
                }
            })}

            {isExpanded ? (
                <>
                    {/* Header */}
                    <div
                        className="p-3 text-white rounded-t-lg w-full relative overflow-hidden flex justify-between items-center"
                        style={{ backgroundColor: themeColor }}
                    >
                        <div className="flex items-center gap-2">
                            {React.createElement(VisualDesignSchema.databaseModel.icon, {
                                size: 18,
                                className: "drop-shadow-sm"
                            })}
                            <div className="flex flex-col">
                                <span className="text-sm font-bold leading-tight">{modelGroup.name || "Model Group"}</span>
                                <span className="text-xs opacity-80">{models.length} Models</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={handleUngroup}
                                className="p-1 rounded-full cursor-pointer hover:bg-white/20 transition-colors"
                                title="Ungroup Models"
                            >
                                <Split size={14} />
                            </button>
                            <button
                                onClick={handleToggleExpand}
                                className="p-1 rounded-full cursor-pointer hover:bg-white/20 transition-colors"
                            >
                                <Shrink size={14} />
                            </button>
                        </div>
                    </div>

                    {/* Body: List of Models */}
                    <div className="bg-[var(--primaryBackground)] p-2 space-y-1 max-h-[400px] overflow-y-auto rounded-b-lg">
                        {models.map(model => (
                            <div key={model.id} className="relative flex items-center justify-between p-2 rounded hover:bg-[var(--hoverBackground)] border border-transparent hover:border-[var(--primaryBorder)] group">
                                <span className="text-sm text-[var(--primaryText)] font-medium truncate pr-4">
                                    {model.name}
                                </span>

                                {/* Handle for this model */}
                                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2">
                                    <Handle
                                        type="source"
                                        position={Position.Right}
                                        id={`${`model-${model.id}`}-model-source`}
                                        style={{
                                            background: themeColor,
                                            width: "10px",
                                            height: "10px",
                                            border: "2px solid white",
                                            boxShadow: "0 0 0 1px rgba(0,0,0,0.1)",
                                            position: "static", // Override absolute
                                            transform: "none"
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                // Collapsed View
                <div
                    className="p-3 flex items-center gap-3 cursor-pointer"
                    onClick={handleToggleExpand}
                >
                    <div className="p-2 rounded-lg bg-white/20">
                        {React.createElement(VisualDesignSchema.databaseModel.icon, {
                            size: 20,
                            className: "text-[var(--primaryText)]",
                            style: { color: themeColor }
                        })}
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-[var(--primaryText)]">{modelGroup.name || "Model Group"}</span>
                        <span className="text-xs text-[var(--primaryText)] opacity-60">{models.length} models</span>
                    </div>

                    <div className="flex items-center gap-1 ml-2">
                        <button
                            onClick={(e) => { e.stopPropagation(); handleUngroup(e); }}
                            className="p-1 rounded-full hover:bg-[var(--hoverBackground)] text-[var(--primaryText)] opacity-60 hover:opacity-100"
                            title="Ungroup"
                        >
                            <Split size={14} />
                        </button>
                        <Expand size={14} className="text-[var(--primaryText)] opacity-60" />
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(BackendModelGroupNodeComponent);
