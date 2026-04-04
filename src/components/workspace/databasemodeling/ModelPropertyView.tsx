"use client";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { Handle, Position } from "@xyflow/react";
import { Settings, Trash2, Check, Hash, Type, Calendar, Link, FileText, List, Lock } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { ModelNodeInterface } from "@/interfaces/uiNodeInterfaces/ModelNodeInterface";
import { useModelNodeStore } from "@/stores/modelNodeStore";

interface PropertyViewProps {
  properties: ModelPropertyInterface[];
  handleUpdateProperty: (newProp: ModelPropertyInterface) => void;
  handleDeleteProperty: (propName: string) => void;
}

// Helper to get icon for property type
const getPropertyIcon = (type: string, isArray: boolean) => {
  if (isArray) return <List size={14} className="text-gray-600" />;

  switch (type) {
    case "String":
      return <Type size={14} className="text-gray-600" />;
    case "Number":
      return <Hash size={14} className="text-gray-600" />;
    case "Boolean":
      return <Check size={14} className="text-gray-600" />;
    case "Date":
      return <Calendar size={14} className="text-gray-600" />;
    case "Reference":
      return <Link size={14} className="text-gray-600" />;
    case "File":
      return <FileText size={14} className="text-gray-600" />;
    default:
      return <Type size={14} className="text-gray-600" />;
  }
};

// Toggle component
const Toggle = ({
  disabled,
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}) => (
  <label
    onClick={!disabled ? onChange : undefined}
    className={`flex items-center gap-2 text-xs cursor-pointer group select-none ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
  >
    <div
      className={`w-7 h-4 rounded-full transition-colors duration-200 flex items-center px-0.5 ${disabled || checked ? "bg-blue-500" : "bg-gray-200 dark:bg-gray-700"
        }`}
    >
      <div
        className={`w-3 h-3 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${disabled || checked ? "translate-x-3" : "translate-x-0"
          }`}
      ></div>
    </div>
    <span
      className={`transition-colors duration-200 font-medium ${checked ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400"
        }`}
    >
      {label}
    </span>
  </label>
);

const ModelPropertyView = ({
  properties,
  nodeId,
  handleUpdateProperty,
  handleDeleteProperty,
}: PropertyViewProps & { nodeId: string }) => {
  const { modelNodes } = useFlow();

  // Base width (icon + padding) + char width. 
  // 40px base + (maxChars * 8.5px approx for font-mono text-sm)
  // Using 'ch' units is safer for mono fonts: 4ch (icon/gap) + maxLen ch
  // Adjusted for text-lg (approx 1.2x width) and extra padding
  const maxNameLength = useMemo(() => {
    if (!properties || properties.length === 0) return 12; // Default min length
    return Math.max(...properties.map(p => (p.name?.length || 0)));
  }, [properties]);

  const nameColWidth = `${Math.max(12, maxNameLength) * 1.2 + 8}ch`;

  return (
    <div className="w-full">
      {properties?.map((property, index) => (
        <PropertyRow
          key={`${property.name}-${index}`}
          property={property}
          nodeId={nodeId}
          handleUpdateProperty={handleUpdateProperty}
          handleDeleteProperty={handleDeleteProperty}
          modelNodes={modelNodes}
          nameColWidth={nameColWidth}
        />
      ))}
      {properties.length === 0 && (
        <div className="text-xs text-gray-400 italic py-4 text-center">
          No properties defined
        </div>
      )}
    </div>
  );
};

const PropertyRow = ({
  property,
  nodeId,
  handleUpdateProperty,
  handleDeleteProperty,
  modelNodes,
  nameColWidth,
}: {
  property: ModelPropertyInterface;
  nodeId: string;
  handleUpdateProperty: (newProp: ModelPropertyInterface) => void;
  handleDeleteProperty: (propName: string) => void;
  modelNodes: ModelNodeInterface[];
  nameColWidth: string;
}) => {
  const [expanded, setExpanded] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editingName, setEditingName] = useState(property.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isEditingType, setIsEditingType] = useState(false);
  const [editingType, setEditingType] = useState<ModelPropertyType>(property.type);
  const [editingReference, setEditingReference] = useState(property.reference || "");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const updatePropertyName = useModelNodeStore((state) => state.updatePropertyName);
  const updatePropertyType = useModelNodeStore((state) => state.updatePropertyType);
  const { addEdge, metaData, onEdgesChange } = useFlow();
  const modelNode = modelNodes.find((n) => n.id === nodeId);
  const currentModelNode = modelNodes.find((n) => n.id === nodeId);

  // Sync editingName and editingType when property changes externally
  useEffect(() => {
    setEditingName(property.name);
    setNameError(null);
    setEditingType(property.type);
    setEditingReference(property.reference || "");
  }, [property.name, property.type, property.reference]);

  // Focus input when editing starts
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditingName]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // Remove all whitespace first
    value = value.replace(/\s+/g, '');

    // Remove invalid characters
    value = value.replace(/[^a-zA-Z0-9_$]/g, '');

    // Ensure the first character is valid (letter, _ or $)
    if (!/^[a-zA-Z_$]/.test(value)) {
      value = value.replace(/^[^a-zA-Z_$]+/, '');
    }

    setEditingName(value);

    // Validate in real-time
    if (!value) {
      setNameError("Property name cannot be empty");
      return;
    }

    // Check if matches model name
    if (modelNode && modelNode.data.name.toLowerCase() === value.toLowerCase()) {
      setNameError("Property name cannot match model name");
      return;
    }

    // Check if already exists (excluding current property)
    const existingProperty = modelNode?.data.properties.find(
      (p) => p.name.toLowerCase() === value.toLowerCase() && p.name !== property.name
    );

    if (existingProperty) {
      setNameError("Property name already exists in this model");
      return;
    }

    setNameError(null);
  };

  const handleNameBlur = () => {
    if (nameError) {
      // Reset to original name if there's an error
      setEditingName(property.name);
      setIsEditingName(false);
      setNameError(null);
      return;
    }

    if (editingName === property.name) {
      setIsEditingName(false);
      return;
    }

    // Update property name via store
    const result = updatePropertyName(nodeId, property.name, editingName);

    if (result.success) {
      setIsEditingName(false);
      setNameError(null);
    } else {
      setNameError(result.error || "Failed to update property name");
    }
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      nameInputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setEditingName(property.name);
      setIsEditingName(false);
      setNameError(null);
    }
  };

  const handleTypeChange = (newType: ModelPropertyType) => {
    const wasReference = property.type === ModelPropertyType.Reference;
    const isNowReference = newType === ModelPropertyType.Reference;

    // If changing FROM Reference type, use store function to remove edge and update type
    if (wasReference && !isNowReference) {
      // Use store function that handles edge removal atomically
      const result = updatePropertyType(nodeId, property.name, newType, undefined);
      console.log("result", result);
      // Trigger edge update maneuver for React Flow
      if (result.success && result.removedEdgeIds && result.removedEdgeIds.length > 0) {
        const edgeChanges = result.removedEdgeIds.map((edgeId) => ({
          id: edgeId,
          type: 'remove' as const,
        }));
        onEdgesChange(edgeChanges);
      }

      setEditingType(newType);
      setEditingReference("");
      setIsEditingType(false);
      return;
    }

    // If changing TO Reference type, show reference selector
    if (!wasReference && isNowReference) {
      setEditingType(newType);
      setIsEditingType(true);
      setEditingReference(""); // Reset reference selection
      // Don't update property yet - wait for reference selection
      return;
    }

    // For other type changes (non-reference to non-reference), use store function
    updatePropertyType(nodeId, property.name, newType, undefined);
    setEditingType(newType);
    setIsEditingType(false);
  };

  const handleReferenceChange = (referenceModelName: string) => {
    if (!referenceModelName) {
      // If no reference selected, revert type change
      setEditingType(property.type);
      setEditingReference("");
      setIsEditingType(false);
      return;
    }

    // Find the target model node
    const targetModelNode = modelNodes.find(
      (node) => node.data.name === referenceModelName && node.id !== nodeId
    );

    if (!targetModelNode) {
      alert("Please select a valid model reference");
      setEditingType(property.type);
      setIsEditingType(false);
      return;
    }

    // Use store function that handles edge creation atomically
    updatePropertyType(nodeId, property.name, ModelPropertyType.Reference, referenceModelName);

    setEditingReference(referenceModelName);
    setIsEditingType(false);
  };

  const dataTypes: ModelPropertyType[] = [
    ModelPropertyType.String,
    ModelPropertyType.Integer,
    ModelPropertyType.Float,
    ModelPropertyType.Boolean,
    ModelPropertyType.Date,
    ModelPropertyType.Reference,
    ModelPropertyType.File,
  ];

  // Compute initial field visibility
  const initialShow = useMemo(
    () => ({
      default: property.default !== undefined,
      enum: property.enum !== undefined,
      pattern: property.match !== undefined,
      minLength: property.minLength !== undefined,
      maxLength: property.maxLength !== undefined,
      min: property.min !== undefined,
      max: property.max !== undefined,
      minItems: property.minItems !== undefined,
      maxItems: property.maxItems !== undefined,
      reference: property.type === "Reference",
    }),
    [property.name, property.type]
  );

  const [show, setShow] = useState(initialShow);

  useEffect(() => {
    setShow(initialShow);
  }, [initialShow]);

  const toggleField = (field: keyof typeof show) => {
    if (field === "reference" && property.type === "Reference") return;

    const newShowValue = !show[field];
    setShow((prev) => ({ ...prev, [field]: newShowValue }));

    if (newShowValue && !(field in property)) {
      const updatedProperty = { ...property };
      if (field === "enum") updatedProperty.enum = [];
      else if (["min", "max", "minLength", "maxLength", "minItems", "maxItems"].includes(field))
        updatedProperty[field as keyof ModelPropertyInterface] = 0 as never;
      else if (field === "pattern") updatedProperty.match = "" as never;
      else if (field === "reference") updatedProperty.reference = "" as never;
      else updatedProperty[field as keyof ModelPropertyInterface] = "" as never;

      handleUpdateProperty(updatedProperty);
    }
  };

  const FieldToggle = ({
    disabled,
    field,
    label,
  }: {
    field: keyof typeof show;
    label: string;
    disabled?: boolean;
  }) => (
    <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800 last:border-0">
      <Toggle
        disabled={disabled}
        label={label}
        checked={!!show[field as keyof typeof show] || !!disabled}
        onChange={() => toggleField(field)}
      />
    </div>
  );

  // Render helpers
  const renderStringFields = () => (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <FieldToggle field="minLength" label="Min Length" />
          {show.minLength && (
            <input
              type="number"
              value={property.minLength || ""}
              onChange={(e) => handleUpdateProperty({ ...property, minLength: e.target.value ? parseInt(e.target.value) : undefined })}
              className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full"
              placeholder="0"
            />
          )}
        </div>
        <div>
          <FieldToggle field="maxLength" label="Max Length" />
          {show.maxLength && (
            <input
              type="number"
              value={property.maxLength || ""}
              onChange={(e) => handleUpdateProperty({ ...property, maxLength: e.target.value ? parseInt(e.target.value) : undefined })}
              className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full"
              placeholder="255"
            />
          )}
        </div>
      </div>
      <div>
        <FieldToggle field="pattern" label="Regex Pattern" />
        {show.pattern && (
          <input
            type="text"
            value={property.match || ""}
            onChange={(e) => handleUpdateProperty({ ...property, match: e.target.value || undefined })}
            placeholder="^[a-zA-Z0-9]+$"
            className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full font-mono"
          />
        )}
      </div>
    </div>
  );

  const renderNumberFields = () => (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <FieldToggle field="min" label="Min Value" />
        {show.min && (
          <input
            type="number"
            value={property.min ?? ""}
            onChange={(e) => handleUpdateProperty({ ...property, min: e.target.value ? parseFloat(e.target.value) : undefined })}
            className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full"
          />
        )}
      </div>
      <div>
        <FieldToggle field="max" label="Max Value" />
        {show.max && (
          <input
            type="number"
            value={property.max ?? ""}
            onChange={(e) => handleUpdateProperty({ ...property, max: e.target.value ? parseFloat(e.target.value) : undefined })}
            className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full"
          />
        )}
      </div>
    </div>
  );

  const renderReferenceFields = () => (
    <>
      {show.reference && (
        <div className="mt-2">
          <label className="text-[10px] font-medium text-gray-500 uppercase tracking-wider mb-1 block">Reference Model</label>
          <select
            value={property.reference || ""}
            onChange={(e) => handleUpdateProperty({ ...property, reference: e.target.value || undefined })}
            disabled={true}
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-gray-50 opacity-70 cursor-not-allowed"
          >
            <option value="">Select Reference</option>
            {modelNodes.map((node) => (
              <option key={node.id} value={node.data.name}>{node.data.name}</option>
            ))}
          </select>
        </div>
      )}
    </>
  );

  const renderArrayFields = () => (
    <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-100">
      <div>
        <FieldToggle field="minItems" label="Min Items" />
        {show.minItems && (
          <input
            type="number"
            value={property.minItems ?? ""}
            onChange={(e) => handleUpdateProperty({ ...property, minItems: e.target.value ? parseInt(e.target.value) : undefined })}
            className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full"
          />
        )}
      </div>
      <div>
        <FieldToggle field="maxItems" label="Max Items" />
        {show.maxItems && (
          <input
            type="number"
            value={property.maxItems ?? ""}
            onChange={(e) => handleUpdateProperty({ ...property, maxItems: e.target.value ? parseInt(e.target.value) : undefined })}
            className="mt-1 text-xs p-1.5 border border-gray-200 rounded w-full"
          />
        )}
      </div>
    </div>
  );

  const renderTypeSpecificFields = () => {
    let jsx = null;
    switch (property.type) {
      case "String": jsx = renderStringFields(); break;
      case "Integer": jsx = renderNumberFields(); break;
      case "Float": jsx = renderNumberFields(); break;
      case "Reference": jsx = renderReferenceFields(); break;
      default: jsx = null;
    }
    if (property.isArray) jsx = <>{jsx}{renderArrayFields()}</>;
    return jsx;
  };

  const showEnumOption = !["Boolean", "Date"].includes(property.type);
  const showDefaultOption = !["Date"].includes(property.type);
  const propertyId = `${nodeId}-${property.name}`;

  return (
    <div className={`relative group/row transition-colors border-b border-t ${expanded ? "bg-gray-50/50" : "hover:bg-gray-50"}`}>
      {/* Reference Handle */}
      {property.type === "Reference" && (
        <Handle
          id={propertyId}
          type="source"
          position={Position.Left}
          style={{ background: "#9333ea", border: "2px solid white", width: 8, height: 8, right: -4, zIndex: 10 }}
        />
      )}

      {/* Main Row Layout */}
      <div
        className="grid items-center border-b border-gray-100 last:border-0 cursor-pointer"
        style={{ gridTemplateColumns: `${nameColWidth} 1fr 40px` }}
        onClick={() => setExpanded(!expanded)}
      >
        {/* Column 1: Icon & Name */}
        <div className="px-3 py-3 flex items-center gap-3 border-r border-gray-100 h-full">
          <div className=" text-gray-400 ">
            {getPropertyIcon(property.type, !!property.isArray)}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            {isEditingName ? (
              <div className="flex flex-col">
                <input
                  ref={nameInputRef}
                  type="text"
                  value={editingName}
                  onChange={handleNameChange}
                  onBlur={handleNameBlur}
                  onKeyDown={handleNameKeyDown}
                  className={`text-lg font-semibold font-mono px-2 py-1 border rounded ${nameError
                    ? 'border-red-500 bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500'
                    : 'border-blue-500 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500'
                    }`}
                />
                {nameError && (
                  <span className="text-xs text-red-500 mt-1">{nameError}</span>
                )}
              </div>
            ) : (
              <span
                className="text-lg font-semibold text-gray-700 whitespace-nowrap font-mono cursor-text hover:text-blue-600 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditingName(true);
                }}
                title="Click to edit property name"
              >
                {property.name || "Unnamed"}
              </span>
            )}
            <div className="flex flex-wrap gap-4 mt-1">
              {property.required && (
                <span className="text-xs text-red-500 font-medium">
                  Required
                </span>
              )}
              {property.unique && (
                <span className="text-xs text-purple-500 font-medium">
                  Unique
                </span>
              )}
              {property.isArray && (
                <span className="text-xs text-blue-500 font-medium">
                  Array
                </span>
              )}
              {property.enum && property.enum.length > 0 && (
                <span className="text-xs text-green-500 font-medium">
                  Enum
                </span>
              )}
              {property.match && (
                <span className="text-xs text-orange-500 font-medium">
                  Regex
                </span>
              )}
              {property.access && property.access.length > 0 && (
                <span className="text-xs text-red-600 font-medium flex items-center gap-0.5">
                  <Lock size={10} /> Restricted
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Column 2: Type */}
        <div className="px-3 py-3 border-r border-gray-100 h-full flex items-center" onClick={(e) => e.stopPropagation()}>
          {isEditingType && editingType === ModelPropertyType.Reference && property.type !== ModelPropertyType.Reference ? (
            <div className="flex flex-col gap-1 w-full min-w-[120px]">
              <select
                value={editingReference}
                onChange={(e) => handleReferenceChange(e.target.value)}
                onBlur={() => {
                  if (!editingReference) {
                    // Revert if no reference selected
                    setEditingType(property.type);
                    setIsEditingType(false);
                  }
                }}
                className="text-sm px-2 py-1 border border-blue-500 rounded focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white cursor-pointer"
                autoFocus
              >
                <option value="">Select Reference Model</option>
                {modelNodes
                  .filter((node) => node.id !== nodeId && node.data.name !== currentModelNode?.data.name)
                  .map((node) => (
                    <option key={node.id} value={node.data.name}>
                      {node.data.name}
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <select
              value={property.type}
              onChange={(e) => {
                const newType = e.target.value as ModelPropertyType;
                handleTypeChange(newType);
              }}
              className="text-md font-medium text-gray-600 font-mono bg-transparent border-none cursor-pointer focus:outline-none hover:text-blue-600 transition-colors appearance-none pr-6 w-full"
              style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 20 20\'%3E%3Cpath stroke=\'%236b7280\' stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'1.5\' d=\'M6 8l4 4 4-4\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0 center' }}
            >
              {dataTypes.map((type) => {
                const isFileDisabled = type === ModelPropertyType.File && !metaData?.fileStorage;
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
          )}
        </div>

        {/* Column 3: Settings */}
        <div className="px-2 py-3 flex justify-center items-center h-full">
          {!expanded ? (
            <Settings size={16} className="text-gray-400 group-hover/row:text-gray-600" />
          ) : (
            <div
              className="p-1 rounded hover:bg-red-100 text-gray-400 hover:text-red-500 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteProperty(property.name!);
              }}
            >
              <Trash2 size={14} />
            </div>
          )}
        </div>
      </div>

      {/* Expanded Settings */}
      {expanded && (
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/30 shadow-inner">
          <div className="flex flex-wrap gap-x-4 gap-y-2 mb-3">
            <Toggle
              label="Required"
              checked={!!property.required}
              onChange={() => handleUpdateProperty({ ...property, required: !property.required })}
            />
            <Toggle
              label="Unique"
              checked={!!property.unique}
              onChange={() => handleUpdateProperty({ ...property, unique: !property.unique })}
            />
            <Toggle
              label="Array"
              checked={!!property.isArray}
              onChange={() => handleUpdateProperty({ ...property, isArray: !property.isArray })}
            />
          </div>

          {/* Access Control - only show when RBAC is enabled */}
          {metaData.rbac?.enabled && (
            <div className="mb-3">
              <label className="block text-xs font-semibold uppercase text-gray-500 mb-1.5">Restrict Access To</label>
              <div className="flex flex-wrap gap-1.5">
                {(metaData.rbac?.roles?.map((r) => r.type) || []).map((roleName) => {
                  const currentAccess = property.access || [];
                  const isSelected = currentAccess.includes(roleName);
                  return (
                    <button
                      key={roleName}
                      type="button"
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${isSelected
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-gray-500 border-gray-300 hover:bg-gray-100"
                        }`}
                      onClick={() => {
                        const newAccess = isSelected
                          ? currentAccess.filter((r) => r !== roleName)
                          : [...currentAccess, roleName];
                        handleUpdateProperty({ ...property, access: newAccess });
                      }}
                    >
                      {roleName}
                    </button>
                  );
                })}
              </div>
              {(!property.access || property.access.length === 0) && (
                <p className="text-xs text-gray-400 mt-1 italic">No roles selected — property is public (unrestricted).</p>
              )}
            </div>
          )}

          <div className="bg-white rounded-lg p-3 border border-gray-200">
            {renderTypeSpecificFields()}

            {showDefaultOption && (
              <div className="mt-2 pt-2 border-t border-gray-100">
                <FieldToggle field="default" label="Default Value" />
                {show.default && (
                  <div className="mt-1">
                    {property.type === "Boolean" ? (
                      <select
                        value={property.default !== undefined ? String(property.default) : ""}
                        onChange={(e) => handleUpdateProperty({ ...property, default: e.target.value })}
                        className="text-xs p-1.5 border border-gray-200 rounded w-full"
                      >
                        <option value="true">True</option>
                        <option value="false">False</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={property.default !== undefined ? String(property.default) : ""}
                        onChange={(e) => handleUpdateProperty({ ...property, default: e.target.value })}
                        placeholder="Default value"
                        className="text-xs p-1.5 border border-gray-200 rounded w-full"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {showEnumOption && (
              <div className="mt-2">
                <FieldToggle field="enum" label="Enum Values" />
                {show.enum && (
                  <div className="mt-1">
                    <input
                      type="text"
                      value={(property.enum || []).join(", ")}
                      onChange={(e) => handleUpdateProperty({ ...property, enum: e.target.value.split(",").map((v) => v.trim()) })}
                      placeholder="Value1, Value2"
                      className="text-xs p-1.5 border border-gray-200 rounded w-full"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelPropertyView;
