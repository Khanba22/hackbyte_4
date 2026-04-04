"use client";
import React, { useEffect, useRef, useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { Plus, Expand, Shrink, Trash, Lock } from "lucide-react";
import { ModelNodeDataInterface } from "@/interfaces/uiNodeInterfaces/ModelNodeInterface";
import { useFlow } from "@/context/FlowContext";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces";
import ModelPropertyView from "./ModelPropertyView";
import { useModelNodeStore } from "@/stores/modelNodeStore";

interface CustomNodeProps {
  id: string;
  data: ModelNodeDataInterface;
}

const ModelNodeComponent: React.FC<CustomNodeProps> = ({ id, data }) => {
  // Store access for actions and collections
  const updateModelNodeName = useModelNodeStore((state) => state.updateModelNodeName);
  const addModelProperty = useModelNodeStore((state) => state.addModelProperty);
  const setModelNodeProperties = useModelNodeStore((state) => state.setModelNodeProperties);
  const removeModelProperty = useModelNodeStore((state) => state.removeModelProperty);
  const edges = useModelNodeStore((state) => state.edges);
  const modelNodes = useModelNodeStore((state) => state.modelNodes);

  // Subscribe to the specific node from store for reactive updates
  // Find the node from the array to ensure proper reactivity
  const storeNode = modelNodes.find((node) => node.id === id);

  const { addEdge, metaData, deleteModel } = useFlow();

  // Use store node as source of truth, fallback to ReactFlow data prop
  const nodeData = storeNode?.data || data;
  const setModelNodeExpanded = useModelNodeStore((state) => state.setModelNodeExpanded);
  const isExpanded = (nodeData as any).isExpanded ?? true;
  const [newPropertyName, setNewPropertyName] = useState("");
  const [newPropertyType, setNewPropertyType] = useState(ModelPropertyType.String);
  const [newReference, setNewReference] = useState("");
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  // Always include File type in the list
  const dataTypes: ModelPropertyType[] = [
    ModelPropertyType.String,
    ModelPropertyType.Integer,
    ModelPropertyType.Float,
    ModelPropertyType.Boolean,
    ModelPropertyType.Date,
    ModelPropertyType.Reference,
    ModelPropertyType.File,
  ];
  const inputRef = useRef<HTMLInputElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);
  const [inputWidth, setInputWidth] = useState<number>(0);
  const [showFileTooltip, setShowFileTooltip] = useState(false);
  const [modelNameError, setModelNameError] = useState<string | null>(null);
  const [isEditingModelName, setIsEditingModelName] = useState(false);

  const handlePropertyTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedType = e.target.value as ModelPropertyType;

    // If File type is selected but file storage is not enabled, prevent selection and trigger settings
    if (selectedType === ModelPropertyType.File && !metaData.fileStorage) {
      // Reset to previous type
      e.target.value = newPropertyType;
      const proceed = window.confirm(
        "File type requires file storage to be enabled. Would you like to open metadata settings to enable file storage?"
      );
      if (proceed) {
        // Dispatch custom event to open settings modal (Workspace component will listen)
        window.dispatchEvent(new CustomEvent('openSettings', { detail: { section: 'storage' } }));
      }
      return;
    }

    setNewPropertyType(selectedType);
  };

  // Update input width when name changes
  useEffect(() => {
    if (spanRef.current) {
      setInputWidth(spanRef.current.offsetWidth + 16); // +16 for padding
    }
  }, [nodeData.name]);

  const inputChangeHandler = (e: React.ChangeEvent<HTMLInputElement>, nodeId: string) => {
    const value = e.target.value;
    setIsEditingModelName(true);

    // Validate in real-time
    if (!value.trim()) {
      setModelNameError("Model name cannot be empty");
      return;
    }

    // Check if matches any property name
    const conflictingProperty = nodeData.properties.find(
      (p) => p.name.toLowerCase() === value.trim().toLowerCase()
    );

    if (conflictingProperty) {
      setModelNameError("Model name cannot match a property name in this model");
      return;
    }

    setModelNameError(null);

    // Update the node name directly through Zustand store
    const result = updateModelNodeName(nodeId, value);

    if (!result.success && result.error) {
      setModelNameError(result.error);
    } else {
      setModelNameError(null);
    }
  };

  const handleModelNameBlur = () => {
    setIsEditingModelName(false);
    if (modelNameError) {
      // Reset to original name if there's an error
      if (inputRef.current) {
        inputRef.current.value = nodeData.name || "";
      }
      setModelNameError(null);
    }
  };

  const themeColor = nodeData.theme || "#3b82f6";

  const handleAddProperty = () => {
    if (!newPropertyName.trim()) return;
    const newProp: ModelPropertyInterface = {
      name: newPropertyName.trim(),
      type: newPropertyType,
      reference: newPropertyType === ModelPropertyType.Reference ? newReference : "",
    };
    if (newProp.type === ModelPropertyType.Reference) {
      const targetModelNode = modelNodes.find((node) => node.data.name == newProp.reference);
      if (!targetModelNode) {
        alert("Add Valid Object reference")
        return
      };
      addEdge(id, targetModelNode.id as string, newProp.name);
    }
    // Use Zustand store function directly
    addModelProperty(id, newProp, true);

    setNewPropertyName("");
    setNewPropertyType(ModelPropertyType.String);
    setNewReference("");
    setIsAddingProperty(false);
  };

  const handlePropertyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // Remove all whitespace first
    value = value.replace(/\s+/g, '');

    // Remove invalid characters
    value = value.replace(/[^a-zA-Z0-9_$]/g, '');

    // Ensure the first character is valid (letter, _ or $)
    if (!/^[a-zA-Z_$]/.test(value)) {
      value = value.replace(/^[^a-zA-Z_$]+/, '');
    }

    setNewPropertyName(value);
  };


  return (
    <div
      className={`group relative transition-all duration-300 ease-out border rounded-lg border-black ${isExpanded ? 'w-auto' : 'w-auto'}`}
    >
      {/* <div className={`absolute -inset-[1px] rounded-xl bg-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-sm pointer-events-none`} /> */}

      <div className={`relative bg-white rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden ${isExpanded ? 'min-w-[21rem] w-auto scale-100' : 'scale-100'}`}>
        <Handle
          id={`${id}-target-center`}
          type="target"
          position={Position.Left}
          isConnectableStart={false}
          style={{
            background: "transparent",
            border: "none",
            width: 1,
            height: 1,
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 50,
          }}
          className="opacity-0"
        />

        {
          isExpanded ? (
            <>
              {/* Header */}
              < div
                className="px-4 py-3 flex justify-between items-center "
                style={{
                  backgroundColor: themeColor,
                }}
              >
                <div className="flex-1 min-w-0 mr-4">
                  <div className="relative group/input flex flex-col">
                    <input
                      ref={inputRef}
                      value={nodeData.name || ""}
                      onChange={(e) => inputChangeHandler(e, id)}
                      onBlur={handleModelNameBlur}
                      placeholder="Model Name"
                      className={`text-white font-bold text-lg bg-transparent border-none focus:outline-none w-full placeholder-white/50 ${modelNameError ? 'border-b-2 border-red-400' : ''
                        }`}
                    />
                    {modelNameError && (
                      <span className="text-xs text-red-200 mt-1 absolute top-full left-0 bg-red-600/90 px-2 py-1 rounded z-50 whitespace-nowrap">
                        {modelNameError}
                      </span>
                    )}
                    <span className="absolute right-0 top-1/2 -translate-y-1/2 opacity-0 group-hover/input:opacity-100 transition-opacity duration-200 pointer-events-none">
                      <span className="text-white/60 text-[10px]">✎</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setModelNodeExpanded(id, false)}
                    className="text-white/70 hover:text-white transition-colors"
                    aria-label="Collapse"
                  >
                    <Shrink size={20} strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={() => deleteModel(id)}
                    className="text-white/70 hover:text-white transition-colors"
                    aria-label="Delete model"
                  >
                    <Trash size={20} strokeWidth={2.5} />
                  </button>
                </div>
              </div >

              {/* Body */}
              < div className="bg-[#ebebeb] px-1" >
                <div className="divide-y divide-gray-100">
                  <ModelPropertyView
                    properties={nodeData.properties}
                    nodeId={id}
                    handleUpdateProperty={(p) => {
                      const properties = nodeData.properties.map((property) =>
                        p.name === property.name ? p : property
                      );
                      setModelNodeProperties(id, properties);
                    }}
                    handleDeleteProperty={(name) => removeModelProperty(id, name)}
                  />
                </div>

                {/* Add Property Button Area */}
                <div className="p-2 border-t border-gray-100">
                  {!isAddingProperty ? (
                    <button
                      onClick={() => setIsAddingProperty(true)}
                      className="w-full py-2 flex items-center justify-center gap-2 text-xs font-medium text-gray-500 hover:text-[var(--primaryText)] hover:bg-gray-50 rounded-md transition-colors"
                    >
                      <Plus size={14} />
                      Add Property
                    </button>
                  ) : (
                    <div className="p-2 bg-gray-50 rounded-lg animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="space-y-2">
                        <input
                          value={newPropertyName}
                          onChange={(e) => handlePropertyNameChange(e)}
                          placeholder="Property Name"
                          className="text-sm px-3 py-2 border border-gray-200 rounded-md w-full focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white"
                          autoFocus
                        />

                        <div className="flex gap-2">
                          <div
                            className="relative flex-1"
                            onMouseEnter={() => !metaData.fileStorage && setShowFileTooltip(true)}
                            onMouseLeave={() => setShowFileTooltip(false)}
                          >
                            <select
                              value={newPropertyType}
                              onChange={handlePropertyTypeChange}
                              className="text-sm px-3 py-2 border border-gray-200 rounded-md w-full focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white appearance-none cursor-pointer"
                            >
                              {dataTypes.map((type) => {
                                const isFileDisabled = type === ModelPropertyType.File && !metaData.fileStorage;
                                return (
                                  <option
                                    key={type}
                                    disabled={isFileDisabled}
                                    value={type}
                                    className={isFileDisabled ? "text-gray-400" : ""}
                                  >
                                    {isFileDisabled ? `🔒 ${type}` : type}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          {newPropertyType === ModelPropertyType.Reference && (
                            <div className="relative flex-1">
                              <select
                                value={newReference}
                                onChange={(e) => setNewReference(e.target.value)}
                                className="text-sm px-3 py-2 border border-gray-200 rounded-md w-full focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white appearance-none cursor-pointer"
                              >
                                <option value="">Ref Model</option>
                                {modelNodes.filter(node => node.data.name != nodeData.name).map((node) => (
                                  <option key={node.id} value={node.data.name}>{node.data.name}</option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={handleAddProperty}
                            disabled={!newPropertyName.trim()}
                            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors ${newPropertyName.trim()
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                              }`}
                          >
                            Add
                          </button>
                          <button
                            onClick={() => setIsAddingProperty(false)}
                            className="flex-1 py-1.5 px-3 rounded-md text-xs font-medium bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div >
            </>
          ) : (
            <div
              className="flex flex-col items-center p-1 cursor-pointer"
              onClick={() => setModelNodeExpanded(id, true)}
            >
              <div
                className="w-14 h-14 rounded-lg flex items-center justify-center shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105 relative group/icon"
                style={{
                  backgroundColor: themeColor,
                }}
              >
                <div className="text-white font-bold text-xl select-none">
                  {nodeData.name ? nodeData.name.charAt(0).toUpperCase() : "M"}
                </div>

                {metaData.rbac?.enabled && nodeData.properties.some(p => p.access && p.access.length > 0) && (
                  <div className="absolute -top-1 -right-1 bg-red-500 rounded-full p-0.5 shadow-sm border border-white/20 z-10">
                    <Lock size={10} className="text-white" strokeWidth={3} />
                  </div>
                )}

                <div className="absolute inset-0 bg-black/10 rounded-lg flex items-center justify-center opacity-0 group-hover/icon:opacity-100 transition-opacity duration-200">
                  <Expand size={20} className="text-white drop-shadow-md" />
                </div>

                {nodeData.properties.filter(p => p.type === ModelPropertyType.Reference).map((property) => (
                  <Handle
                    key={`out-${id}-${property.name}`}
                    id={`${id}-${property.name}`}
                    type="source"
                    position={Position.Right}
                    style={{
                      background: "#9333ea",
                      border: "2px solid white",
                      width: 8,
                      height: 8,
                      right: -4,
                    }}
                  />
                ))}
                {edges.filter(e => e.target === id && e.targetHandle && e.targetHandle.startsWith(`${id}-`)).map((edge) => (
                  <Handle
                    key={`in-${edge.id}`}
                    id={edge.targetHandle}
                    type="target"
                    position={Position.Left}
                    style={{
                      background: "#9333ea",
                      border: "2px solid white",
                      width: 8,
                      height: 8,
                      left: -4,
                    }}
                  />
                ))}
              </div>
              <div className="mt-2 px-2 py-1 bg-white/90 backdrop-blur-sm rounded-md shadow-sm border border-gray-200/50">
                <span className="text-xs font-medium text-gray-700 max-w-[100px] truncate block text-center">
                  {nodeData.name || "Model"}
                </span>
              </div>
            </div>
          )}
      </div >
    </div >
  );
};

export default ModelNodeComponent;
