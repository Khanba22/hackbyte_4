"use client";
import React, { useEffect, useRef, useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { Plus, ChevronDown, ChevronUp } from "lucide-react";
import { NodeData } from "@/interfaces/NodeData";
import { useFlow } from "@/context/FlowContext";
import { Property } from "@/interfaces/Property";
import PropertyView from "../PropertyView";

interface CustomNodeProps {
  id: string;
  data: NodeData;
}

const ModelNode: React.FC<CustomNodeProps> = ({ id, data }) => {
  const { nodes, edges, addEdge, metaData } = useFlow();
  const [isExpanded, setIsExpanded] = useState(true);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [newPropertyType, setNewPropertyType] = useState("String");
  const [newReference, setNewReference] = useState("");
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  const [dataTypes, setDataTypes] = useState<string[]>([
    "String",
    "Number",
    "Boolean",
    "Date",
    "Reference",
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);
  const [inputWidth, setInputWidth] = useState<number>(0);

  useEffect(()=>{
    if(metaData.fileStorage){
      setDataTypes((prev) => [...prev, "File"]);
    }else{
      setDataTypes((prev) => prev.filter(type => type !== "File")); 
    }
  },[metaData.fileStorage])

  useEffect(() => {
    if (spanRef.current) {
      setInputWidth(spanRef.current.offsetWidth + 16); // +16 for padding
    }
  }, [data.name]);

  const themeColor = data.theme || "#3b82f6";

  const handleAddProperty = () => {
    if (!newPropertyName.trim()) return;
    const newProp: Property = {
      name: newPropertyName.trim(),
      type: newPropertyType,
      reference: newPropertyType === "Reference" ? newReference : "",
    };
    if (newProp.type === "Reference") {
      const node = nodes.find((node) => node.data.name == newProp.reference);
      if(!node) {
        alert("Add Valid Object reference")
        return
      };
      addEdge(id, node?.id as string, newProp.name);
    }
    data.addProperty?.(
      newProp.name,
      newProp.type,
      newProp.reference as string
    );
    setNewPropertyName("");
    setNewPropertyType("String");
    setNewReference("");
    setIsAddingProperty(false);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md w-84 relative transition-all duration-300 hover:shadow-lg">
      {/* Main node handles */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: themeColor, border: "2px solid white" }}
        className="w-3 h-3 -translate-x-1.5"
      />
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: themeColor, border: "2px solid white" }}
        className="w-3 h-3 translate-x-1.5"
      />
      <Handle
        id={`${id}-target-center`}
        type="target"
        position={Position.Top}
        style={{
          background: themeColor,
          border: "2px solid white",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
        className="w-3 h-3 opacity-0"
      />

      {/* Header */}
      <div
        className="p-3 text-white rounded-t-lg flex justify-between items-center w-full"
        style={{ backgroundColor: themeColor }}
      >
        {/* Show linking handles in header if node is collapsed */}
        {!isExpanded && (
          <>
            {/* Outgoing (Reference properties) */}
            {data.properties.filter(p => p.type === "Reference").map((property) => (
              <Handle
                key={`out-${id}-${property.name}`}
                id={`${id}-${property.name}`}
                type="source"
                position={Position.Left}
                style={{
                  background: "#9333ea",
                  border: "2px solid white",
                  right: -4,
                }}
                className="w-2 h-2"
              />
            ))}
            {/* Incoming (edges targeting this node's property handles) */}
            {edges.filter(e => e.target === id && e.targetHandle && e.targetHandle.startsWith(`${id}-`)).map((edge) => (
              <Handle
                key={`in-${edge.id}`}
                id={edge.targetHandle}
                type="target"
                position={Position.Left}
                style={{
                  background: "#9333ea",
                  border: "2px solid white",
                  right: -4,
                }}
                className="w-2 h-2"
              />
            ))}
          </>
        )}
        <div className="relative">
          <input
            ref={inputRef}
            value={data.name || ""}
            onChange={(e) => data.updateNodeName?.(id, e.target.value)}
            placeholder="Model Name"
            className="text-white text-sm px-1 py-0.5"
            style={{
              borderColor: `${themeColor}80`,
              width: inputWidth ? `${inputWidth}px` : "60px",
              minWidth: "60px",
              background: "transparent",
            }}
          />
          {/* Hidden span to measure text width */}
          <span
            ref={spanRef}
            className="invisible absolute left-0 top-0 text-sm px-1 py-0.5"
            style={{
              fontFamily: "inherit",
              fontSize: "inherit",
              fontWeight: "inherit",
              whiteSpace: "pre",
            }}
          >
            {data.name || "Model Name"}
          </span>
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1 rounded-full transition-colors duration-200 w-fit"
          style={{ backgroundColor: `${themeColor}90` }}
        >
          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {/* Body */}
      {isExpanded && (
        <div className="p-3">
          <div className="flex justify-between items-center mb-3">
            <div className="text-sm font-medium text-gray-700">Properties</div>
            <button
              onClick={() => setIsAddingProperty(!isAddingProperty)}
              className="text-xs py-1 px-2 text-white rounded-full flex items-center justify-center transition-colors duration-200"
              style={{ backgroundColor: themeColor }}
            >
              <Plus size={12} className="mr-1" /> Add Property
            </button>
          </div>

          <PropertyView
            properties={data.properties}
            nodeId={id}
            handleUpdateProperty={(p) => {
              const properties = data.properties.map((property) =>
                p.name === property.name ? p : property
              );
              data.updateProperty?.(id, properties);
            }}
            handleDeleteProperty={(name) => data.removeProperty?.(name)}
          />

          {isAddingProperty && (
            <div className="mt-3 pt-3 border-t border-gray-200 bg-gray-50 p-3 rounded-lg">
              <div className="text-xs font-medium text-gray-700 mb-2">
                New Property
              </div>
              <input
                value={newPropertyName}
                onChange={(e) => setNewPropertyName(e.target.value)}
                placeholder="Property name"
                className="text-xs p-2 border border-gray-200 rounded-md w-full mb-2 focus:ring-2 outline-none"
                style={{ borderColor: themeColor }}
              />
              <select
                value={newPropertyType}
                onChange={(e) => setNewPropertyType(e.target.value)}
                className="text-xs p-2 border border-gray-200 rounded-md w-full mb-2 focus:ring-2 outline-none"
                style={{ borderColor: themeColor }}
              >
                {dataTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
              {newPropertyType === "Reference" && (
                <select
                  value={newReference}
                  onChange={(e) => setNewReference(e.target.value)}
                  className="text-xs p-2 border border-gray-200 rounded-md w-full mb-2 focus:ring-2 outline-none"
                  style={{ borderColor: themeColor }}
                >
                  <option value="">Select Reference</option>
                  {nodes.filter(node=>node.data.name != data.name).map((node) => (
                    <option key={node.id}>{node.data.name}</option>
                  ))}
                </select>
              )}
              <div className="flex space-x-2 mt-2">
                <button
                  onClick={handleAddProperty}
                  className="flex-1 text-xs py-1.5 px-3 text-white rounded-md flex items-center justify-center transition-colors duration-200"
                  style={{ backgroundColor: "#22c55e" }} // green-500
                >
                  <Plus size={12} className="mr-1" /> Add
                </button>
                <button
                  onClick={() => setIsAddingProperty(false)}
                  className="flex-1 text-xs py-1.5 px-3 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-md transition-colors duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ModelNode;
