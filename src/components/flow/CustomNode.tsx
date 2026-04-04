"use client";
import React, {  useState } from "react";
import { Handle, Position } from "@xyflow/react";
import {
  Plus,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { NodeData } from "@/interfaces/NodeData";
import { useFlow } from "@/context/FlowContext";
import { Property } from "@/interfaces/Property";
import PropertyView from "./PropertyView";


interface CustomNodeProps {
  id: string;
  data: NodeData;
}

const CustomNode: React.FC<CustomNodeProps> = ({ id, data }) => {
  const { nodes, addEdge } = useFlow();
  const [isExpanded, setIsExpanded] = useState(true);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [newPropertyType, setNewPropertyType] = useState("String");
  const [newReference, setNewReference] = useState("");
  const [isAddingProperty, setIsAddingProperty] = useState(false);

  const dataTypes = [
    "String",
    "Number",
    "Date",
    "Boolean",
    "ObjectId",
    "Array",
    "Map",
    "Buffer",
    "Mixed",
  ];

  const handleAddProperty = () => {
    if (!newPropertyName.trim()) return;
    const newProp: Property = {
      name: newPropertyName.trim(),
      type: newPropertyType,
      reference: newPropertyType === "ObjectId" ? newReference : "",
    };
    console.log(newProp)
    if (newProp.type === "ObjectId") {
      const node = nodes.find((node) => node.data.name == newProp.reference);
      addEdge(id,node?.id as string,newProp.name);
    }
    data.addProperty?.(
      newProp.name as string,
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
      {/* Main node handles (general connection points) */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: "#3b82f6", border: "2px solid white" }}
        className="w-3 h-3 -translate-x-1.5"
      />
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: "#3b82f6", border: "2px solid white" }}
        className="w-3 h-3 translate-x-1.5"
      />

      {/* Center target handle for receiving connections */}
      <Handle
        id={`${id}-target-center`}
        type="target"
        position={Position.Top}
        style={{
          background: "#3b82f6",
          border: "2px solid white",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
        className="w-3 h-3 opacity-0"
      />

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 p-3 text-white rounded-t-lg flex justify-between items-center">
        <input
          value={data.name || ""}
          onChange={(e) => data.updateNodeName?.(id, e.target.value)}
          placeholder="Model Name"
          className="bg-transparent border-b border-blue-300 text-white placeholder-blue-200 text-sm w-3/4 outline-none focus:border-white px-1 py-0.5"
        />
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1 hover:bg-blue-700 rounded-full transition-colors duration-200"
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
              className="text-xs py-1 px-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full flex items-center justify-center transition-colors duration-200"
            >
              <Plus size={12} className="mr-1" /> Add Property
            </button>
          </div>

          {/* Property listing */}
          <PropertyView
            properties={data.properties}
            nodeId={id}
            handleUpdateProperty={(p) => {
              const properties = data.properties.map((property) => {
                if (p.name == property.name) {
                  return p;
                }
                return property;
              });
              data.updateProperty?.(id, properties);
            }}
            handleDeleteProperty={(name) => data.removeProperty?.(name)}
          />

          {/* Add property form */}
          {isAddingProperty && (
            <div className="mt-3 pt-3 border-t border-gray-200 bg-gray-50 p-3 rounded-lg">
              <div className="text-xs font-medium text-gray-700 mb-2">
                New Property
              </div>
              <input
                value={newPropertyName}
                onChange={(e) => setNewPropertyName(e.target.value)}
                placeholder="Property name"
                className="text-xs p-2 border border-gray-200 rounded-md w-full mb-2 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
              />
              <select
                value={newPropertyType}
                onChange={(e) => setNewPropertyType(e.target.value)}
                className="text-xs p-2 border border-gray-200 rounded-md w-full mb-2 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
              >
                {dataTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
              {newPropertyType === "ObjectId" && (
                <select
                  value={newReference}
                  onChange={(e) => setNewReference(e.target.value)}
                  className="text-xs p-2 border border-gray-200 rounded-md w-full mb-2 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
                >
                  <option value="">Select Reference</option>
                  {nodes.map((node) => (
                    <option key={node.id}>{node.data.name}</option>
                  ))}
                </select>
              )}
              <div className="flex space-x-2 mt-2">
                <button
                  onClick={handleAddProperty}
                  className="flex-1 text-xs py-1.5 px-3 bg-green-500 hover:bg-green-600 text-white rounded-md flex items-center justify-center transition-colors duration-200"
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

export default CustomNode;
