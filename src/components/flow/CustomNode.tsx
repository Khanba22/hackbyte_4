import React, { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { Plus, ChevronDown, ChevronUp, X } from "lucide-react";
import { Property } from "@/interfaces/Property";
import { NodeData } from "@/interfaces/NodeData";

interface CustomNodeProps {
  id: string;
  data: NodeData;
}

const CustomNode: React.FC<CustomNodeProps> = ({ id, data }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [newPropertyName, setNewPropertyName] = useState<string>("");
  const [newPropertyType, setNewPropertyType] = useState<string>("String");
  const [isSelectOpen, setIsSelectOpen] = useState<boolean>(false);
  console.log("CustomNode data:", data);
  // Possible MongoDB data types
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
    if (newPropertyName.trim() && data.addProperty) {
      const newProperty: Property = {
        name: newPropertyName.trim(),
        type: newPropertyType,
      };
      data.addProperty(newProperty.name as string, newProperty.type);
      setNewPropertyName("");
      setNewPropertyType("String");
    }
  };

  const handleDeleteProperty = (propertyName:string)=>{
    if (data.removeProperty) {
      data.removeProperty(propertyName);
    }
  }

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="bg-white border-2 border-gray-300 rounded-md shadow-md w-64">
      {/* Handles for connections */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: "#64748b" }}
      />
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: "#64748b" }}
      />

      {/* Header */}
      <div className="bg-blue-500 p-2 text-white flex justify-between items-center">
        <input
          type="text"
          value={data.name || ""}
          onChange={(e) =>
            data.updateNodeName && data.updateNodeName(id, e.target.value)
          }
          placeholder="Model Name"
          className="bg-transparent border-b border-white text-white placeholder-blue-100 outline-none text-sm w-3/4"
        />
        <button
          onClick={toggleExpanded}
          className="text-white p-1 rounded-full"
        >
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Properties section */}
      {isExpanded && (
        <div className="p-2">
          <div className="text-xs font-bold mb-2 text-gray-600">Properties</div>

          {/* Property list */}
          <div className="max-h-40 overflow-y-auto">
            {data.properties?.map((property, index) => (
              <div
                key={index}
                className="flex justify-between items-center text-xs mb-1 p-1 border-b border-gray-100"
              >
                <span className="font-medium flex-1">{property.name}</span>
                <div className="flex items-center space-x-3">
                  <span className="text-gray-500">{property.type}</span>
                  <X onClick={()=>handleDeleteProperty(property.name as string)} className="h-[10px] w-[10px] cursor-pointer" />
                </div>
              </div>
            ))}

            {data.properties?.length === 0 && (
              <div className="text-xs text-gray-400 italic">
                No properties defined
              </div>
            )}
          </div>

          {/* Add new property form */}
          <div className="mt-2 pt-2 border-t border-gray-200">
            <div className="flex mb-1">
              <input
                type="text"
                value={newPropertyName}
                onChange={(e) => setNewPropertyName(e.target.value)}
                placeholder="Property name"
                className="flex-1 text-xs p-1 border border-gray-300 rounded-l outline-none"
              />
              <div className="relative">
                <button
                  onClick={() => setIsSelectOpen(!isSelectOpen)}
                  className="text-xs p-1 border border-l-0 border-gray-300 bg-gray-50 rounded-r w-20 flex justify-between items-center"
                >
                  <span>{newPropertyType}</span>
                  <ChevronDown size={12} />
                </button>
                {isSelectOpen && (
                  <div className="absolute right-0 top-full mt-1 bg-white border border-gray-300 rounded shadow-md z-10 w-32">
                    <div className="max-h-32 overflow-y-auto">
                      {dataTypes.map((type) => (
                        <div
                          key={type}
                          className="text-xs p-1 hover:bg-gray-100 cursor-pointer"
                          onClick={() => {
                            setNewPropertyType(type);
                            setIsSelectOpen(false);
                          }}
                        >
                          {type}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={handleAddProperty}
              className="bg-green-500 text-white text-xs py-1 px-2 rounded w-full flex items-center justify-center mt-1"
            >
              <Plus size={12} className="mr-1" />
              Add Property
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomNode;
