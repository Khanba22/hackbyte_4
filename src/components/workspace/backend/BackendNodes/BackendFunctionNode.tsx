"use client";
import React, { useState, useCallback, useMemo } from "react";
import { Handle, Position, type NodeProps, useReactFlow } from "@xyflow/react";
import { ChevronDown, ChevronRight, MessageSquare, ExternalLink, Settings, Trash2, Edit } from "lucide-react";
import { EntityColors } from "@/constants/backend/entityColors";
import { Parameters, ParameterField } from "@/data/backendViewData";
import { EntitySelector, StepEditor, useBackendEntityOptions, useBackendEntityOperations } from "../SharedComponents";

interface BackendFunctionNodeData {
  label: string;
  method: string;
  name: string;
  description: string;
  steps: string[];
  expanded: boolean;
  services?: string[];
  parameters?: Parameters;
  onToggleExpand?: () => void;
  onNavigateToModel?: (modelId: string) => void;
  onDelete?: (functionId: string) => void;
  onEdit?: (functionId: string) => void;
  // New callbacks for state management
  onStepsChange?: (steps: string[]) => void;
  onServicesChange?: (serviceIds: string[]) => void;
  onDescriptionChange?: (description: string) => void;
  // Entity ID for operations
  functionId?: string;
  // Edit mode
  isEditable?: boolean;
}

// @ts-ignore - NodeProps type constraint issue with custom data types
const BackendFunctionNode: React.FC<NodeProps<BackendFunctionNodeData>> = ({ data, id }) => {
  const [showChat, setShowChat] = useState(false);
  const [showParameters, setShowParameters] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const functionData = data as any;
  const isExpanded = functionData.expanded || false;
  const isEditable = functionData.isEditable ?? true;
  const { fitView, getNode } = useReactFlow();

  // Use shared hooks for entity options and operations
  const { services: availableServices, getServiceById } = useBackendEntityOptions();
  const { reorderSteps } = useBackendEntityOperations();

  // Memoize expensive calculations
  const methodColor = useMemo(() => EntityColors.function, []);

  // Local state for editing
  const [localSteps, setLocalSteps] = useState<string[]>(functionData.steps || []);
  const [localServices, setLocalServices] = useState<string[]>(functionData.services || []);
  const [localDescription, setLocalDescription] = useState(functionData.description || "");

  // Sync local state with props when not in edit mode - optimized
  React.useEffect(() => {
    if (!isEditMode) {
      const newSteps = functionData.steps || [];
      const newServices = functionData.services || [];
      const newDescription = functionData.description || "";

      // Only update if values actually changed
      if (localSteps.length !== newSteps.length ||
        localSteps.some((step, i) => step !== newSteps[i])) {
        setLocalSteps(newSteps);
      }
      if (localServices.length !== newServices.length ||
        localServices.some((id, i) => id !== newServices[i])) {
        setLocalServices(newServices);
      }
      if (localDescription !== newDescription) {
        setLocalDescription(newDescription);
      }
    }
  }, [functionData.steps, functionData.services, functionData.description, isEditMode]);

  // Handle parameter field click - navigate to model
  const handleParameterClick = useCallback((modelId: string) => {
    if (functionData.onNavigateToModel) {
      functionData.onNavigateToModel(modelId);
    } else {
      // Fallback: try to find and focus on the model node
      const modelNodeId = `model-${modelId}`;
      const modelNode = getNode(modelNodeId);
      if (modelNode) {
        fitView({ nodes: [modelNode], duration: 500, padding: 0.2 });
      }
    }
  }, [functionData.onNavigateToModel, getNode, fitView]);

  // Handle steps change
  const handleStepsChange = useCallback((newSteps: string[]) => {
    setLocalSteps(newSteps);
    if (functionData.onStepsChange) {
      functionData.onStepsChange(newSteps);
    }
  }, [functionData.onStepsChange]);

  // Handle services change
  const handleServicesChange = useCallback((newServices: string | string[]) => {
    const servicesArray = Array.isArray(newServices) ? newServices : [newServices];
    setLocalServices(servicesArray);
    if (functionData.onServicesChange) {
      functionData.onServicesChange(servicesArray);
    }
  }, [functionData.onServicesChange]);

  // Handle description change
  const handleDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newDesc = e.target.value;
    setLocalDescription(newDesc);
    if (functionData.onDescriptionChange) {
      functionData.onDescriptionChange(newDesc);
    }
  }, [functionData.onDescriptionChange]);

  // Toggle edit mode
  const toggleEditMode = useCallback(() => {
    setIsEditMode(!isEditMode);
  }, [isEditMode]);

  // Get selected service names for display
  const selectedServiceNames = useMemo(() => {
    return localServices.map(id => {
      const service = getServiceById(id);
      return service?.name || id;
    });
  }, [localServices, getServiceById]);

  // Get entity colors for handles
  const modelColor = EntityColors.databaseModel;
  const functionColor = EntityColors.function;

  // Generate handle IDs following the naming convention (consistent with left handle pattern)
  const functionName = functionData.name || 'function';

  return (
    <div className="bg-[var(--primaryBackground)] border-2 border-[var(--primaryBorder)] rounded-lg shadow-md min-w-[180px] relative">
      {/* Top handles for ingress connections - Enhanced visibility */}
      {/* Top left: Model ingress (database models only) */}
      <Handle
        type="target"
        position={Position.Top}
        id={`function-${functionName}-model-target`}
        title="Connect Models (Database)"
        style={{
          background: modelColor,
          width: "14px",
          height: "14px",
          border: "3px solid white",
          top: "-7px",
          left: "30%",
          transform: "translateX(-50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${modelColor}60, 0 0 0 2px ${modelColor}20`
        }}
      />

      {/* Top center: Function ingress (when this function is used by another function) */}
      <Handle
        type="target"
        position={Position.Top}
        id={`function-${functionName}-function-target`}
        title="Connect from Other Functions"
        style={{
          background: functionColor,
          width: "14px",
          height: "14px",
          border: "3px solid white",
          top: "-7px",
          left: "70%",
          transform: "translateX(-50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${functionColor}60, 0 0 0 2px ${functionColor}20`
        }}
      />

      {/* Bottom handle: Function source (when this function uses another function) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id={`function-${functionName}-function-source`}
        title="Connect to Other Functions"
        style={{
          background: functionColor,
          width: "14px",
          height: "14px",
          border: "3px solid white",
          bottom: "-7px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${functionColor}60, 0 0 0 2px ${functionColor}20`
        }}
      />

      <Handle
        type="target"
        position={Position.Left}
        id={`function-${functionName}-target`}
        title="Connect Services/Middleware"
        style={{
          background: methodColor,
          width: "14px",
          height: "14px",
          border: "3px solid white",
          left: "-7px",
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${methodColor}60, 0 0 0 2px ${methodColor}20`
        }}
      />

      <div className="p-3">
        {/* Header with method badge and name */}
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[var(--primaryBorder)]">
          <span
            className="px-2.5 py-1 rounded-md text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: methodColor }}
          >
            {functionData.method || "FUNC"}
          </span>
          <span className="text-sm font-semibold text-[var(--primaryText)] flex-1 truncate">
            {functionData.name || "Unnamed Function"}
          </span>
          {isEditable && (
            <>
              <button
                onClick={toggleEditMode}
                className={`p-1.5 rounded-md transition-colors ${isEditMode ? 'bg-[var(--accentColor)] text-white' : 'hover:bg-[var(--hoverBackground)]'}`}
                title={isEditMode ? "Exit edit mode" : "Edit function"}
              >
                <Settings size={14} />
              </button>
              {functionData.onEdit && functionData.functionId && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    functionData.onEdit?.(functionData.functionId!);
                  }}
                  className="p-1.5 rounded-md transition-colors hover:bg-[var(--hoverBackground)]"
                  title="Edit function in drawer"
                >
                  <Edit size={14} />
                </button>
              )}
              {functionData.onDelete && functionData.functionId && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm(`Are you sure you want to delete the function "${functionData.name}"? This will also remove all references to this function from services, middlewares, and endpoints.`)) {
                      functionData.onDelete?.(functionData.functionId!);
                    }
                  }}
                  className="p-1.5 rounded-md transition-colors hover:bg-red-500/30"
                  title="Delete function"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Description - Editable in edit mode */}
        {isEditMode ? (
          <textarea
            value={localDescription}
            onChange={handleDescriptionChange}
            placeholder="Enter function description..."
            className="w-full text-xs text-[var(--primaryText)] bg-[var(--hoverBackground)] border border-[var(--primaryBorder)] rounded p-2 mb-2 resize-none focus:outline-none focus:ring-1"
            rows={2}
          />
        ) : (
          <div className="text-xs text-[var(--primaryText)] opacity-70 mb-2 line-clamp-2">
            {localDescription || functionData.description}
          </div>
        )}

        {/* Function Metadata */}
        {functionData.functionId && (
          <div className="mb-2 flex flex-wrap gap-2">
            {(functionData as any).isAsync !== undefined && (
              <span className={`text-xs px-2 py-1 rounded ${(functionData as any).isAsync ? 'bg-blue-500/20 text-blue-600' : 'bg-gray-500/20 text-gray-600'
                }`}>
                {(functionData as any).isAsync ? 'Async' : 'Sync'}
              </span>
            )}
            {(functionData as any).returnType && (
              <span className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                Returns: {(functionData as any).returnType}
              </span>
            )}
            {(functionData as any).attachmentTypes && (functionData as any).attachmentTypes.length > 0 && (
              <span className="text-xs px-2 py-1 bg-[var(--hoverBackground)] rounded text-[var(--primaryText)]">
                Attachable: {(functionData as any).attachmentTypes.join(', ')}
              </span>
            )}
          </div>
        )}

        {/* File Information */}
        {functionData.filePath || functionData.fileName ? (
          <div className="mb-2">
            <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
              File Location
            </div>
            <div className="text-xs text-[var(--primaryText)] opacity-70">
              {functionData.filePath ? `${functionData.filePath}/` : ''}{functionData.fileName || 'N/A'}
            </div>
          </div>
        ) : null}

        {/* Code Generation Status */}
        {functionData.codeGenerationStatus || functionData.codeGenerationError ? (
          <div className="mb-2">
            <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
              Code Generation
            </div>
            <div className="flex items-center gap-2">
              {functionData.codeGenerationStatus && (
                <span className={`text-xs px-2 py-1 rounded ${functionData.codeGenerationStatus === 'completed' ? 'bg-green-500/20 text-green-600' :
                  functionData.codeGenerationStatus === 'error' ? 'bg-red-500/20 text-red-600' :
                    functionData.codeGenerationStatus === 'in_progress' ? 'bg-blue-500/20 text-blue-600' :
                      'bg-gray-500/20 text-gray-600'
                  }`}>
                  {functionData.codeGenerationStatus}
                </span>
              )}
              {functionData.codeGenerationError && (
                <span className="text-xs text-red-600 opacity-80">
                  {functionData.codeGenerationError}
                </span>
              )}
            </div>
          </div>
        ) : null}

        {/* Entity Status */}
        <div className="mb-2 flex items-center gap-2">
          {functionData.updated && (
            <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-600 rounded">
              Updated
            </span>
          )}
          {functionData.isStaticGenerated && (
            <span className="text-xs px-2 py-1 bg-blue-500/20 text-blue-600 rounded">
              Static Generated
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={functionData.onToggleExpand}
            className="flex items-center gap-1 text-xs text-[var(--primaryText)] hover:opacity-80 transition"
          >
            {isExpanded ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
            <span>{isExpanded ? "Collapse" : "Expand"}</span>
          </button>

          <button
            onClick={() => setShowChat(!showChat)}
            className="flex items-center gap-1 text-xs text-[var(--primaryText)] hover:opacity-80 transition ml-auto"
          >
            <MessageSquare size={14} />
            <span>Chat</span>
          </button>
        </div>

        {isExpanded && (
          <div className="mt-3 space-y-3">
            {/* Services Selector - Dropdown instead of text */}
            <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
              <EntitySelector
                entityType="service"
                options={availableServices}
                value={localServices}
                onChange={handleServicesChange}
                multiple={true}
                label="Services"
                placeholder="Select services..."
                disabled={!isEditMode && !isEditable}
                searchable={true}
                showAddNew={false}
                size="sm"
                themeColor={methodColor}
              />

              {/* Display selected services as badges when not in edit mode */}
              {!isEditMode && selectedServiceNames.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {selectedServiceNames.map((name, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* SDKs Used */}
            {functionData.sdkUsed && functionData.sdkUsed.length > 0 && (
              <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                <div className="font-semibold mb-2 text-[var(--primaryText)]">SDKs Used:</div>
                <div className="flex flex-wrap gap-1">
                  {functionData.sdkUsed.map((sdk: string, index: number) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]"
                    >
                      {sdk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* External Functions Needed */}
            {functionData.externalFunctionsNeeded && functionData.externalFunctionsNeeded.length > 0 && (
              <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                <div className="font-semibold mb-2 text-[var(--primaryText)]">External Functions:</div>
                <div className="flex flex-wrap gap-1">
                  {functionData.externalFunctionsNeeded.map((func: string, index: number) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]"
                    >
                      {func}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Error Handling */}
            {functionData.errorHandling && (
              <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                <div className="font-semibold mb-2 text-[var(--primaryText)]">Error Handling:</div>
                <div className="space-y-1">
                  {functionData.errorHandling.throws && (
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Throws:</span> Yes
                    </div>
                  )}
                  {functionData.errorHandling.returnsError && (
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Returns Error:</span> Yes
                    </div>
                  )}
                  {functionData.errorHandling.errorTypes && functionData.errorHandling.errorTypes.length > 0 && (
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Error Types:</span> {functionData.errorHandling.errorTypes.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Dependencies */}
            {functionData.dependencies && (
              <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                <div className="font-semibold mb-2 text-[var(--primaryText)]">Dependencies:</div>
                <div className="space-y-2">
                  {functionData.dependencies.packages && functionData.dependencies.packages.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">Packages:</div>
                      <div className="flex flex-wrap gap-1">
                        {functionData.dependencies.packages.map((pkg: string, idx: number) => (
                          <span key={idx} className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]">
                            {pkg}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {functionData.dependencies.services && functionData.dependencies.services.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">Services:</div>
                      <div className="flex flex-wrap gap-1">
                        {functionData.dependencies.services.map((svc: string, idx: number) => (
                          <span key={idx} className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]">
                            {svc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {functionData.dependencies.models && functionData.dependencies.models.length > 0 && (
                    <div>
                      <div className="text-xs text-[var(--primaryText)] opacity-70 mb-1">Models:</div>
                      <div className="flex flex-wrap gap-1">
                        {functionData.dependencies.models.map((model: string, idx: number) => (
                          <span key={idx} className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]">
                            {model}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Models Required */}
            {functionData.modelsRequired && functionData.modelsRequired.length > 0 && (
              <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                <div className="font-semibold mb-2 text-[var(--primaryText)]">Models Required:</div>
                <div className="flex flex-wrap gap-1">
                  {functionData.modelsRequired.map((model: string, index: number) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]"
                    >
                      {model}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Steps - Row-based editor */}
            <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
              {isEditMode ? (
                <StepEditor
                  steps={localSteps}
                  onChange={handleStepsChange}
                  label="Implementation Steps"
                  placeholder="Add a step..."
                  disabled={false}
                  showNumbers={true}
                  size="sm"
                  themeColor={methodColor}
                />
              ) : (
                <>
                  <div className="font-semibold mb-2 text-[var(--primaryText)]">Steps:</div>
                  <ol className="list-decimal list-inside space-y-1 text-[var(--primaryText)] opacity-80">
                    {(localSteps.length > 0 ? localSteps : functionData.steps || []).map((step: string, index: number) => (
                      <li key={index} className="truncate">
                        {step}
                      </li>
                    ))}
                  </ol>
                  {(localSteps.length === 0 && (!functionData.steps || functionData.steps.length === 0)) && (
                    <div className="text-[var(--primaryText)] opacity-50 italic">
                      No steps defined
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Parameters */}
            {functionData.parameters && (
              <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                <button
                  onClick={() => setShowParameters(!showParameters)}
                  className="flex items-center gap-1 font-semibold mb-2 text-[var(--primaryText)] hover:opacity-80 transition w-full"
                >
                  {showParameters ? (
                    <ChevronDown size={14} />
                  ) : (
                    <ChevronRight size={14} />
                  )}
                  <span>Parameters</span>
                </button>

                {showParameters && (
                  <div className="space-y-3 mt-2">
                    {/* Input Parameters */}
                    {Object.keys(functionData.parameters.input || {}).length > 0 && (
                      <div>
                        <div className="font-medium mb-1 text-[var(--primaryText)] opacity-90">
                          Input:
                        </div>
                        <div className="space-y-2 pl-2">
                          {Object.entries(functionData.parameters.input).map(([modelName, fields]) => {
                            const fieldArray = fields as ParameterField[];
                            return (
                              <div key={modelName} className="text-[var(--primaryText)] opacity-80">
                                <span className="font-medium">{modelName}:</span>{" "}
                                <span className="flex flex-wrap gap-1 mt-1">
                                  {fieldArray.map((field: ParameterField, idx: number) => {
                                    const isClickable = field.modelId !== "query" && field.modelId !== "";
                                    return (
                                      <button
                                        key={idx}
                                        onClick={() => isClickable && handleParameterClick(field.modelId)}
                                        disabled={!isClickable}
                                        className={`px-1.5 py-0.5 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded transition-colors flex items-center gap-1 group ${isClickable
                                          ? "hover:bg-[var(--hoverBackground)] hover:border-[var(--accentColor)] cursor-pointer"
                                          : "cursor-default opacity-75"
                                          }`}
                                        title={isClickable ? `Navigate to ${field.modelName} model` : `${field.modelName} parameter`}
                                      >
                                        <span className="text-[var(--primaryText)]">
                                          {`{{${field.name}}}`}
                                        </span>
                                        {isClickable && (
                                          <ExternalLink
                                            size={10}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--accentColor)]"
                                          />
                                        )}
                                      </button>
                                    );
                                  })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Output Parameters */}
                    {Object.keys(functionData.parameters.output || {}).length > 0 && (
                      <div>
                        <div className="font-medium mb-1 text-[var(--primaryText)] opacity-90">
                          Output:
                        </div>
                        <div className="space-y-2 pl-2">
                          {Object.entries(functionData.parameters.output).map(([modelName, fields]) => {
                            const fieldArray = fields as ParameterField[];
                            return (
                              <div key={modelName} className="text-[var(--primaryText)] opacity-80">
                                <span className="font-medium">{modelName}:</span>{" "}
                                <span className="flex flex-wrap gap-1 mt-1">
                                  {fieldArray.map((field: ParameterField, idx: number) => {
                                    const isClickable = field.modelId !== "query" && field.modelId !== "";
                                    return (
                                      <button
                                        key={idx}
                                        onClick={() => isClickable && handleParameterClick(field.modelId)}
                                        disabled={!isClickable}
                                        className={`px-1.5 py-0.5 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded transition-colors flex items-center gap-1 group ${isClickable
                                          ? "hover:bg-[var(--hoverBackground)] hover:border-[var(--accentColor)] cursor-pointer"
                                          : "cursor-default opacity-75"
                                          }`}
                                        title={isClickable ? `Navigate to ${field.modelName} model` : `${field.modelName} parameter`}
                                      >
                                        <span className="text-[var(--primaryText)]">
                                          {`{{${field.name}}}`}
                                        </span>
                                        {isClickable && (
                                          <ExternalLink
                                            size={10}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--accentColor)]"
                                          />
                                        )}
                                      </button>
                                    );
                                  })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {showChat && (
          <div className="mt-3 p-2 bg-[var(--hoverBackground)] rounded border border-[var(--primaryBorder)]">
            <div className="text-xs font-semibold mb-2 text-[var(--primaryText)]">AI Chat</div>
            <div className="text-xs text-[var(--primaryText)] opacity-70 mb-2">
              Chat functionality coming soon...
            </div>
            <input
              type="text"
              placeholder="Ask about this function..."
              className="w-full px-2 py-1 text-xs bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]"
              disabled
            />
          </div>
        )}
      </div>
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export default React.memo(BackendFunctionNode, (prevProps, nextProps) => {
  const prevData = prevProps.data as unknown as BackendFunctionNodeData;
  const nextData = nextProps.data as unknown as BackendFunctionNodeData;

  // Check if expanded state changed
  if (prevData.expanded !== nextData.expanded) return false;

  // Check if function properties changed
  if (
    prevData.name !== nextData.name ||
    prevData.description !== nextData.description ||
    prevData.label !== nextData.label ||
    prevData.method !== nextData.method
  ) {
    return false;
  }

  // Check arrays
  const prevSteps = prevData.steps || [];
  const nextSteps = nextData.steps || [];
  if (prevSteps.length !== nextSteps.length ||
    prevSteps.some((step, i) => step !== nextSteps[i])) {
    return false;
  }

  const prevServices = prevData.services || [];
  const nextServices = nextData.services || [];
  if (prevServices.length !== nextServices.length ||
    prevServices.some((id, i) => id !== nextServices[i])) {
    return false;
  }

  // Check callbacks
  if (prevData.onToggleExpand !== nextData.onToggleExpand ||
    prevData.onStepsChange !== nextData.onStepsChange ||
    prevData.onServicesChange !== nextData.onServicesChange) {
    return false;
  }

  return true;
});
