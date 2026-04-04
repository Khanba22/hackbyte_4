"use client";
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Handle, Position } from "@xyflow/react";
import { Expand, Shrink, Edit, ChevronDown, ChevronRight, CheckCircle2, XCircle, AlertCircle, Trash2 } from "lucide-react";
import { MiddlewareNodeDataInterface } from "@/interfaces/uiNodeInterfaces/MiddlewareNodeInterface";
import { MiddlewareType } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { getEntityColors, getEntityColor, VisualDesignSchema } from "@/constants/backend/backendEntityColors";
import { EntityColors } from "@/constants/backend/entityColors";
import { EntitySelector, StepEditor, useBackendEntityOptions } from "../SharedComponents";

interface CustomNodeProps {
  id: string;
  data: MiddlewareNodeDataInterface & {
    onEdit?: (middlewareId: string) => void;
    onDelete?: (middlewareId: string) => void;
    // New callbacks for state management
    onStepsChange?: (steps: string[]) => void;
    onServicesChange?: (serviceIds: string[]) => void;
    onConfigChange?: (config: Record<string, unknown>) => void;
  };
}

const BackendMiddlewareNodeComponent: React.FC<CustomNodeProps> = ({ id, data }) => {
  const middleware = data.middleware;
  const isExpanded = (data.isExpanded ?? middleware.ui?.isExpanded) ?? true;
  const [isEditMode] = useState(false);

  // Memoize expensive calculations
  const themeColor = useMemo(() => getEntityColor("middleware"), []);
  const colors = useMemo(() => getEntityColors("middleware"), []);

  // Use shared hooks
  const { services: availableServices, functions: availableFunctions, getServiceById } = useBackendEntityOptions();

  const [localDescription, setLocalDescription] = useState(middleware.description);
  const [localType, setLocalType] = useState(middleware.middlewareType);
  const [localSteps, setLocalSteps] = useState<string[]>(middleware.implementationSteps || []);
  const [localServices, setLocalServices] = useState<string[]>(middleware.servicesRequired || []);
  const [localFunctionIds, setLocalFunctionIds] = useState<string[]>(middleware.functionIds || (middleware.functionId ? [middleware.functionId] : []) || []);
  const [showSteps, setShowSteps] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showDependencies, setShowDependencies] = useState(false);
  const [showServices, setShowServices] = useState(false);
  const [showFunctions, setShowFunctions] = useState(false);
  const [showResponses, setShowResponses] = useState(false);
  const [expandedSchemas, setExpandedSchemas] = useState<Set<string>>(new Set());

  // Sync local state when not in edit mode - optimized to prevent unnecessary updates
  useEffect(() => {
    if (!isEditMode) {
      const newSteps = middleware.implementationSteps || [];
      const newServices = middleware.servicesRequired || [];
      const newFunctionIds = middleware.functionIds || (middleware.functionId ? [middleware.functionId] : []) || [];

      // Only update if arrays are different
      if (localSteps.length !== newSteps.length ||
        localSteps.some((step, i) => step !== newSteps[i])) {
        setLocalSteps(newSteps);
      }
      if (localServices.length !== newServices.length ||
        localServices.some((id, i) => id !== newServices[i])) {
        setLocalServices(newServices);
      }
      if (localFunctionIds.length !== newFunctionIds.length ||
        localFunctionIds.some((id, i) => id !== newFunctionIds[i])) {
        setLocalFunctionIds(newFunctionIds);
      }
    }
  }, [middleware.implementationSteps, middleware.servicesRequired, middleware.functionIds, middleware.functionId, isEditMode, localSteps, localServices, localFunctionIds]);

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newDesc = e.target.value;
    setLocalDescription(newDesc);
    if (data.updateDescription) {
      data.updateDescription(id, newDesc);
    }
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as MiddlewareType;
    setLocalType(newType);
    if (data.updateMiddlewareType) {
      data.updateMiddlewareType(id, newType);
    }
  };

  // Handle steps change
  const handleStepsChange = useCallback((newSteps: string[]) => {
    setLocalSteps(newSteps);
    if (data.onStepsChange) {
      data.onStepsChange(newSteps);
    }
  }, [data]);

  // Handle services change
  const handleServicesChange = useCallback((newServices: string | string[]) => {
    const servicesArray = Array.isArray(newServices) ? newServices : [newServices];
    setLocalServices(servicesArray);
    if (data.onServicesChange) {
      data.onServicesChange(servicesArray);
    }
  }, [data]);

  // Handle functions change
  const handleFunctionsChange = useCallback((newFunctionIds: string | string[]) => {
    const idsArray = Array.isArray(newFunctionIds) ? newFunctionIds : [newFunctionIds];
    setLocalFunctionIds(idsArray);
    if (data.updateFunctionIds) {
      data.updateFunctionIds(id, idsArray);
    }
  }, [data, id]);

  // Handler to toggle expansion state
  // NOTE: UI state changes (like isExpanded) do NOT set updated: true
  const handleToggleExpand = useCallback(() => {
    const setExpanded = (data as { setModelNodeExpanded?: (id: string, expanded: boolean) => void }).setModelNodeExpanded;
    if (typeof setExpanded === 'function') {
      setExpanded(id, !isExpanded);
    }
  }, [id, isExpanded, data]);

  // Get selected service names for display
  const selectedServiceNames = useMemo(() => {
    return localServices.map(id => getServiceById(id)?.name || id);
  }, [localServices, getServiceById]);

  // Get selected function names for display
  const selectedFunctionNames = useMemo(() => {
    return localFunctionIds.map(id => availableFunctions.find(f => f.id === id)?.name || id);
  }, [localFunctionIds, availableFunctions]);

  // Check if size is specified in data (for larger nodes)
  const nodeWidth = (isExpanded ? 360 : 'auto');
  const nodeMinHeight = (isExpanded ? 220 : 'auto');

  return (
    <div
      className={`bg-[var(--primaryBackground)] border-2 rounded-lg shadow-lg relative transition-all duration-300 ease-out ${isExpanded ? 'scale-100' : 'w-auto inline-block scale-95'} hover:shadow-xl`}
      style={{
        width: typeof nodeWidth === 'number' ? `${nodeWidth}px` : nodeWidth,
        minHeight: typeof nodeMinHeight === 'number' ? `${nodeMinHeight}px` : nodeMinHeight,
        borderColor: colors.primary,
        borderStyle: "double",
        borderWidth: "3px",
        boxShadow: `0 4px 6px -1px ${colors.primary}25, 0 2px 4px -1px ${colors.primary}15`,
      }}
    >
      {/* Target handle at top for service connections - Enhanced */}
      <Handle
        type="target"
        position={Position.Top}
        id={`${id}-service-target`}
        title="Connect Services"
        style={{
          background: EntityColors.service,
          width: "14px",
          height: "14px",
          border: "3px solid white",
          top: "-7px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${EntityColors.service}60, 0 0 0 2px ${EntityColors.service}20`
        }}
      />

      {/* Function handle on the right side for function connections - Enhanced */}
      {/* Function handle on the right side for function connections - Enhanced */}
      <Handle
        type="target"
        position={Position.Right}
        id={`${id}-function-target`}
        title="Connect Handler Function"
        style={{
          background: EntityColors.function,
          width: "12px",
          height: "12px",
          border: "3px solid white",
          right: "-6px",
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 10,
          boxShadow: `0 2px 4px ${themeColor}60, 0 0 0 2px ${themeColor}20`
        }}
      />

      {/* Single source handle at bottom center for middleware connections to endpoints - Enhanced */}
      <Handle
        type="source"
        position={Position.Bottom}
        id={`${id}-middleware-source`}
        title="Connect to Endpoints"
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

      {isExpanded ? (
        <>
          {/* Header */}
          <div
            className="p-3 text-white rounded-t-lg w-full relative overflow-hidden"
            style={{ backgroundColor: themeColor }}
          >
            {/* Top Row: Icon/Name + Actions */}
            <div className="flex items-center justify-between gap-3 relative z-10">
              <div className="flex items-center gap-2 min-w-0">
                {React.createElement(VisualDesignSchema.middleware.icon, {
                  size: 20,
                  className: "drop-shadow-sm",
                })}
                <div className="text-white text-sm font-semibold px-1 py-0.5 truncate">
                  {middleware.middlewareName || "Middleware Name"}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {data.onEdit && (
                  <button
                    onClick={() => data.onEdit?.(middleware.id)}
                    className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/20"
                    style={{ backgroundColor: `${themeColor}90` }}
                    aria-label="Edit Middleware"
                    title="Edit Middleware"
                  >
                    <Edit size={16} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (
                      data.onDelete &&
                      window.confirm(
                        `Are you sure you want to delete the middleware "${middleware.middlewareName}"? This will also remove all references to this middleware from endpoints.`
                      )
                    ) {
                      data.onDelete(middleware.id);
                    }
                  }}
                  className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-red-500/30"
                  style={{ backgroundColor: `${themeColor}90` }}
                  aria-label="Delete Middleware"
                  title="Delete Middleware"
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

            {/* Tag Drawer: Only show when NOT in edit mode */}
            {!isEditMode && (
              <div className="mt-2 flex flex-wrap items-center gap-2 relative z-10">
                {/* Middleware Type Tag */}
                <span className="text-xs bg-white/25 px-2 py-1 rounded-md font-bold text-white border border-white/30 capitalize">
                  {localType.replace("_", " ")}
                </span>

                {/* Enabled Status Tag */}
                <span
                  className={`text-xs px-2 py-1 rounded-md font-medium text-white border flex items-center gap-1 ${middleware.enabled
                    ? "bg-green-500/40 border-green-400/50"
                    : "bg-red-500/40 border-red-400/50"
                    }`}
                >
                  {middleware.enabled ? (
                    <CheckCircle2 size={10} />
                  ) : (
                    <XCircle size={10} />
                  )}
                  {middleware.enabled ? "Enabled" : "Disabled"}
                </span>

                {/* Updated Status Tag */}
                {middleware.updated && (
                  <span className="text-xs bg-yellow-500/40 border border-yellow-400/50 px-2 py-1 rounded-md font-medium text-white">
                    Updated
                  </span>
                )}

                {/* Static Generated Tag */}
                {middleware.isStaticGenerated && !middleware.updated && (
                  <span className="text-xs bg-blue-500/40 border border-blue-400/50 px-2 py-1 rounded-md font-medium text-white">
                    Static
                  </span>
                )}

                {/* Order Tag */}
                {middleware.order !== undefined && (
                  <span className="text-xs bg-purple-500/40 border border-purple-400/50 px-2 py-1 rounded-md font-medium text-white">
                    Order: {middleware.order}
                  </span>
                )}
              </div>
            )}
          </div>


          {/* Body */}
          <div className="p-3" style={{ backgroundColor: colors.background }}>
            {/* Description Section - First */}
            <div className="mb-3">
              <label className="text-xs font-medium text-[var(--primaryText)] mb-1 block">
                Description
              </label>
              {isEditMode ? (
                <textarea
                  value={localDescription}
                  onChange={handleDescriptionChange}
                  placeholder="Enter middleware description..."
                  className="text-xs p-2 border border-gray-200 rounded-md w-full text-[var(--primaryText)] bg-[var(--primaryBackground)] resize-none focus:outline-none focus:ring-1"
                  rows={2}
                />
              ) : (
                <div className="text-xs p-2 border border-gray-200 rounded-md w-full text-[var(--primaryText)] bg-[var(--hoverBackground)] min-h-[2.5rem]">
                  {middleware.description || "No description"}
                </div>
              )}
            </div>

            {/* Middleware Type - Only show in edit mode */}
            {isEditMode && (
              <div className="mb-3">
                <label className="text-xs font-medium mb-1 block" style={{ color: colors.text }}>
                  Middleware Type
                </label>
                <select
                  value={localType}
                  onChange={handleTypeChange}
                  className="text-xs p-2 border border-gray-200 rounded-md w-full focus:ring-2 outline-none text-[var(--primaryText)] bg-[var(--primaryBackground)]"
                  style={{ borderColor: themeColor }}
                >
                  {Object.values(MiddlewareType).map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Order - Always visible if present */}
            {middleware.order !== undefined && (
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <AlertCircle size={14} className="text-[var(--primaryText)] opacity-60" />
                  <span className="text-xs text-[var(--primaryText)] opacity-80">
                    Execution Order: <span className="font-semibold">{middleware.order}</span>
                  </span>
                </div>
              </div>
            )}

            {/* Services Selector */}
            <div className="mb-3">
              <button
                onClick={() => setShowServices(!showServices)}
                className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showServices ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Required Services ({localServices.length})</span>
              </button>
              {showServices && (
                <div className="pl-4">
                  {isEditMode ? (
                    <EntitySelector
                      entityType="service"
                      options={availableServices}
                      value={localServices}
                      onChange={handleServicesChange}
                      multiple={true}
                      placeholder="Select required services..."
                      searchable={true}
                      size="sm"
                      themeColor={EntityColors.service}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedServiceNames.length > 0 ? selectedServiceNames.map((name, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-[var(--hoverBackground)] rounded text-xs text-[var(--primaryText)]"
                        >
                          {name}
                        </span>
                      )) : (
                        <span className="text-xs text-[var(--primaryText)] opacity-50 italic">
                          No services required
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Implementation Steps */}
            <div className="mb-3">
              <button
                onClick={() => setShowSteps(!showSteps)}
                className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showSteps ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Implementation Steps ({localSteps.length})</span>
              </button>
              {showSteps && (
                <div className="pl-4">
                  {isEditMode ? (
                    <StepEditor
                      steps={localSteps}
                      onChange={handleStepsChange}
                      placeholder="Add implementation step..."
                      showNumbers={true}
                      size="sm"
                      themeColor={themeColor}
                    />
                  ) : (
                    localSteps.length > 0 ? (
                      <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                        <ol className="list-decimal list-inside space-y-1 text-[var(--primaryText)] opacity-80">
                          {localSteps.map((step, index) => (
                            <li key={index}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--primaryText)] opacity-50 italic">
                        No implementation steps defined
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Configuration */}
            {middleware.config && Object.keys(middleware.config).length > 0 && (
              <div className="mb-3">
                <button
                  onClick={() => setShowConfig(!showConfig)}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
                >
                  {showConfig ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Configuration ({Object.keys(middleware.config).length})</span>
                </button>
                {showConfig && (
                  <div className="pl-4 p-2 bg-[var(--hoverBackground)] rounded text-xs border border-[var(--primaryBorder)]">
                    <div className="space-y-1.5 text-[var(--primaryText)] opacity-80">
                      {Object.entries(middleware.config).map(([key, value]) => (
                        <div key={key} className="flex items-start gap-2">
                          <span className="font-medium min-w-[100px]">{key}:</span>
                          <span className="opacity-70 break-words flex-1">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dependencies */}
            {middleware.dependencies && (
              <div className="mb-3">
                <button
                  onClick={() => setShowDependencies(!showDependencies)}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
                >
                  {showDependencies ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Dependencies</span>
                </button>
                {showDependencies && (
                  <div className="pl-4 space-y-2">
                    {middleware.dependencies.packages && middleware.dependencies.packages.length > 0 && (
                      <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs border border-[var(--primaryBorder)]">
                        <div className="font-semibold mb-1 text-[var(--primaryText)]">Packages:</div>
                        <div className="flex flex-wrap gap-1">
                          {middleware.dependencies.packages.map((pkg, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)]"
                            >
                              {pkg.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Response Outcomes - At the end, with border-top separator */}
            {(middleware.successResponses || middleware.failedResponses) && (
              <div className="mb-3 border-t border-[var(--primaryBorder)] pt-3">
                <button
                  onClick={() => setShowResponses(!showResponses)}
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
                >
                  {showResponses ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Response Outcomes</span>
                  <span className="text-xs text-[var(--primaryText)] opacity-60">
                    ({(middleware.successResponses?.length || 0) + (middleware.failedResponses?.length || 0)})
                  </span>
                </button>
                {showResponses && (
                  <div className="pl-4 space-y-2">
                    {/* Success Responses */}
                    {middleware.successResponses && middleware.successResponses.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-green-600 mb-1.5">Success Responses</div>
                        <div className="space-y-2">
                          {middleware.successResponses.map((resp, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-lg border bg-green-500/5 border-green-500/20"
                            >
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-green-500/20 text-green-700 flex-shrink-0">
                                  {resp.statusCode}
                                </span>
                                {resp.message && (
                                  <span className="text-xs text-[var(--primaryText)] truncate">
                                    {resp.message}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Failed Responses */}
                    {middleware.failedResponses && middleware.failedResponses.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-red-600 mb-1.5">Failed Responses</div>
                        <div className="space-y-2">
                          {middleware.failedResponses.map((resp, idx) => {
                            const schemaKey = `failed-${idx}-${resp.statusCode}`;
                            const isExpanded = expandedSchemas.has(schemaKey);
                            return (
                              <div
                                key={idx}
                                className="p-2.5 rounded-lg border bg-red-500/5 border-red-500/20"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-700 flex-shrink-0">
                                      {resp.statusCode}
                                    </span>
                                    {resp.message && (
                                      <span className="text-xs text-[var(--primaryText)] truncate">
                                        {resp.message}
                                      </span>
                                    )}
                                  </div>
                                  {resp.schema && (
                                    <button
                                      onClick={() => {
                                        const newSet = new Set(expandedSchemas);
                                        if (isExpanded) {
                                          newSet.delete(schemaKey);
                                        } else {
                                          newSet.add(schemaKey);
                                        }
                                        setExpandedSchemas(newSet);
                                      }}
                                      className="p-0.5 rounded hover:bg-[var(--hoverBackground)] transition-colors"
                                      title={isExpanded ? "Hide schema" : "Show schema"}
                                    >
                                      {isExpanded ? <ChevronDown size={12} className="text-[var(--primaryText)] opacity-60" /> : <ChevronRight size={12} className="text-[var(--primaryText)] opacity-60" />}
                                    </button>
                                  )}
                                </div>
                                {isExpanded && resp.schema && (
                                  <div className="mt-2 pt-2 border-t border-red-500/20">
                                    <div className="bg-[var(--primaryBackground)] rounded p-2 overflow-x-auto">
                                      <pre className="text-[10px] font-mono text-[var(--primaryText)] whitespace-pre-wrap break-words leading-relaxed">
                                        {typeof resp.schema === 'string'
                                          ? resp.schema
                                          : JSON.stringify(resp.schema, null, 2)
                                        }
                                      </pre>
                                    </div>
                                  </div>
                                )}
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

            {/* Handler Functions Selector */}
            <div className="mb-3">
              <button
                onClick={() => setShowFunctions(!showFunctions)}
                className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showFunctions ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Handler Functions ({localFunctionIds.length})</span>
              </button>
              {showFunctions && (
                <div className="pl-4">
                  {isEditMode ? (
                    <EntitySelector
                      entityType="function"
                      options={availableFunctions}
                      value={localFunctionIds}
                      onChange={handleFunctionsChange}
                      multiple={true}
                      placeholder="Select handler functions..."
                      searchable={true}
                      size="sm"
                      themeColor={EntityColors.function}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedFunctionNames.length > 0 ? selectedFunctionNames.map((name, index) => (
                        <span key={index} className="px-2 py-1 bg-[var(--hoverBackground)] rounded text-xs text-[var(--primaryText)]">
                          {name}
                        </span>
                      )) : (
                        <span className="text-xs text-[var(--primaryText)] opacity-50 italic">
                          No handler functions attached
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* File Information */}
            {(middleware.filePath || middleware.fileName) && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  File Location
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-70">
                  {middleware.filePath ? `${middleware.filePath}/` : ''}{middleware.fileName || 'N/A'}
                </div>
              </div>
            )}

            {/* Code Generation Status */}
            {(middleware.codeGenerationStatus || middleware.codeGenerationError) && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  Code Generation
                </div>
                <div className="flex items-center gap-2">
                  {middleware.codeGenerationStatus && (
                    <span className={`text-xs px-2 py-1 rounded ${middleware.codeGenerationStatus === 'completed' ? 'bg-green-500/20 text-green-600' :
                      middleware.codeGenerationStatus === 'error' ? 'bg-red-500/20 text-red-600' :
                        middleware.codeGenerationStatus === 'in_progress' ? 'bg-blue-500/20 text-blue-600' :
                          'bg-gray-500/20 text-gray-600'
                      }`}>
                      {middleware.codeGenerationStatus}
                    </span>
                  )}
                  {middleware.codeGenerationError && (
                    <span className="text-xs text-red-600 opacity-80">
                      {middleware.codeGenerationError}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Entity Status - At the very end */}
            {middleware.updated && (
              <div className="mb-3 flex items-center gap-2">
                <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-600 rounded">
                  Updated
                </span>
              </div>
            )}
          </div>
        </>
      ) : (
        // Collapsed view - Enhanced with more information
        <div
          className="relative flex flex-col items-start px-3 py-2.5 rounded-xl overflow-visible cursor-pointer select-none min-w-[160px] transition-all duration-300 ease-out hover:scale-[1.02] border-2 shadow-md"
          aria-label="Expand middleware"
          onClick={handleToggleExpand}
          style={{
            backgroundColor: themeColor,
            borderColor: colors.dark,
            borderStyle: "double",
            borderWidth: "3px",
            boxShadow: `0 4px 6px ${colors.primary}40, 0 2px 4px ${colors.primary}20`,
          }}
        >
          {/* Top row: Icon, name, status */}
          <div className="flex items-center justify-between w-full mb-1.5">
            <div className="flex items-center gap-2">
              {React.createElement(VisualDesignSchema.middleware.icon, {
                size: 16,
                className: "text-white drop-shadow-sm"
              })}
              <span className="text-white text-sm font-semibold truncate flex-1">
                {middleware.middlewareName || "Middleware"}
              </span>
            </div>
            <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] ml-2 ${middleware.enabled
              ? 'bg-green-500/30 text-white'
              : 'bg-red-500/30 text-white'
              }`}>
              {middleware.enabled ? (
                <CheckCircle2 size={10} />
              ) : (
                <XCircle size={10} />
              )}
              <span>{middleware.enabled ? "On" : "Off"}</span>
            </div>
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

          {/* Middleware type and connections */}
          <div className="flex items-center gap-3 text-white/80 text-xs w-full">
            <span className="text-white/70 text-[10px] px-1.5 py-0.5 bg-white/20 rounded capitalize">
              {middleware.middlewareType || "Unknown"}
            </span>
            {localServices.length > 0 && (
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: EntityColors.service }} />
                {localServices.length} service{localServices.length !== 1 ? 's' : ''}
              </span>
            )}
            {localSteps.length > 0 && (
              <span className="flex items-center gap-1">
                <ChevronRight size={10} />
                {localSteps.length} step{localSteps.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export default React.memo(BackendMiddlewareNodeComponent, (prevProps, nextProps) => {
  const prevMiddleware = prevProps.data.middleware;
  const nextMiddleware = nextProps.data.middleware;

  // Check if expanded state changed
  const prevExpanded = prevProps.data.isExpanded ?? prevMiddleware.ui?.isExpanded;
  const nextExpanded = nextProps.data.isExpanded ?? nextMiddleware.ui?.isExpanded;

  if (prevProps.id !== nextProps.id) return false;
  if (prevExpanded !== nextExpanded) return false;

  // Check if middleware properties changed
  if (
    prevMiddleware.id !== nextMiddleware.id ||
    prevMiddleware.middlewareName !== nextMiddleware.middlewareName ||
    prevMiddleware.description !== nextMiddleware.description ||
    prevMiddleware.middlewareType !== nextMiddleware.middlewareType ||
    prevMiddleware.enabled !== nextMiddleware.enabled ||
    prevMiddleware.updated !== nextMiddleware.updated ||
    prevMiddleware.isStaticGenerated !== nextMiddleware.isStaticGenerated
  ) {
    return false;
  }

  // Check arrays
  const prevSteps = prevMiddleware.implementationSteps || [];
  const nextSteps = nextMiddleware.implementationSteps || [];
  if (prevSteps.length !== nextSteps.length ||
    prevSteps.some((step, i) => step !== nextSteps[i])) {
    return false;
  }

  const prevServices = prevMiddleware.servicesRequired || [];
  const nextServices = nextMiddleware.servicesRequired || [];
  if (prevServices.length !== nextServices.length ||
    prevServices.some((id, i) => id !== nextServices[i])) {
    return false;
  }

  if (prevProps.data.onEdit !== nextProps.data.onEdit) return false;

  return true;
});
