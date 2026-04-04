"use client";
import React, { useEffect, useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { ChevronRight, Settings, Trash2 } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { Property } from "@/interfaces/Property";
import { ModelNode } from "@/interfaces/NodeInterfaces/ModelNode";

interface PropertyViewProps {
  properties: Property[];
  handleUpdateProperty: (newProp: Property) => void;
  handleDeleteProperty: (propName: string) => void;
}

// Toggle component with improved styling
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
    onClick={onChange}
    className="flex items-center gap-2 text-xs cursor-pointer group"
  >
    <div
      className={`w-8 h-4 rounded-full transition-colors duration-200 flex items-center ${
        disabled || checked ? "bg-blue-500" : "bg-gray-300"
      }`}
    >
      <div
        className={`w-3 h-3 rounded-full bg-white transform transition-transform duration-200 shadow-sm ${
          disabled || checked ? "translate-x-4" : "translate-x-1"
        }`}
      ></div>
    </div>
    <span
      className={`group-hover:text-blue-600 transition-colors duration-200 ${
        disabled || checked ? "text-blue-600 font-medium" : "text-gray-500"
      }`}
    >
      {label}
    </span>
  </label>
);

const PropertyView = ({
  properties,
  nodeId,
  handleUpdateProperty,
  handleDeleteProperty,
}: PropertyViewProps & { nodeId: string }) => {
  const { nodes } = useFlow();

  return (
    <div className="w-full space-y-1">
      {properties?.map((property, index) => (
        <PropertyCard
          key={index}
          property={property}
          nodeId={nodeId}
          handleUpdateProperty={handleUpdateProperty}
          handleDeleteProperty={handleDeleteProperty}
          nodes={nodes}
        />
      ))}
      {properties.length === 0 && (
        <div className="text-xs text-gray-400 italic py-2 text-center">
          No properties defined
        </div>
      )}
    </div>
  );
};

const PropertyCard = ({
  property,
  nodeId,
  handleUpdateProperty,
  handleDeleteProperty,
  nodes,
}: {
  property: Property;
  nodeId: string;
  handleUpdateProperty: (newProp: Property) => void;
  handleDeleteProperty: (propName: string) => void;
  nodes: ModelNode[];
}) => {
  const [expanded, setExpanded] = useState(false);

  // Track which fields are visible
  const [show, setShow] = useState({
    // Common
    default: false,
    enum: false,

    // String properties
    pattern: false,
    minLength: false,
    maxLength: false,

    // Number/Array properties
    min: false,
    max: false,

    // Reference properties
    reference: property.type === "Reference",
  });

  // Toggle a specific field's visibility
  const toggleField = (field: keyof typeof show) => {
    setShow((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));

    // If toggling on a field that doesn't exist yet in the property, initialize it
    if (!show[field as keyof typeof show] && !(field in property)) {
      const updatedProperty = { ...property };

      // Initialize with appropriate default values based on field type
      if (field === "enum") updatedProperty.enum = [];
      else if (["min", "max", "minLength", "maxLength"].includes(field))
        updatedProperty[field as keyof Property] = 0 as never;
      else if (field === "pattern") updatedProperty.match = "" as never;
      else if (field === "reference") updatedProperty.reference = "" as never;
      else updatedProperty[field as keyof Property] = "" as never;

      handleUpdateProperty(updatedProperty);
    }
  };

  // Field toggle with label component
  const FieldToggle = ({
    disabled,
    field,
    label,
  }: {
    field: keyof typeof show;
    label: string;
    disabled?: boolean;
  }) => (
    <div className="flex items-center mt-3 border-t border-gray-100 pt-3">
      <Toggle
        disabled={disabled}
        label={label}
        checked={!!show[field as keyof typeof show] || !!disabled}
        onChange={() => toggleField(field)}
      />
    </div>
  );

  // Function to render fields for String properties
  const renderStringFields = () => (
    <>
      <FieldToggle field="minLength" label="Min Length" />
      {show.minLength && (
        <div className="mt-2 ml-6">
          <input
            type="number"
            value={property.minLength || ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                minLength: e.target.value
                  ? parseInt(e.target.value)
                  : undefined,
              })
            }
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}

      <FieldToggle field="maxLength" label="Max Length" />
      {show.maxLength && (
        <div className="mt-2 ml-6">
          <input
            type="number"
            value={property.maxLength || ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                maxLength: e.target.value
                  ? parseInt(e.target.value)
                  : undefined,
              })
            }
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}

      <FieldToggle field="pattern" label="Pattern (RegExp)" />
      {show.pattern && (
        <div className="mt-2 ml-6">
          <input
            type="text"
            value={property.match || ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                match: e.target.value || undefined,
              })
            }
            placeholder="Regular expression"
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}
    </>
  );

  // Function to render fields for Number properties
  const renderNumberFields = () => (
    <>
      <FieldToggle field="min" label="Min Value" />
      {show.min && (
        <div className="mt-2 ml-6">
          <input
            type="number"
            value={property.min ?? ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                min: e.target.value ? parseFloat(e.target.value) : undefined,
              })
            }
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}

      <FieldToggle field="max" label="Max Value" />
      {show.max && (
        <div className="mt-2 ml-6">
          <input
            type="number"
            value={property.max ?? ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                max: e.target.value ? parseFloat(e.target.value) : undefined,
              })
            }
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}
    </>
  );

  // Function to render fields for Reference properties
  const renderReferenceFields = () => (
    <>
      <FieldToggle field="reference" label="Reference Model" disabled={true} />
      {show.reference && (
        <div className="mt-2 ml-6">
          <select
            disabled
            value={property.reference || ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                reference: e.target.value || undefined,
              })
            }
            className="text-xs disabled:bg-gray-300 p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          >
            {/* <option value="">Select Reference</option> */}
            {nodes.map((node) => (
              <option key={node.id} value={node.data.name}>
                {node.data.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );

  // Function to render fields for Array properties
  const renderArrayFields = () => (
    <>
      <FieldToggle field="min" label="Min Items" />
      {show.min && (
        <div className="mt-2 ml-6">
          <input
            type="number"
            value={property.min ?? ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                min: e.target.value ? parseInt(e.target.value) : undefined,
              })
            }
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}

      <FieldToggle field="max" label="Max Items" />
      {show.max && (
        <div className="mt-2 ml-6">
          <input
            type="number"
            value={property.max ?? ""}
            onChange={(e) =>
              handleUpdateProperty({
                ...property,
                max: e.target.value ? parseInt(e.target.value) : undefined,
              })
            }
            className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
          />
        </div>
      )}
    </>
  );

  // Function to render type-specific property fields
  const renderTypeSpecificFields = () => {
    let jsx = null;
    switch (property.type) {
      case "String":
        jsx = renderStringFields();
        break;
      case "Number":
        jsx = renderNumberFields();
        break;
      case "Reference":
        jsx = renderReferenceFields();
        break;
      case "Array":
        jsx = renderArrayFields();
        break;
      default:
        jsx = null;
    }
    if (property.isArray)
      jsx = (
        <>
          {jsx}
          {renderArrayFields()}
        </>
      );
    return jsx;
  };

  // Determine if enum should be shown (not for arrays and objects)
  const showEnumOption = !["Boolean", "Date"].includes(property.type);
  const showUniqueOption = !["Boolean", "Date"].includes(property.type);
  const showDefaultOption = !["Date"].includes(property.type);

  // Update visible fields on initial render based on existing property values
  useEffect(() => {
    const fieldsToShow: Record<string, boolean> = {
      default: property.default !== undefined,
      enum: property.enum !== undefined,
      pattern: property.match !== undefined,
      minLength: property.minLength !== undefined,
      maxLength: property.maxLength !== undefined,
      min: property.min !== undefined,
      max: property.max !== undefined,
      reference: property.reference !== undefined,
    };

    setShow((prev) => ({ ...prev, ...fieldsToShow }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property.name]); // Only run when property name changes (new property)

  // Property connection handle ID
  // ${id}-${newProp.name}
  const propertyId = `${nodeId}-${property.name}`;

  return (
    <div className="mb-2 bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md relative">
      {/* Add Handle to each property that is Reference type */}
      {property.type === "Reference" && (
        <Handle
          id={propertyId}
          type="source"
          position={Position.Left}
          style={{
            background: "#9333ea",
            border: "2px solid white",
            right: -4,
          }}
          className="w-2 h-2"
        />
      )}

      <div
        className={`px-3 py-2 flex justify-between items-center cursor-pointer ${
          expanded ? "bg-gradient-to-r from-blue-50 to-white" : ""
        }`}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center space-x-2">
          <ChevronRight
            size={14}
            className={`text-blue-500 transform transition-transform duration-200 ${
              expanded ? "rotate-90" : ""
            }`}
          />
          <span className="text-sm font-medium">
            {property.name || "Unnamed"}
          </span>

          {/* Active properties display */}
          {!expanded && (
            <div className="flex space-x-2 text-xs">
              {property.required && (
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">
                  Required
                </span>
              )}

              {property.match && (
                <span className="px-1.5 py-0.5 bg-purple-100 text-red-700 rounded">
                  Regex
                </span>
              )}
              {property.unique && (
                <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">
                  Unique
                </span>
              )}
              {property.isArray && (
                <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded">
                  Array
                </span>
              )}
              {property.enum && (
                <span className="px-1.5 py-0.5 bg-purple-100 text-pink-700 rounded">
                  Enum
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-1">
          <span className="text-xs font-medium px-2 py-0.5 bg-gray-100 rounded text-gray-600">
            {property.type}
          </span>
          {!expanded && (
            <Settings
              size={14}
              className="text-gray-400 ml-1 hover:text-gray-600"
            />
          )}
          {expanded && (
            <Trash2
              size={14}
              className="text-red-400 hover:text-red-600 ml-1"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteProperty(property.name!);
              }}
            />
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 py-3 border-t border-gray-100 bg-white">
          {/* Base Toggles */}
          <div className="flex flex-wrap gap-4 mb-3">
            <Toggle
              label="Required"
              checked={!!property.required}
              onChange={() =>
                handleUpdateProperty({
                  ...property,
                  required: !property.required,
                })
              }
            />
            {
              showUniqueOption && <Toggle
              label="Unique"
              checked={!!property.unique}
              onChange={() =>
                handleUpdateProperty({
                  ...property,
                  unique: !property.unique,
                })
              }
            />
            }
            <Toggle
              label="Array"
              checked={!!property.isArray}
              onChange={() =>
                handleUpdateProperty({
                  ...property,
                  isArray: !property.isArray,
                })
              }
            />
          </div>

          {/* Type-specific fields */}
          {renderTypeSpecificFields()}

          {/* Default value */}
          {showDefaultOption && (
            <>
              <FieldToggle field="default" label="Default Value" />
              {show.default && (
                <div className="mt-2 ml-6">
                  {property.type === "Boolean" ? (
                    <select
                      value={
                        property.default !== undefined
                          ? String(property.default)
                          : ""
                      }
                      onChange={(e) => {
                        handleUpdateProperty({
                          ...property,
                          default: e.target.value,
                        });
                      }}
                      className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
                    >
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={
                        property.default !== undefined
                          ? String(property.default)
                          : ""
                      }
                      onChange={(e) => {
                        handleUpdateProperty({
                          ...property,
                          default: e.target.value,
                        });
                      }}
                      placeholder="Default value"
                      className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
                    />
                  )}
                </div>
              )}
            </>
          )}

          {/* Enum input - only for appropriate types */}
          {showEnumOption && (
            <>
              <FieldToggle field="enum" label="Enum Values" />
              {show.enum && (
                <div className="mt-2 ml-6">
                  <input
                    type="text"
                    value={(property.enum || []).join(", ")}
                    onChange={(e) =>
                      handleUpdateProperty({
                        ...property,
                        enum: e.target.value.split(",").map((v) => v.trim()),
                      })
                    }
                    placeholder="Value1, Value2, Value3"
                    className="text-xs p-1.5 border border-gray-200 rounded w-full bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none"
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default PropertyView;
