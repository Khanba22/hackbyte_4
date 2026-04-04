"use client";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { ChevronDown, ChevronRight, ChevronUp, Expand, Shrink, Trash, Merge, LayoutGrid } from "lucide-react";
import { EntityColors, generateColorPalette } from "@/constants/backend/entityColors";
import { VisualDesignSchema } from "@/constants/backend/visualDesignSchema";

interface BackendModelNodeData {
  label: string;
  name: string;
  schema: Record<string, string>;
  functions: Array<{
    id: string;
    method: string;
    name: string;
    description: string;
    steps: string[];
  }>;
  theme?: string;
  isExpanded?: boolean;
  updateModelName?: (nodeId: string, name: string) => void;
  deleteModel?: (nodeId: string) => void;
  setModelExpanded?: (nodeId: string, expanded: boolean) => void;
  onGroupModels?: () => void;
}

// @ts-ignore - NodeProps type constraint issue with custom data types
const BackendModelNode: React.FC<NodeProps<BackendModelNodeData>> = ({ data, id }) => {
  const [isSchemaExpanded, setIsSchemaExpanded] = useState(false);
  const modelData = data as unknown as BackendModelNodeData;
  const nodeId = String(id);
  const functionCount = modelData.functions?.length || 0;
  const schemaEntries = Object.entries(modelData.schema || {});
  const isExpanded = modelData.isExpanded ?? true;
  // Memoize expensive calculations
  const themeColor = useMemo(() => EntityColors.databaseModel, []);
  const colors = useMemo(() => generateColorPalette(themeColor), [themeColor]);

  const inputRef = useRef<HTMLInputElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);
  const [inputWidth, setInputWidth] = useState<number>(0);

  // Update input width when name changes
  useEffect(() => {
    if (spanRef.current) {
      setInputWidth(spanRef.current.offsetWidth + 16);
    }
  }, [modelData.name]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (modelData.updateModelName) {
      modelData.updateModelName(nodeId, e.target.value);
    }
  };

  return (
    <div
      className={`bg-[] border-2 rounded-lg shadow-lg relative transition-all duration-300 ease-out ${isExpanded ? 'w-84 scale-100' : 'w-auto inline-block scale-95'} hover:shadow-xl`}
      style={{
        borderColor: colors.primary,
        boxShadow: `0 4px 6px -1px ${colors.primary}20, 0 2px 4px -1px ${colors.primary}10`,
      }}
    >
      {isExpanded ? (
        <>
          {/* Single source handle at bottom center for model connections to endpoints - Enhanced */}
          <Handle
            type="source"
            position={Position.Bottom}
            id={`${nodeId}-model-source`}
            title="Connect to Endpoints/Functions"
            style={{
              background: themeColor,
              width: "14px",
              height: "14px",
              border: "3px solid white",
              bottom: "-7px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 10,
              boxShadow: `0 2px 4px ${themeColor}60, 0 0 0 2px ${themeColor}20`
            }}
          />


          {/* Header */}
          <div
            className="p-3 text-white rounded-t-lg flex justify-between items-center w-full relative overflow-hidden cursor-pointer"
            style={{ backgroundColor: themeColor }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (modelData.setModelExpanded) {
                modelData.setModelExpanded(nodeId, false);
              }
            }}
          >

            <div className="flex items-center gap-2 flex-1 relative z-10">
              {React.createElement(VisualDesignSchema.databaseModel.icon, {
                size: 20,
                className: "drop-shadow-sm"
              })}
              <div className="relative">
                <input
                  ref={inputRef}
                  value={modelData.name || ""}
                  onChange={handleNameChange}
                  placeholder="Model Name"
                  className="text-white text-sm px-1 py-0.5"
                  style={{
                    borderColor: `${themeColor}80`,
                    width: inputWidth ? `${inputWidth}px` : "100px",
                    minWidth: "100px",
                    background: "transparent",
                  }}
                />
                <span
                  ref={spanRef}
                  className="invisible text-white absolute left-0 top-0 text-sm px-1 py-0.5"
                  style={{
                    fontFamily: "inherit",
                    fontSize: "inherit",
                    fontWeight: "inherit",
                    whiteSpace: "pre",
                  }}
                >
                  {modelData.name || "Model Name"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {modelData.onGroupModels && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    modelData.onGroupModels?.();
                  }}
                  className="p-1 rounded-full cursor-pointer transition-colors duration-200 w-fit hover:bg-white/20"
                  style={{ backgroundColor: `${themeColor}90` }}
                  aria-label="Group Models"
                  title="Group all models into a single entity"
                >
                  <Merge size={14} />
                </button>
              )}
              <button
                onClick={() => {
                  console.log("collapse model");
                  if (modelData.setModelExpanded) {
                    modelData.setModelExpanded(nodeId, false);
                  }
                }}
                className="p-1 rounded-full cursor-pointer transition-colors duration-200 w-fit"
                style={{ backgroundColor: `${themeColor}90` }}
                aria-label="Collapse"
              >
                <Shrink size={18} />
              </button>
              {modelData.deleteModel && (
                <button
                  onClick={() => modelData.deleteModel!(nodeId)}
                  className="p-1 rounded-md text-xs cursor-pointer"
                  aria-label="Delete model"
                >
                  <Trash size={18} className="text-white" strokeWidth={2.5} />
                </button>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="p-3" style={{ backgroundColor: colors.background }}>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-medium" style={{ color: colors.text }}>Schema</div>
              {schemaEntries.length > 0 && (
                <button
                  onClick={() => setIsSchemaExpanded(!isSchemaExpanded)}
                  className="p-1 hover:bg-[var(--hoverBackground)] rounded transition-colors"
                  title={isSchemaExpanded ? "Collapse Schema" : "Expand Schema"}
                >
                  {isSchemaExpanded ? (
                    <ChevronUp size={16} className="text-[var(--primaryText)]" />
                  ) : (
                    <ChevronDown size={16} className="text-[var(--primaryText)]" />
                  )}
                </button>
              )}
            </div>

            {isSchemaExpanded && schemaEntries.length > 0 && (
              <div className="mt-2 p-3 bg-[var(--hoverBackground)] rounded text-xs max-h-60 overflow-y-auto border border-[var(--primaryBorder)]">
                <div className="font-semibold mb-2 text-[var(--primaryText)]">Full Schema:</div>
                <div className="space-y-1.5 text-[var(--primaryText)] opacity-80">
                  {schemaEntries.map(([key, value]) => (
                    <div key={key} className="flex items-start gap-2">
                      <span className="font-medium min-w-[120px]">{key}:</span>
                      <span className="opacity-70 break-words flex-1">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        // Collapsed view - Enhanced with more information
        <div
          className="relative flex flex-col items-start px-3 py-2.5 rounded-xl overflow-visible cursor-pointer select-none min-w-[160px] transition-all duration-300 ease-out hover:scale-[1.02] border-2 shadow-md"
          onClick={() => {
            if (modelData.setModelExpanded) {
              modelData.setModelExpanded(nodeId, true);
            }
          }}
          aria-label="Expand model"
          style={{
            backgroundColor: themeColor,
            borderColor: colors.dark,
            boxShadow: `0 4px 6px ${colors.primary}40, 0 2px 4px ${colors.primary}20`,
          }}
        >
          {/* Top row: Icon, name, expand button */}
          <div className="flex items-center justify-between w-full mb-1.5">
            <div className="flex items-center gap-2">
              {React.createElement(VisualDesignSchema.databaseModel.icon, {
                size: 16,
                className: "text-white drop-shadow-sm"
              })}
              <span className="text-white text-sm font-semibold truncate flex-1">
                {modelData.name || "Model"}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                if (modelData.setModelExpanded) {
                  modelData.setModelExpanded(nodeId, true);
                }
              }}
              aria-label="Expand"
              className="rounded-full p-1 cursor-pointer transition-all duration-200 hover:bg-white/20 z-20 ml-2"
            >
              <Expand size={14} className="text-white" />
            </button>
          </div>

          {/* Schema and function info */}
          <div className="flex items-center gap-3 text-white/80 text-xs w-full">
            <span className="flex items-center gap-1">
              <ChevronRight size={12} />
              {schemaEntries.length} propert{schemaEntries.length !== 1 ? 'ies' : 'y'}
            </span>
            {functionCount > 0 && (
              <span className="flex items-center gap-1">
                <ChevronRight size={12} />
                {functionCount} function{functionCount !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export default React.memo(BackendModelNode, (prevProps, nextProps) => {
  const prevData = prevProps.data as unknown as BackendModelNodeData;
  const nextData = nextProps.data as unknown as BackendModelNodeData;

  // Check if expanded state changed
  if (prevData.isExpanded !== nextData.isExpanded) return false;

  // Check if model properties changed
  if (
    prevData.name !== nextData.name ||
    prevData.label !== nextData.label
  ) {
    return false;
  }

  // Check schema
  const prevSchemaKeys = Object.keys(prevData.schema || {});
  const nextSchemaKeys = Object.keys(nextData.schema || {});
  if (prevSchemaKeys.length !== nextSchemaKeys.length ||
    prevSchemaKeys.some(key => prevData.schema[key] !== nextData.schema[key])) {
    return false;
  }

  // Check functions array
  const prevFunctions = prevData.functions || [];
  const nextFunctions = nextData.functions || [];
  if (prevFunctions.length !== nextFunctions.length) {
    return false;
  }

  // Check callbacks
  if (prevData.updateModelName !== nextData.updateModelName ||
    prevData.deleteModel !== nextData.deleteModel ||
    prevData.setModelExpanded !== nextData.setModelExpanded ||
    prevData.onGroupModels !== nextData.onGroupModels) {
    return false;
  }

  return true;
});

