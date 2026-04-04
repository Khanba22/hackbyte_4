"use client";
import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { Handle, Position } from "@xyflow/react";
import { Plus, Expand, Shrink, Edit, ChevronRight, Settings, Trash2 } from "lucide-react";
import { ServiceNodeDataInterface } from "@/interfaces/uiNodeInterfaces/ServiceNodeInterface";
import { FunctionInterface, FunctionAttachmentType, ParameterType } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { VisualDesignSchema, getEndpointVisualConfig, getEntityColor, getEntityColors } from "@/constants/backend/backendEntityColors";
import { EntityColors } from "@/constants/backend/entityColors";
import { StepEditor, useBackendEntityOptions, useBackendEntityOperations } from "../SharedComponents";

interface CustomNodeProps {
  id: string;
  data: ServiceNodeDataInterface & {
    onEdit?: (serviceId: string) => void;
    onDelete?: (serviceId: string) => void;
    // New callbacks for state management
    onFunctionsChange?: (functions: FunctionInterface[]) => void;
    onDataMembersChange?: (dataMembers: Record<string, string>) => void;
  };
}

// Helper function to get default functions for authentication service
const getAuthServiceFunctions = (): FunctionInterface[] => {
  return [
    {
      id: "registerUser",
      functionName: "registerUser",
      description: "Register a new user with email and password",
      inputParameters: [
        { parameterName: "email", parameterType: ParameterType.STRING, required: true },
        { parameterName: "password", parameterType: ParameterType.STRING, required: true },
        { parameterName: "username", parameterType: ParameterType.STRING, required: true },
      ],
      output: { parameterName: "result", parameterType: ParameterType.OBJECT, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    },
    {
      id: "loginUser",
      functionName: "loginUser",
      description: "Authenticate user with email and password",
      inputParameters: [
        { parameterName: "email", parameterType: ParameterType.STRING, required: true },
        { parameterName: "password", parameterType: ParameterType.STRING, required: true },
      ],
      output: { parameterName: "result", parameterType: ParameterType.OBJECT, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    },
    {
      id: "authenticateWithGoogle",
      functionName: "authenticateWithGoogle",
      description: "Authenticate user with Google OAuth token",
      inputParameters: [
        { parameterName: "token", parameterType: ParameterType.STRING, required: true },
      ],
      output: { parameterName: "result", parameterType: ParameterType.OBJECT, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    },
    {
      id: "refreshAccessToken",
      functionName: "refreshAccessToken",
      description: "Refresh access token using refresh token",
      inputParameters: [
        { parameterName: "refreshToken", parameterType: ParameterType.STRING, required: true },
      ],
      output: { parameterName: "result", parameterType: ParameterType.OBJECT, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    },
    {
      id: "logoutUser",
      functionName: "logoutUser",
      description: "Logout user and invalidate refresh token",
      inputParameters: [
        { parameterName: "refreshToken", parameterType: ParameterType.STRING, required: true },
      ],
      output: { parameterName: "result", parameterType: ParameterType.OBJECT, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    },
    {
      id: "getUserById",
      functionName: "getUserById",
      description: "Get user by ID",
      inputParameters: [
        { parameterName: "id", parameterType: ParameterType.NUMBER, required: true },
      ],
      output: { parameterName: "user", parameterType: ParameterType.OBJECT, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    },
  ];
};

const BackendServiceNodeComponent: React.FC<CustomNodeProps> = ({ id, data }) => {
  const service = data.service;
  const isExpanded = data.isExpanded ?? service.ui?.isExpanded ?? true;
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingFunctionId, setEditingFunctionId] = useState<string | null>(null);
  const [showAddFunction, setShowAddFunction] = useState(false);
  const [newFunctionName, setNewFunctionName] = useState("");

  // Memoize expensive calculations
  const themeColor = useMemo(() => getEntityColor("service"), []);
  const colors = useMemo(() => getEntityColors("service"), []);

  // Use shared hooks
  const { addServiceFunction, removeServiceFunction } = useBackendEntityOperations();

  // Handler to toggle expansion state - memoized
  // NOTE: UI state changes (like isExpanded) do NOT set updated: true
  const handleToggleExpand = useCallback(() => {
    const setExpanded = (data as any).setModelNodeExpanded;
    if (typeof setExpanded === 'function') {
      setExpanded(id, !isExpanded);
    }
  }, [id, isExpanded, data]);

  // Get functions - use default auth functions if service is authentication service
  const serviceFunctions = useMemo(() => {
    if (service.serviceName.toLowerCase().includes("auth") &&
      (!service.serviceFunctions || service.serviceFunctions.length === 0)) {
      return getAuthServiceFunctions();
    }
    return service.serviceFunctions || [];
  }, [service.serviceFunctions, service.serviceName]);

  const [localFunctions, setLocalFunctions] = useState<FunctionInterface[]>(serviceFunctions);

  // Sync local state when not in edit mode
  useEffect(() => {
    if (!isEditMode) {
      setLocalFunctions(serviceFunctions);
    }
  }, [serviceFunctions, isEditMode]);

  const dataMembers = service.dataMembers || {};
  const hasDataMembers = Object.keys(dataMembers).length > 0;
  const hasFunctions = localFunctions.length > 0;

  // Check if size is specified in data (for larger nodes)
  const nodeWidth = (isExpanded ? 380 : 'auto');
  const nodeMinHeight = (isExpanded ? 200 : 'auto');

  // Toggle edit mode
  const toggleEditMode = useCallback(() => {
    setIsEditMode(!isEditMode);
    setEditingFunctionId(null);
    setShowAddFunction(false);
  }, [isEditMode]);

  // Handle adding a new function
  const handleAddFunction = useCallback(() => {
    if (!newFunctionName.trim()) return;

    const newFunc: FunctionInterface = {
      id: `func_${Date.now()}`,
      functionName: newFunctionName.trim(),
      description: "",
      inputParameters: [],
      output: { parameterName: "result", parameterType: ParameterType.ANY, required: true },
      implementationSteps: [],
      attachmentTypes: [FunctionAttachmentType.SERVICE],
      sdkUsed: [],
      servicesNeeded: [],
      externalFunctionsNeeded: [],
      isAsync: true,
    };

    const updatedFunctions = [...localFunctions, newFunc];
    setLocalFunctions(updatedFunctions);

    if (data.onFunctionsChange) {
      data.onFunctionsChange(updatedFunctions);
    }

    setNewFunctionName("");
    setShowAddFunction(false);
  }, [newFunctionName, localFunctions, data.onFunctionsChange]);

  // Handle removing a function
  const handleRemoveFunction = useCallback((funcId: string) => {
    const updatedFunctions = localFunctions.filter(f => f.id !== funcId);
    setLocalFunctions(updatedFunctions);

    if (data.onFunctionsChange) {
      data.onFunctionsChange(updatedFunctions);
    }
  }, [localFunctions, data.onFunctionsChange]);

  // Handle updating function steps
  const handleFunctionStepsChange = useCallback((funcId: string, newSteps: string[]) => {
    const updatedFunctions = localFunctions.map(f => {
      if (f.id === funcId) {
        return { ...f, implementationSteps: newSteps };
      }
      return f;
    });
    setLocalFunctions(updatedFunctions);

    if (data.onFunctionsChange) {
      data.onFunctionsChange(updatedFunctions);
    }
  }, [localFunctions, data.onFunctionsChange]);

  return (
    <div
      className={`bg-[var(--primaryBackground)] border-2 rounded-xl shadow-lg relative transition-all duration-300 ease-out ${isExpanded ? 'scale-100' : 'w-auto inline-block scale-95'} hover:shadow-xl`}
      style={{
        width: typeof nodeWidth === 'number' ? `${nodeWidth}px` : nodeWidth,
        minHeight: typeof nodeMinHeight === 'number' ? `${nodeMinHeight}px` : nodeMinHeight,
        borderColor: colors.primary,
        borderStyle: "dashed",
        boxShadow: `0 4px 6px -1px ${colors.primary}20, 0 2px 4px -1px ${colors.primary}10`,
      }}
    >
      {/* Single source handle at bottom center for service connections - Enhanced */}
      <Handle
        type="source"
        position={Position.Bottom}
        id={`${id}-service-source`}
        title="Connect to Endpoints"
        style={{
          background: themeColor,
          width: "14px",
          height: "14px",
          borderRadius: "50%",
          border: "3px solid white",
          bottom: "0",
          left: "50%",
          transform: "translate(-50%, 50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${themeColor}60, 0 0 0 2px ${themeColor}20`
        }}
      />

      {/* Function handles on the right side - Only render when COLLAPSED, enhanced visibility */}
      {!isExpanded && localFunctions.map((func: FunctionInterface, index: number) => {
        // Distribute handles vertically when collapsed
        const totalFunctions = localFunctions.length;
        const spacing = totalFunctions > 1 ? 100 / (totalFunctions + 1) : 50;
        const topPercent = spacing * (index + 1);

        return (
          <Handle
            key={`handle-collapsed-${func.id}`}
            type="source"
            position={Position.Right}
            id={`service-function-${func.id}`}
            title={`Connect Function: ${func.functionName}`}
            style={{
              background: themeColor,
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              border: "3px solid white",
              right: "0",
              top: `${topPercent}%`,
              transform: "translate(50%, -50%)",
              zIndex: 10,
              boxShadow: `0 2px 4px ${themeColor}60, 0 0 0 2px ${themeColor}20`
            }}
          />
        );
      })}

      {isExpanded ? (
        <>
          {/* Header */}
          <div
            className="p-3 text-white rounded-t-xl flex justify-between items-center w-full relative overflow-hidden"
            style={{ backgroundColor: themeColor }}
          >
            <div className="flex items-center gap-2 flex-1 relative z-10">
              {React.createElement(VisualDesignSchema.service.icon, {
                size: 20,
                className: "drop-shadow-sm"
              })}
              <div className="text-white text-sm font-semibold px-1 py-0.5">
                {service.serviceName || "Service Name"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {service.isSingleton && (
                <span className="text-xs bg-white/20 px-2 py-1 rounded">Singleton</span>
              )}
              <button
                onClick={toggleEditMode}
                className={`p-1 rounded-full transition-colors duration-200 w-fit ${isEditMode ? 'bg-white/40' : 'hover:bg-white/20'}`}
                style={{ backgroundColor: isEditMode ? undefined : `${themeColor}90` }}
                aria-label="Toggle Edit Mode"
                title={isEditMode ? "Exit edit mode" : "Edit service"}
              >
                <Settings size={16} />
              </button>
              {data.onEdit && (
                <button
                  onClick={() => data.onEdit?.(service.id)}
                  className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/20"
                  style={{ backgroundColor: `${themeColor}90` }}
                  aria-label="Edit Service"
                  title="Edit Service"
                >
                  <Edit size={16} />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (data.onDelete && window.confirm(`Are you sure you want to delete the service "${service.serviceName}"? This will also remove all references to this service from functions, middlewares, routes, and external functions.`)) {
                    data.onDelete(service.id);
                  }
                }}
                className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-red-500/30"
                style={{ backgroundColor: `${themeColor}90` }}
                aria-label="Delete Service"
                title="Delete Service"
              >
                <Trash2 size={16} />
              </button>
              <button
                onClick={handleToggleExpand}
                className="p-1 rounded-full transition-colors duration-200 w-fit"
                style={{ backgroundColor: `${themeColor}90` }}
                aria-label="Collapse"
              >
                <Shrink size={18} />
              </button>
            </div>
          </div>

          {/* Body - Class Diagram Style */}
          <div className="p-3" style={{ backgroundColor: colors.background }}>
            {/* Description Section */}
            {service.description && (
              <div className="mb-2">
                <div className="text-xs font-semibold mb-1" style={{ color: colors.text }}>
                  Description
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-80 p-2 bg-[var(--hoverBackground)] rounded">
                  {service.description}
                </div>
              </div>
            )}

            {/* Service Metadata */}
            <div className="mb-2 flex flex-wrap gap-2">
              {service.accessModifier && (
                <span className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                  {service.accessModifier}
                </span>
              )}
              {service.extends && (
                <span className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                  extends {service.extends}
                </span>
              )}
              {service.implements && service.implements.length > 0 && (
                <span className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                  implements {service.implements.join(', ')}
                </span>
              )}
              {service.isSingleton && (
                <span className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                  Singleton
                </span>
              )}
            </div>

            {/* Code Generation Status */}
            {(service.codeGenerationStatus || service.codeGenerationError) && (
              <div className="mb-2">
                <div className="text-xs font-semibold mb-1" style={{ color: colors.text }}>
                  Code Generation
                </div>
                <div className="flex items-center gap-2">
                  {service.codeGenerationStatus && (
                    <span className={`text-xs px-2 py-1 rounded ${
                      service.codeGenerationStatus === 'completed' ? 'bg-green-500/20 text-green-600' :
                      service.codeGenerationStatus === 'error' ? 'bg-red-500/20 text-red-600' :
                      service.codeGenerationStatus === 'in_progress' ? 'bg-blue-500/20 text-blue-600' :
                      'bg-gray-500/20 text-gray-600'
                    }`}>
                      {service.codeGenerationStatus}
                    </span>
                  )}
                  {service.codeGenerationError && (
                    <span className="text-xs text-red-600 opacity-80">
                      {service.codeGenerationError}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* File Information */}
            {(service.filePath || service.fileName) && (
              <div className="mb-2">
                <div className="text-xs font-semibold mb-1" style={{ color: colors.text }}>
                  File Location
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-70">
                  {service.filePath ? `${service.filePath}/` : ''}{service.fileName || 'N/A'}
                </div>
              </div>
            )}

            {/* Properties Section */}
            <div className="mb-2">
              <div className="text-xs font-semibold mb-2" style={{ color: colors.text }}>
                Properties
              </div>
              {!hasDataMembers ? (
                <div className="text-xs text-[var(--primaryText)] opacity-50 italic mb-2">
                  No properties defined
                </div>
              ) : (
                <div className="space-y-1 mb-2">
                  {Object.entries(dataMembers).map(([key, value]) => {
                    const memberValue = typeof value === 'string' ? value : (value as any);
                    const memberType = typeof value === 'string' ? value : (memberValue?.type || 'unknown');
                    const memberDesc = typeof value === 'object' && memberValue?.description ? memberValue.description : '';
                    return (
                      <div
                        key={key}
                        className="flex items-start gap-2 p-1.5 bg-[var(--hoverBackground)] rounded text-xs group relative"
                      >
                        <ChevronRight size={12} className="text-[var(--primaryText)] opacity-50 mt-0.5" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[var(--primaryText)] font-medium">{key}</span>
                            <span className="text-[var(--primaryText)] opacity-60 text-xs">: {memberType}</span>
                            {typeof value === 'object' && memberValue?.readonly && (
                              <span className="text-xs px-1 py-0.5 bg-blue-500/20 text-blue-600 rounded">readonly</span>
                            )}
                          </div>
                          {memberDesc && (
                            <div className="text-[var(--primaryText)] opacity-50 text-[10px] mt-0.5">
                              {memberDesc}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {isEditMode && (
                <button
                  className="w-full text-xs py-1.5 px-2 text-white rounded-md flex items-center justify-center gap-1 transition-colors duration-200 hover:opacity-90"
                  style={{ backgroundColor: themeColor }}
                >
                  <Plus size={12} /> Add Property
                </button>
              )}
            </div>

            {/* Dependencies Section */}
            {service.dependencies && (
              <div className="mb-2">
                <div className="text-xs font-semibold mb-2" style={{ color: colors.text }}>
                  Dependencies
                </div>
                <div className="space-y-2">
                  {service.dependencies.packages && service.dependencies.packages.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">Packages:</div>
                      <div className="flex flex-wrap gap-1">
                        {service.dependencies.packages.map((pkg, idx) => (
                          <span key={idx} className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                            {pkg.name}{pkg.version ? `@${pkg.version}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {service.dependencies.services && service.dependencies.services.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">Services:</div>
                      <div className="flex flex-wrap gap-1">
                        {service.dependencies.services.map((svcId, idx) => (
                          <span key={idx} className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                            {svcId}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {service.dependencies.models && service.dependencies.models.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">Models:</div>
                      <div className="flex flex-wrap gap-1">
                        {service.dependencies.models.map((modelId, idx) => (
                          <span key={idx} className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                            {modelId}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {service.dependencies.externalApis && service.dependencies.externalApis.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">External APIs:</div>
                      <div className="space-y-1">
                        {service.dependencies.externalApis.map((api, idx) => (
                          <div key={idx} className="text-xs p-1.5 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                            <div className="font-medium">{api.name}</div>
                            {api.baseUrl && <div className="opacity-70">{api.baseUrl}</div>}
                            {api.description && <div className="opacity-60 text-[10px]">{api.description}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Services Required */}
            {service.servicesRequired && service.servicesRequired.length > 0 && (
              <div className="mb-2">
                <div className="text-xs font-semibold mb-2" style={{ color: colors.text }}>
                  Required Services
                </div>
                <div className="flex flex-wrap gap-1">
                  {service.servicesRequired.map((svcId, idx) => (
                    <span key={idx} className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                      {svcId}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Initialization */}
            {service.initialization && (
              <div className="mb-2">
                <div className="text-xs font-semibold mb-1" style={{ color: colors.text }}>
                  Initialization
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-80 p-2 bg-[var(--hoverBackground)] rounded font-mono">
                  {service.initialization}
                </div>
              </div>
            )}

            {/* Entity Status */}
            <div className="mb-2 flex items-center gap-2">
              {service.updated && (
                <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-600 rounded">
                  Updated
                </span>
              )}
              {service.isStaticGenerated && (
                <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-600 rounded">
                  Static Generated
                </span>
              )}
            </div>

            {/* Functions Section */}
            <div className="mb-2">
              <div className="text-xs font-semibold mb-2" style={{ color: colors.text }}>
                Functions
              </div>
              {!hasFunctions ? (
                <div className="text-xs text-[var(--primaryText)] opacity-50 italic mb-2">
                  No functions defined
                </div>
              ) : (
                <div className="space-y-1">
                  {localFunctions.map((func: FunctionInterface, index: number) => (
                    <div
                      key={func.id}
                      className="bg-[var(--hoverBackground)] rounded text-xs group relative"
                    >
                      <div
                        className="flex items-center gap-2 p-1.5"
                        style={{ position: "relative", paddingRight: "0" }}
                      >
                        {/* Handles for Dependencies */}
                        <Handle
                          type="target"
                          position={Position.Left}
                          id={`service-function-model-${func.id}`}
                          style={{
                            background: EntityColors.databaseModel,
                            width: "10px",
                            height: "10px",
                            left: "-6px",
                            top: "20%",
                            zIndex: 20,
                            border: "2px solid white"
                          }}
                          title="Attach Model"
                        />
                        <Handle
                          type="target"
                          position={Position.Left}
                          id={`service-function-service-${func.id}`}
                          style={{
                            background: EntityColors.service,
                            width: "10px",
                            height: "10px",
                            left: "-6px",
                            top: "50%",
                            zIndex: 20,
                            border: "2px solid white"
                          }}
                          title="Attach Service"
                        />
                        <Handle
                          type="target"
                          position={Position.Left}
                          id={`service-function-external-${func.id}`}
                          style={{
                            background: EntityColors.function,
                            width: "10px",
                            height: "10px",
                            left: "-6px",
                            top: "80%",
                            zIndex: 20,
                            border: "2px solid white"
                          }}
                          title="Attach External Function"
                        />
                        <ChevronRight size={12} className="text-[var(--primaryText)] opacity-50" />
                        <span className="text-[var(--primaryText)] font-medium flex-1">{func.functionName}</span>
                        {func.inputParameters && func.inputParameters.length > 0 && (
                          <span className="text-[var(--primaryText)] opacity-50 text-xs">
                            ({func.inputParameters.length})
                          </span>
                        )}
                        {isEditMode && (
                          <button
                            onClick={() => handleRemoveFunction(func.id)}
                            className="p-1 hover:bg-red-500/20 rounded text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Remove function"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                        {!isEditMode && (
                          <button
                            className="p-1 hover:bg-[var(--primaryBackground)] rounded transition-colors opacity-0 group-hover:opacity-100"
                            aria-label="Function settings"
                            title="Function settings"
                            onClick={() => setEditingFunctionId(editingFunctionId === func.id ? null : func.id)}
                          >
                            <Settings size={12} className="text-[var(--primaryText)]" />
                          </button>
                        )}
                        <Handle
                          type="source"
                          position={Position.Right}
                          id={`service-function-${func.id}`}
                          style={{
                            background: themeColor,
                            width: "10px",
                            height: "10px",
                            borderRadius: "50%",
                            border: "2px solid white",
                            zIndex: 10
                          }}
                        />
                      </div>

                      {/* Function Steps Editor - shown when editing */}
                      {(isEditMode || editingFunctionId === func.id) && (
                        <div className="px-2 pb-2 pt-1 border-t border-[var(--primaryBorder)]">
                          <StepEditor
                            steps={func.implementationSteps || []}
                            onChange={(newSteps) => handleFunctionStepsChange(func.id, newSteps)}
                            label="Implementation Steps"
                            placeholder="Add implementation step..."
                            disabled={!isEditMode && editingFunctionId !== func.id}
                            showNumbers={true}
                            size="sm"
                            themeColor={themeColor}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Add Function UI */}
              {isEditMode && (
                <>
                  {showAddFunction ? (
                    <div className="mt-2 p-2 bg-[var(--hoverBackground)] rounded border border-[var(--primaryBorder)]">
                      <input
                        type="text"
                        value={newFunctionName}
                        onChange={(e) => setNewFunctionName(e.target.value)}
                        placeholder="Function name..."
                        className="w-full text-xs p-2 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded mb-2 text-[var(--primaryText)] focus:outline-none focus:ring-1"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddFunction();
                          if (e.key === 'Escape') {
                            setShowAddFunction(false);
                            setNewFunctionName("");
                          }
                        }}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={handleAddFunction}
                          disabled={!newFunctionName.trim()}
                          className="flex-1 text-xs py-1.5 px-2 text-white rounded-md flex items-center justify-center gap-1 transition-colors duration-200 hover:opacity-90 disabled:opacity-50"
                          style={{ backgroundColor: themeColor }}
                        >
                          Add
                        </button>
                        <button
                          onClick={() => {
                            setShowAddFunction(false);
                            setNewFunctionName("");
                          }}
                          className="flex-1 text-xs py-1.5 px-2 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)] transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAddFunction(true)}
                      className="w-full text-xs py-1.5 px-2 text-white rounded-md flex items-center justify-center gap-1 transition-colors duration-200 hover:opacity-90 mt-2"
                      style={{ backgroundColor: themeColor }}
                    >
                      <Plus size={12} /> Add Function
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        // Collapsed view - Enhanced with more information
        <div
          className="relative flex flex-col items-start px-3 py-2.5 rounded-xl overflow-visible cursor-pointer select-none min-w-[160px] transition-all duration-300 ease-out hover:scale-[1.02] border-2 shadow-md"
          aria-label="Expand service"
          onClick={handleToggleExpand}
          style={{
            backgroundColor: themeColor,
            borderColor: colors.primary,
            borderStyle: "dashed",
            boxShadow: `0 4px 6px ${colors.primary}40, 0 2px 4px ${colors.primary}20`,
          }}
        >
          {/* Top row: Icon, name, singleton badge */}
          <div className="flex items-center justify-between w-full mb-1.5">
            <div className="flex items-center gap-2">
              {React.createElement(VisualDesignSchema.service.icon, {
                size: 16,
                className: "text-white drop-shadow-sm"
              })}
              <span className="text-white text-sm font-semibold truncate flex-1">
                {service.serviceName || "Service"}
              </span>
            </div>
            {service.isSingleton && (
              <span className="text-white/90 text-[10px] px-1.5 py-0.5 bg-white/25 rounded font-semibold whitespace-nowrap ml-2">
                Singleton
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleExpand();
              }}
              aria-label="Expand"
              className="rounded-full p-1 transition-all duration-200 hover:bg-white/20 z-20 ml-2"
            >
              <Expand size={14} className="text-white" />
            </button>
          </div>

          {/* Function count and status */}
          <div className="flex items-center gap-3 text-white/80 text-xs w-full">
            <span className="flex items-center gap-1">
              <ChevronRight size={12} />
              {localFunctions.length} function{localFunctions.length !== 1 ? 's' : ''}
            </span>
            {service.updated && (
              <span className="text-white/70 text-[10px] px-1.5 py-0.5 bg-white/20 rounded">
                Updated
              </span>
            )}
            {service.isStaticGenerated && !service.updated && (
              <span className="text-white/70 text-[10px] px-1.5 py-0.5 bg-white/20 rounded">
                Static
              </span>
            )}
          </div>

          {/* Data members count if any */}
          {hasDataMembers && (
            <div className="text-white/70 text-[10px] mt-1">
              {Object.keys(dataMembers).length} propert{Object.keys(dataMembers).length !== 1 ? 'ies' : 'y'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export default React.memo(BackendServiceNodeComponent, (prevProps, nextProps) => {
  const prevService = prevProps.data.service;
  const nextService = nextProps.data.service;

  // Check if expanded state changed
  const prevExpanded = prevProps.data.isExpanded ?? prevService.ui?.isExpanded;
  const nextExpanded = nextProps.data.isExpanded ?? nextService.ui?.isExpanded;

  if (prevProps.id !== nextProps.id) return false;
  if (prevExpanded !== nextExpanded) return false;

  // Check if service properties changed (shallow comparison for arrays)
  if (
    prevService.id !== nextService.id ||
    prevService.serviceName !== nextService.serviceName ||
    prevService.description !== nextService.description ||
    prevService.isSingleton !== nextService.isSingleton ||
    prevService.updated !== nextService.updated ||
    prevService.isStaticGenerated !== nextService.isStaticGenerated
  ) {
    return false;
  }

  // Check serviceFunctions array
  const prevFunctions = prevService.serviceFunctions || [];
  const nextFunctions = nextService.serviceFunctions || [];
  if (prevFunctions.length !== nextFunctions.length ||
    prevFunctions.some((f, i) => f.id !== nextFunctions[i]?.id)) {
    return false;
  }

  if (prevProps.data.onEdit !== nextProps.data.onEdit) return false;

  return true;
});
