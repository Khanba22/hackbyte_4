"use client";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Handle, Position } from "@xyflow/react";
import { Expand, Shrink, ChevronDown, ChevronRight, Lock, Unlock, Edit, Settings, Merge, Trash2, Shield } from "lucide-react";
import { EndPointNodeDataInterface } from "@/interfaces/uiNodeInterfaces/EndPointNodeInterface";
import { HttpMethod, EndpointAccessLevel } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { getEntityColors, getEntityColor, getEndpointVisualConfig } from "@/constants/backend/backendEntityColors";
import { EntityColors } from "@/constants/backend/entityColors";
import { EntitySelector, StepEditor, useBackendEntityOptions } from "../SharedComponents";
import { useEndpointOperations } from "@/hooks/useStateManagement";
import { useFlow } from "@/context/FlowContext";

/**
 * Response Outcome Card Component
 * Displays a single response outcome with status code, description, source badge, and expandable schema
 */
const ResponseOutcomeCard: React.FC<{
  response: {
    statusCode: number;
    description?: string;
    schema?: Record<string, unknown> | string;
    contentType?: string;
    source?: 'endpoint' | 'middleware';
    sourceName?: string;
  };
}> = ({ response }) => {
  const [showSchema, setShowSchema] = useState(false);
  const isSuccess = response.statusCode >= 200 && response.statusCode < 300;
  const isError = response.statusCode >= 400;
  const isMiddleware = response.source === 'middleware';

  return (
    <div
      className={`p-2.5 rounded-lg border ${isMiddleware
        ? "bg-orange-500/5 border-orange-500/20"
        : isSuccess
          ? "bg-green-500/5 border-green-500/20"
          : isError
            ? "bg-red-500/5 border-red-500/20"
            : "bg-[var(--hoverBackground)] border-[var(--primaryBorder)]"
        }`}
    >
      {/* Status Code, Description, Source Badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className={`text-xs font-bold px-2 py-0.5 rounded flex-shrink-0 ${isMiddleware
            ? "bg-orange-500/20 text-orange-700"
            : isSuccess
              ? "bg-green-500/20 text-green-700"
              : isError
                ? "bg-red-500/20 text-red-700"
                : "bg-gray-500/20 text-gray-700"
            }`}>
            {response.statusCode}
          </span>
          {response.description && (
            <span className="text-xs text-[var(--primaryText)] truncate">
              {response.description}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Source Badge */}
          {isMiddleware && response.sourceName && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-700 border border-orange-500/30 flex items-center gap-1 whitespace-nowrap">
              <Shield size={8} />
              {response.sourceName}
            </span>
          )}
          {response.contentType && (
            <span className="text-[10px] text-[var(--primaryText)] opacity-50 font-mono whitespace-nowrap">
              {response.contentType}
            </span>
          )}
          {/* Expand schema button */}
          {response.schema && (
            <button
              onClick={() => setShowSchema(!showSchema)}
              className="p-0.5 rounded hover:bg-[var(--hoverBackground)] transition-colors"
              title={showSchema ? "Hide schema" : "Show schema"}
            >
              {showSchema ? <ChevronDown size={12} className="text-[var(--primaryText)] opacity-60" /> : <ChevronRight size={12} className="text-[var(--primaryText)] opacity-60" />}
            </button>
          )}
        </div>
      </div>

      {/* Expandable Schema */}
      {showSchema && response.schema && (
        <div className="mt-2 pt-2 border-t border-[var(--primaryBorder)]">
          <div className="bg-[var(--primaryBackground)] rounded p-2 overflow-x-auto">
            <pre className="text-[10px] font-mono text-[var(--primaryText)] whitespace-pre-wrap break-words leading-relaxed">
              {typeof response.schema === 'string'
                ? response.schema
                : JSON.stringify(response.schema, null, 2)
              }
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

interface CustomNodeProps {
  id: string;
  data: EndPointNodeDataInterface & {
    onEdit?: (endpointId: string) => void;
    onDelete?: (endpointId: string) => void;
    // New callbacks for state management
    onMiddlewaresChange?: (middlewareIds: string[]) => void;
    onServicesChange?: (serviceIds: string[]) => void;
    onModelsChange?: (modelIds: string[]) => void;
    // Route group merge callback
    onMergeRoute?: (endpointId: string) => void;
  };
}

const BackendEndpointNodeComponent: React.FC<CustomNodeProps> = ({ id, data }) => {
  const { metaData } = useFlow();
  const endpoint = data.endpoint;
  const isExpanded = (data.isExpanded ?? endpoint.ui?.isExpanded) ?? true;
  const [isEditMode, setIsEditMode] = useState(false);

  // Memoize expensive calculations
  const methodColorKey = useMemo(() => {
    switch (endpoint.method) {
      case HttpMethod.GET: return "GET";
      case HttpMethod.POST: return "POST";
      case HttpMethod.PUT: return "PUT";
      case HttpMethod.PATCH: return "PATCH";
      case HttpMethod.DELETE: return "DELETE";
      default: return undefined;
    }
  }, [endpoint.method]);

  const themeColor = useMemo(() => getEntityColor("endpoint", methodColorKey), [methodColorKey]);
  const colors = useMemo(() => getEntityColors("endpoint", methodColorKey), [methodColorKey]);
  const endpointVisualConfig = useMemo(() => getEndpointVisualConfig(endpoint.method), [endpoint.method]);

  // Initialize expanded state from endpoint.ui?.isExpanded on mount
  const hasInitialized = useRef(false);
  useEffect(() => {
    if (!hasInitialized.current) {
      const setExpanded = data['setModelNodeExpanded'] as ((nodeId: string, expanded: boolean) => void) | undefined;
      if (typeof setExpanded === 'function' && endpoint.ui?.isExpanded !== undefined) {
        // Initialize from endpoint.ui?.isExpanded if it exists
        setExpanded(id, endpoint.ui.isExpanded);
      }
      hasInitialized.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  // Handler to toggle expansion state
  // NOTE: UI state changes (like isExpanded) do NOT set updated: true
  // Only business logic changes (implementation steps, function attachments, etc.) set updated: true
  const handleToggleExpand = useCallback(() => {
    const setExpanded = data['setModelNodeExpanded'] as ((nodeId: string, expanded: boolean) => void) | undefined;
    if (typeof setExpanded === 'function') {
      setExpanded(id, !isExpanded);
    }
  }, [id, isExpanded, data]);

  // Use shared hooks
  const {
    middlewares: availableMiddlewares,
    services: availableServices,
    models: availableModels,
    getMiddlewareById,
    getServiceById,
    getModelById,
  } = useBackendEntityOptions();
  const { updateEndpoint } = useEndpointOperations();


  const [localDescription, setLocalDescription] = useState(endpoint.description || "");
  const [localPath, setLocalPath] = useState(endpoint.path);
  const [localMethod, setLocalMethod] = useState(endpoint.method);
  const [localAccessLevel, setLocalAccessLevel] = useState(endpoint.accessLevel);
  const [localAccess, setLocalAccess] = useState<string[]>(endpoint.access || []);
  const [localMiddlewares, setLocalMiddlewares] = useState<string[]>(endpoint.middlewareIds || []);
  const [localServices, setLocalServices] = useState<string[]>(endpoint.servicesRequired || []);
  const [localModels, setLocalModels] = useState<string[]>(endpoint.modelsRequired || []);
  const [localSteps, setLocalSteps] = useState<string[]>(endpoint.implementationSteps || []);
  const [showParameters, setShowParameters] = useState(false);
  const [showRequestBody, setShowRequestBody] = useState(false);
  const [showResponses, setShowResponses] = useState(false);
  const [showMiddlewares, setShowMiddlewares] = useState(false);
  const [showServices, setShowServices] = useState(false);
  const [showModels, setShowModels] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [showCors, setShowCors] = useState(false);



  // Sync local state when not in edit mode - optimized to prevent unnecessary updates
  useEffect(() => {
    if (!isEditMode) {
      const newMiddlewares = endpoint.middlewareIds || [];
      const newServices = endpoint.servicesRequired || [];
      const newModels = endpoint.modelsRequired || [];
      const newSteps = endpoint.implementationSteps || [];
      const newAccess = endpoint.access || [];

      // Only update if arrays are different (shallow comparison for performance)
      if (localMiddlewares.length !== newMiddlewares.length ||
        localMiddlewares.some((id, i) => id !== newMiddlewares[i])) {
        setLocalMiddlewares(newMiddlewares);
      }
      if (localServices.length !== newServices.length ||
        localServices.some((id, i) => id !== newServices[i])) {
        setLocalServices(newServices);
      }
      if (localModels.length !== newModels.length ||
        localModels.some((id, i) => id !== newModels[i])) {
        setLocalModels(newModels);
      }
      if (localSteps.length !== newSteps.length ||
        localSteps.some((step, i) => step !== newSteps[i])) {
        setLocalSteps(newSteps);
      }
      if (localAccess.length !== newAccess.length ||
        localAccess.some((role, i) => role !== newAccess[i])) {
        setLocalAccess(newAccess);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint.middlewareIds, endpoint.servicesRequired, endpoint.modelsRequired, endpoint.implementationSteps, endpoint.access, isEditMode]);

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newDesc = e.target.value;
    setLocalDescription(newDesc);
    if (data.updateDescription) {
      data.updateDescription(id, newDesc);
    }
  };

  const handlePathChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPath = e.target.value;
    setLocalPath(newPath);
    if (data.updatePath) {
      data.updatePath(id, newPath);
    }
  };

  const handleMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMethod = e.target.value as HttpMethod;
    setLocalMethod(newMethod);
    if (data.updateMethod) {
      data.updateMethod(id, newMethod);
    }
  };

  const handleAccessLevelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLevel = e.target.value as EndpointAccessLevel;
    setLocalAccessLevel(newLevel);
    if (data.updateAccessLevel) {
      data.updateAccessLevel(id, newLevel);
    }
  };

  const handleAuthToggle = () => {
    if (data.toggleAuth) {
      data.toggleAuth(id, !endpoint.requiresAuth);
    }
  };

  // Handle middleware selection change
  const handleMiddlewaresChange = useCallback((newMiddlewares: string | string[]) => {
    const middlewareArray = Array.isArray(newMiddlewares) ? newMiddlewares : [newMiddlewares];
    setLocalMiddlewares(middlewareArray);
    if (data.onMiddlewaresChange) {
      data.onMiddlewaresChange(middlewareArray);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.onMiddlewaresChange]);

  // Handle services selection change
  const handleServicesChange = useCallback((newServices: string | string[]) => {
    const servicesArray = Array.isArray(newServices) ? newServices : [newServices];
    setLocalServices(servicesArray);
    if (data.onServicesChange) {
      data.onServicesChange(servicesArray);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.onServicesChange]);

  // Handle models selection change
  const handleModelsChange = useCallback((newModels: string | string[]) => {
    const modelsArray = Array.isArray(newModels) ? newModels : [newModels];
    setLocalModels(modelsArray);
    if (data.onModelsChange) {
      data.onModelsChange(modelsArray);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.onModelsChange]);

  // Toggle edit mode
  const toggleEditMode = useCallback(() => {
    setIsEditMode(!isEditMode);
  }, [isEditMode]);

  // Get selected entity names for display - memoized to prevent recalculation
  const selectedMiddlewareNames = useMemo(() => {
    return localMiddlewares.map(id => getMiddlewareById(id)?.name || id);
  }, [localMiddlewares, getMiddlewareById]);

  const selectedServiceNames = useMemo(() => {
    return localServices.map(id => getServiceById(id)?.name || id);
  }, [localServices, getServiceById]);

  const selectedModelNames = useMemo(() => {
    return localModels.map(id => getModelById(id)?.name || id);
  }, [localModels, getModelById]);

  // Memoize method color and icon functions
  const getMethodColor = useCallback((method: HttpMethod) => {
    console.log('methodColorKey', method);
    return getEntityColor("endpoint", methodColorKey);
  }, [methodColorKey]);

  const getMethodIcon = useCallback((method: HttpMethod) => {
    console.log('endpointVisualConfig', method);
    return endpointVisualConfig.icon;
  }, [endpointVisualConfig]);

  return (
    <div
      className={`bg-[var(--primaryBackground)] border-2 rounded-2xl shadow-lg relative transition-all duration-300 ease-out ${isExpanded ? 'w-84 scale-100' : 'w-auto inline-block scale-95'} hover:shadow-xl`}
      style={{
        borderColor: colors.primary,
        borderStyle: "solid",
        boxShadow: `0 4px 8px -2px ${colors.primary}30, 0 2px 4px -1px ${colors.primary}20`,
      }}
    >
      {/* Three target handles at top for different connection types - Enhanced visibility */}
      {/* Top center: for database/model connections */}
      <Handle
        type="target"
        position={Position.Top}
        id={`${id}-model-target`}
        title="Connect Models (Database)"
        style={{
          background: EntityColors.databaseModel,
          width: "14px",
          height: "14px",
          borderRadius: "50%",
          border: "3px solid white",
          top: "-7px",
          left: "50%",
          marginLeft: "-7px",
          zIndex: 10,
          boxShadow: `0 2px 4px ${EntityColors.databaseModel}60, 0 0 0 2px ${EntityColors.databaseModel}20`
        }}
      />

      {/* Top right: for middleware connections */}
      <Handle
        type="target"
        position={Position.Top}
        id={`${id}-middleware-target`}
        title="Connect Middleware"
        style={{
          background: EntityColors.middleware,
          width: "14px",
          height: "14px",
          borderRadius: "50%",
          border: "3px solid white",
          top: "-7px",
          left: "75%",
          marginLeft: "-7px",
          zIndex: 10,
          boxShadow: `0 2px 4px ${EntityColors.middleware}60, 0 0 0 2px ${EntityColors.middleware}20`
        }}
      />

      {/* Top left: for service function connections */}
      <Handle
        type="target"
        position={Position.Top}
        id={`${id}-service-target`}
        title="Connect Services/Functions"
        style={{
          background: EntityColors.service,
          width: "14px",
          height: "14px",
          borderRadius: "50%",
          border: "3px solid white",
          top: "-7px",
          left: "25%",
          marginLeft: "-7px",
          zIndex: 10,
          boxShadow: `0 2px 4px ${EntityColors.service}60, 0 0 0 2px ${EntityColors.service}20`
        }}
      />

      {isExpanded ? (
        <>
          {/* Header */}
          <div
            className="p-3 text-white rounded-t-2xl w-full relative overflow-hidden"
            style={{ backgroundColor: getMethodColor(endpoint.method) }}
          >
            {/* Radial gradient overlay */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                background: `radial-gradient(circle at top right, ${colors.secondary}, transparent 70%)`,
              }}
            />

            {/* Top Row: Endpoint name and action buttons */}
            <div className="flex items-center justify-between mb-2 relative z-10">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {React.createElement(getMethodIcon(endpoint.method), {
                  size: 18,
                  className: "drop-shadow-sm flex-shrink-0"
                })}
                <div className="text-white text-sm font-semibold truncate flex-1">
                  {endpoint.name || "Endpoint Name"}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={toggleEditMode}
                  className={`p-1 rounded-full transition-colors duration-200 w-fit ${isEditMode ? 'bg-white/40' : 'hover:bg-white/20'}`}
                  style={{ backgroundColor: isEditMode ? undefined : `${getMethodColor(endpoint.method)}90` }}
                  aria-label="Toggle Edit Mode"
                  title={isEditMode ? "Exit edit mode" : "Edit endpoint"}
                >
                  <Settings size={14} />
                </button>
                {data.onEdit && (
                  <button
                    onClick={() => data.onEdit?.(endpoint.id)}
                    className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/20"
                    style={{ backgroundColor: `${getMethodColor(endpoint.method)}90` }}
                    aria-label="Edit Endpoint"
                    title="Edit Endpoint"
                  >
                    <Edit size={14} />
                  </button>
                )}
                {data.onDelete && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Are you sure you want to delete the endpoint "${endpoint.name}" (${endpoint.method} ${endpoint.path})?`)) {
                        data.onDelete?.(endpoint.id);
                      }
                    }}
                    className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-red-500/30"
                    style={{ backgroundColor: `${getMethodColor(endpoint.method)}90` }}
                    aria-label="Delete Endpoint"
                    title="Delete Endpoint"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
                {data.onMergeRoute && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      data.onMergeRoute?.(endpoint.id);
                    }}
                    className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/20"
                    style={{ backgroundColor: `${getMethodColor(endpoint.method)}90` }}
                    aria-label="Merge Route"
                    title="Merge all endpoints with same path into route group"
                  >
                    <Merge size={14} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleExpand();
                  }}
                  className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/30"
                  style={{ backgroundColor: `${getMethodColor(endpoint.method)}90` }}
                  aria-label={isExpanded ? "Collapse" : "Expand"}
                  title={isExpanded ? "Collapse" : "Expand"}
                >
                  {isExpanded ? <Shrink size={14} /> : <Expand size={14} />}
                </button>
              </div>
            </div>

            {/* Tag Drawer: Only show when NOT in edit mode */}
            {!isEditMode && (
              <div className="flex flex-wrap items-center gap-2 relative z-10 mb-2">
                {/* Method Type Tag */}
                <span className="text-xs bg-white/25 px-2 py-1 rounded-md font-bold text-white border border-white/30">
                  {endpoint.method}
                </span>

                {/* Access Level Tag */}
                <span className={`text-xs px-2 py-1 rounded-md font-medium text-white border ${endpoint.accessLevel === EndpointAccessLevel.PUBLIC
                  ? 'bg-green-500/40 border-green-400/50'
                  : endpoint.accessLevel === EndpointAccessLevel.PRIVATE
                    ? 'bg-red-500/40 border-red-400/50'
                    : 'bg-yellow-500/40 border-yellow-400/50'
                  }`}>
                  {endpoint.accessLevel.charAt(0).toUpperCase() + endpoint.accessLevel.slice(1)}
                </span>

                {/* Auth Enabled Tag */}
                <span className={`text-xs px-2 py-1 rounded-md font-medium text-white border flex items-center gap-1 ${endpoint.requiresAuth
                  ? 'bg-blue-500/40 border-blue-400/50'
                  : 'bg-gray-500/40 border-gray-400/50'
                  }`}>
                  {endpoint.requiresAuth ? <Lock size={10} /> : <Unlock size={10} />}
                  {endpoint.requiresAuth ? 'Auth' : 'No Auth'}
                </span>

                {/* RBAC Roles Tags */}
                {metaData.rbac?.enabled && endpoint.access && endpoint.access.length > 0 && (
                  endpoint.access.map(role => (
                    <span key={role} className="text-xs bg-purple-500/40 border border-purple-400/50 px-2 py-1 rounded-md font-medium text-white flex items-center gap-1">
                      <Shield size={10} />
                      {role}
                    </span>
                  ))
                )}

                {/* Updated Status Tag */}
                {endpoint.updated && (
                  <span className="text-xs bg-yellow-500/40 border border-yellow-400/50 px-2 py-1 rounded-md font-medium text-white">
                    Updated
                  </span>
                )}

                {/* Static Generated Tag */}
                {endpoint.isStaticGenerated && !endpoint.updated && (
                  <span className="text-xs bg-blue-500/40 border border-blue-400/50 px-2 py-1 rounded-md font-medium text-white">
                    Static
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Body */}
          <div className="p-3" style={{ backgroundColor: colors.background }}>
            {/* Path and Description Section - First */}
            <div className="mb-3 space-y-2">
              {/* Path */}
              <div>
                <label className="text-xs font-medium text-[var(--primaryText)] mb-1 block">
                  Path
                </label>
                {isEditMode ? (
                  <input
                    type="text"
                    value={localPath}
                    onChange={handlePathChange}
                    placeholder="/api/endpoint"
                    className="text-xs p-2 border border-gray-200 rounded-md w-full focus:ring-2 outline-none text-[var(--primaryText)] bg-[var(--primaryBackground)]"
                    style={{ borderColor: getMethodColor(endpoint.method) }}
                  />
                ) : (
                  <div className="text-xs p-2 border border-gray-200 rounded-md w-full text-[var(--primaryText)] bg-[var(--hoverBackground)] font-mono">
                    {endpoint.path || "/api/endpoint"}
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-medium text-[var(--primaryText)] mb-1 block">
                  Description
                </label>
                {isEditMode ? (
                  <textarea
                    value={localDescription}
                    onChange={handleDescriptionChange}
                    placeholder="Enter endpoint description..."
                    className="text-xs p-2 border border-gray-200 rounded-md w-full text-[var(--primaryText)] bg-[var(--primaryBackground)] resize-none focus:outline-none focus:ring-1"
                    rows={2}
                  />
                ) : (
                  <div className="text-xs p-2 border border-gray-200 rounded-md w-full text-[var(--primaryText)] bg-[var(--hoverBackground)] min-h-[2.5rem]">
                    {endpoint.description || "No description"}
                  </div>
                )}
              </div>
            </div>

            {/* HTTP Method - Only show in edit mode */}
            {isEditMode && (
              <div className="mb-3">
                <label className="text-xs font-medium mb-1 block" style={{ color: colors.text }}>
                  HTTP Method
                </label>
                <select
                  value={localMethod}
                  onChange={handleMethodChange}
                  className="text-xs p-2 border border-gray-200 rounded-md w-full focus:ring-2 outline-none text-[var(--primaryText)] bg-[var(--primaryBackground)]"
                  style={{ borderColor: getMethodColor(endpoint.method) }}
                >
                  {Object.values(HttpMethod).map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Access Level and Auth - Only show in edit mode */}
            {isEditMode && (
              <div className="mb-3 space-y-2">
                <div>
                  <label className="text-xs font-medium text-[var(--primaryText)] mb-1 block">
                    Access Level
                  </label>
                  <select
                    value={localAccessLevel}
                    onChange={handleAccessLevelChange}
                    className="text-xs p-2 border border-gray-200 rounded-md w-full focus:ring-2 outline-none text-[var(--primaryText)] bg-[var(--primaryBackground)]"
                    style={{ borderColor: getMethodColor(endpoint.method) }}
                  >
                    {Object.values(EndpointAccessLevel).map((level) => (
                      <option key={level} value={level}>
                        {level.charAt(0).toUpperCase() + level.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAuthToggle}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs transition-colors ${endpoint.requiresAuth
                      ? "bg-red-500/20 text-red-600 border border-red-500/50"
                      : "bg-gray-500/20 text-gray-600 border border-gray-500/50"
                      }`}
                  >
                    {endpoint.requiresAuth ? <Lock size={14} /> : <Unlock size={14} />}
                    <span>{endpoint.requiresAuth ? "Auth Required" : "No Auth"}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={endpoint.enabled}
                      onChange={(e) => {
                        if (data.toggleEnabled) {
                          data.toggleEnabled(id, e.target.checked);
                        }
                      }}
                      className="w-4 h-4"
                      style={{ accentColor: getMethodColor(endpoint.method) }}
                    />
                    <label className="text-xs font-medium text-[var(--primaryText)]">
                      Enabled
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Roles Restricted To - Show when not in edit mode and roles are set */}
            {!isEditMode && metaData.rbac?.enabled && endpoint.access && endpoint.access.length > 0 && (
              <div className="mb-3">
                <label className="text-xs font-medium text-[var(--primaryText)] mb-1 block">
                  Restricted to:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {endpoint.access.map(role => (
                    <span key={role} className="text-xs bg-purple-500/20 border border-purple-500/50 px-2 py-1 rounded-md text-[var(--primaryText)] flex items-center gap-1">
                      <Shield size={10} />
                      {role}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* RBAC Access Control - Only show if RBAC is enabled */}
            {metaData.rbac?.enabled && isEditMode && (
              <div className="mb-3">
                <label className="text-xs font-medium text-[var(--primaryText)] mb-1 block">
                  Restrict Access To
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(metaData.rbac?.roles?.map((r) => r.type) || []).map((roleName) => {
                    const isSelected = localAccess.includes(roleName);
                    return (
                      <button
                        key={roleName}
                        onClick={async () => {
                          let newAccess;
                          if (isSelected) {
                            newAccess = localAccess.filter((r) => r !== roleName);
                          } else {
                            newAccess = [...localAccess, roleName];
                          }
                          setLocalAccess(newAccess);
                          await updateEndpoint(endpoint.id, { access: newAccess });
                        }}
                        className={`px-2 py-1 rounded text-xs border transition-colors ${isSelected
                          ? "bg-purple-500/20 text-purple-600 border-purple-500/50"
                          : "bg-[var(--hoverBackground)] text-[var(--primaryText)] border-transparent hover:border-[var(--primaryBorder)]"
                          }`}
                      >
                        {roleName}
                      </button>
                    );
                  })}
                </div>
                {localAccess.length === 0 && (
                  <div className="text-[10px] text-[var(--primaryText)] opacity-50 mt-1 italic">
                    No roles selected. Access is controlled by Access Level: {localAccessLevel}
                  </div>
                )}
              </div>
            )}

            {/* Models Selector - Dropdown */}
            <div className="mb-3">
              <button
                onClick={() => setShowModels(!showModels)}
                className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showModels ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Linked Models ({localModels.length})</span>
              </button>
              {showModels && (
                <div className="pl-4">
                  {isEditMode ? (
                    <EntitySelector
                      entityType="model"
                      options={availableModels}
                      value={localModels}
                      onChange={handleModelsChange}
                      multiple={true}
                      placeholder="Select models..."
                      searchable={true}
                      size="sm"
                      themeColor={EntityColors.databaseModel}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedModelNames.length > 0 ? selectedModelNames.map((name, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-[var(--hoverBackground)] rounded text-xs text-[var(--primaryText)]"
                        >
                          {name}
                        </span>
                      )) : (
                        <span className="text-xs text-[var(--primaryText)] opacity-50 italic">
                          No models linked
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Middlewares Selector - Dropdown */}
            <div className="mb-3">
              <button
                onClick={() => setShowMiddlewares(!showMiddlewares)}
                className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showMiddlewares ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Middlewares ({localMiddlewares.length})</span>
              </button>
              {showMiddlewares && (
                <div className="pl-4">
                  {isEditMode ? (
                    <EntitySelector
                      entityType="middleware"
                      options={availableMiddlewares}
                      value={localMiddlewares}
                      onChange={handleMiddlewaresChange}
                      multiple={true}
                      placeholder="Select middlewares..."
                      searchable={true}
                      size="sm"
                      themeColor={EntityColors.middleware}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedMiddlewareNames.length > 0 ? selectedMiddlewareNames.map((name, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-[var(--hoverBackground)] rounded text-xs text-[var(--primaryText)]"
                        >
                          {name}
                        </span>
                      )) : (
                        <span className="text-xs text-[var(--primaryText)] opacity-50 italic">
                          No middlewares attached
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Services Selector - Dropdown */}
            <div className="mb-3">
              <button
                onClick={() => setShowServices(!showServices)}
                className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showServices ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Services ({localServices.length})</span>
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
                      placeholder="Select services..."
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
                          No services attached
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Parameters - Using consolidated inputs structure */}
            {endpoint.inputs && ((endpoint.inputs.query && endpoint.inputs.query.length > 0) || (endpoint.inputs.path && endpoint.inputs.path.length > 0) || (endpoint.inputs.headers && endpoint.inputs.headers.length > 0)) && (
              <div className="mb-3">
                <button
                  onClick={() => setShowParameters(!showParameters)}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
                >
                  {showParameters ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Parameters</span>
                </button>
                {showParameters && (
                  <div className="pl-4 space-y-2">
                    {endpoint.inputs.query && endpoint.inputs.query.length > 0 && (
                      <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                        <div className="font-semibold mb-1 text-[var(--primaryText)]">Query Parameters:</div>
                        {endpoint.inputs.query.map((param, index) => (
                          <div key={index} className="text-[var(--primaryText)] opacity-80">
                            {param.name} ({param.type}) {param.required && <span className="text-red-500">*</span>}
                            {param.description && <span className="text-[var(--primaryText)] opacity-60 text-[10px] ml-2">- {param.description}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                    {endpoint.inputs.path && endpoint.inputs.path.length > 0 && (
                      <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                        <div className="font-semibold mb-1 text-[var(--primaryText)]">Path Parameters:</div>
                        {endpoint.inputs.path.map((param, index) => (
                          <div key={index} className="text-[var(--primaryText)] opacity-80">
                            {param.name} ({param.type}) {param.required && <span className="text-red-500">*</span>}
                            {param.description && <span className="text-[var(--primaryText)] opacity-60 text-[10px] ml-2">- {param.description}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                    {endpoint.inputs.headers && endpoint.inputs.headers.length > 0 && (
                      <div className="p-2 bg-[var(--hoverBackground)] rounded text-xs">
                        <div className="font-semibold mb-1 text-[var(--primaryText)]">Headers:</div>
                        {endpoint.inputs.headers.map((header, index) => (
                          <div key={index} className="text-[var(--primaryText)] opacity-80">
                            {header.name} ({header.type}) {header.required && <span className="text-red-500">*</span>}
                            {header.description && <span className="text-[var(--primaryText)] opacity-60 text-[10px] ml-2">- {header.description}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Request Body - Using consolidated inputs.body */}
            {endpoint.inputs?.body && (
              <div className="mb-3">
                <button
                  onClick={() => setShowRequestBody(!showRequestBody)}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
                >
                  {showRequestBody ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>Request Body</span>
                </button>
                {showRequestBody && (
                  <div className="pl-4 p-2 bg-[var(--hoverBackground)] rounded text-xs">
                    <div className="text-[var(--primaryText)] opacity-80 mb-1">
                      Content-Type: {endpoint.inputs.body.contentType}
                    </div>
                    <div className="text-[var(--primaryText)] opacity-80 mb-1">
                      Required: {endpoint.inputs.body.required ? "Yes" : "No"}
                    </div>
                    {endpoint.inputs.body.description && (
                      <div className="text-[var(--primaryText)] opacity-70 text-xs">
                        {endpoint.inputs.body.description}
                      </div>
                    )}
                    {typeof endpoint.inputs.body.schema === "object" && (
                      <div className="mt-2 font-mono text-xs text-[var(--primaryText)] opacity-60">
                        {JSON.stringify(endpoint.inputs.body.schema, null, 2)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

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
                      onChange={async (newSteps) => {
                        setLocalSteps(newSteps);
                        // Update endpoint with new steps
                        await updateEndpoint(endpoint.id, {
                          implementationSteps: newSteps,
                        });
                      }}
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

            {/* Full Path */}
            {endpoint.fullPath && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  Full Path:
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-70 font-mono p-2 bg-[var(--hoverBackground)] rounded">
                  {endpoint.fullPath}
                </div>
              </div>
            )}

            {/* Rate Limiting */}
            {endpoint.rateLimit && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  Rate Limiting:
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-80 p-2 bg-[var(--hoverBackground)] rounded">
                  {endpoint.rateLimit.maxRequests} requests per {endpoint.rateLimit.windowMs}ms
                </div>
              </div>
            )}

            {/* CORS Configuration */}
            {endpoint.cors && (
              <div className="mb-3">
                <button
                  onClick={() => setShowCors(!showCors)}
                  className="flex items-center gap-1 text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
                >
                  {showCors ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>CORS Configuration</span>
                </button>
                {showCors && (
                  <div className="pl-4 p-2 bg-[var(--hoverBackground)] rounded text-xs space-y-1">
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Origins:</span> {endpoint.cors.allowedOrigins.join(', ') || 'None'}
                    </div>
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Methods:</span> {endpoint.cors.allowedMethods.join(', ') || 'None'}
                    </div>
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Headers:</span> {endpoint.cors.allowedHeaders.join(', ') || 'None'}
                    </div>
                    <div className="text-[var(--primaryText)] opacity-80">
                      <span className="font-medium">Credentials:</span> {endpoint.cors.allowCredentials ? 'Allowed' : 'Not Allowed'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tags */}
            {endpoint.tags && endpoint.tags.length > 0 && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  Tags:
                </div>
                <div className="flex flex-wrap gap-1">
                  {endpoint.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-[var(--hoverBackground)] border border-[var(--primaryBorder)] rounded text-xs text-[var(--primaryText)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* File Information */}
            {(endpoint.filePath || endpoint.fileName) && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  File Location
                </div>
                <div className="text-xs text-[var(--primaryText)] opacity-70">
                  {endpoint.filePath ? `${endpoint.filePath}/` : ''}{endpoint.fileName || 'N/A'}
                </div>
              </div>
            )}

            {/* Code Generation Status */}
            {(endpoint.codeGenerationStatus || endpoint.codeGenerationError) && (
              <div className="mb-3">
                <div className="text-xs font-medium text-[var(--primaryText)] mb-1">
                  Code Generation
                </div>
                <div className="flex items-center gap-2">
                  {endpoint.codeGenerationStatus && (
                    <span className={`text-xs px-2 py-1 rounded ${endpoint.codeGenerationStatus === 'completed' ? 'bg-green-500/20 text-green-600' :
                      endpoint.codeGenerationStatus === 'error' ? 'bg-red-500/20 text-red-600' :
                        endpoint.codeGenerationStatus === 'in_progress' ? 'bg-blue-500/20 text-blue-600' :
                          'bg-gray-500/20 text-gray-600'
                      }`}>
                      {endpoint.codeGenerationStatus}
                    </span>
                  )}
                  {endpoint.codeGenerationError && (
                    <span className="text-xs text-red-600 opacity-80">
                      {endpoint.codeGenerationError}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Response Outcomes - At the end, expandable with schema */}
            <div className="mb-3 border-t border-[var(--primaryBorder)] pt-3">
              <button
                onClick={() => setShowResponses(!showResponses)}
                className="flex items-center gap-2 text-xs font-semibold text-[var(--primaryText)] mb-2 hover:opacity-80 transition w-full"
              >
                {showResponses ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Response Outcomes</span>
                {endpoint.outputs?.responses && (
                  <span className="text-xs text-[var(--primaryText)] opacity-60">
                    ({endpoint.outputs.responses.length})
                  </span>
                )}
              </button>
              {showResponses && (
                <div className="space-y-2">
                  {endpoint.outputs?.responses && endpoint.outputs.responses.length > 0 ? (
                    <>
                      {/* Group: Endpoint responses */}
                      {endpoint.outputs.responses.filter(r => r.source !== 'middleware').length > 0 && (
                        <div className="space-y-2">
                          {endpoint.outputs.responses.filter(r => r.source !== 'middleware').map((response, index) => (
                            <ResponseOutcomeCard key={`ep-${index}`} response={response} />
                          ))}
                        </div>
                      )}

                      {/* Group: Middleware responses */}
                      {endpoint.outputs.responses.filter(r => r.source === 'middleware').length > 0 && (
                        <div className="space-y-2 mt-3">
                          <div className="text-xs font-medium text-[var(--primaryText)] opacity-60 flex items-center gap-2">
                            <div className="h-px flex-1 bg-[var(--primaryBorder)]" />
                            <span>Middleware Responses</span>
                            <div className="h-px flex-1 bg-[var(--primaryBorder)]" />
                          </div>
                          {endpoint.outputs.responses.filter(r => r.source === 'middleware').map((response, index) => (
                            <ResponseOutcomeCard key={`mw-${index}`} response={response} />
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-xs text-[var(--primaryText)] opacity-50 italic p-2">
                      No response schemas defined
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Entity Status */}
            {endpoint.updated && (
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
          className="relative inline-flex flex-col items-start px-3 py-2.5 rounded-xl overflow-visible cursor-pointer select-none min-w-[180px] transition-all duration-300 ease-out hover:scale-[1.02] border-2 shadow-md"
          onClick={handleToggleExpand}
          aria-label="Expand endpoint"
          style={{
            backgroundColor: getMethodColor(endpoint.method),
            borderColor: colors.dark,
            boxShadow: `0 4px 6px ${colors.primary}40, 0 2px 4px ${colors.primary}20`,
          }}
        >
          {/* Top row: Method and status */}
          <div className="flex items-center justify-between w-full mb-1.5">
            <div className="flex items-center gap-2">
              {React.createElement(getMethodIcon(endpoint.method), {
                size: 16,
                className: "text-white drop-shadow-sm"
              })}
              <span className="text-white text-xs font-bold px-2 py-0.5 bg-white/25 rounded-md">
                {endpoint.method}
              </span>
              {endpoint.requiresAuth && (
                <span title="Requires Authentication">
                  <Lock size={12} className="text-white/90" />
                </span>
              )}
              {metaData.rbac?.enabled && endpoint.access && endpoint.access.length > 0 && (
                <span title={`Restricted Access: ${endpoint.access.join(', ')}`}>
                  <Shield size={12} className="text-purple-300" />
                </span>
              )}
              {!endpoint.enabled && (
                <span className="text-white/70 text-[10px] px-1.5 py-0.5 bg-white/20 rounded">Disabled</span>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleExpand();
              }}
              aria-label="Expand"
              className="rounded-full p-1 transition-all duration-200 hover:bg-white/20 z-20"
            >
              <Expand size={14} className="text-white" />
            </button>
          </div>

          {/* Endpoint name */}
          <div className="text-white text-sm font-semibold mb-1.5 truncate w-full">
            {endpoint.name || "Unnamed Endpoint"}
          </div>

          {/* Path preview */}
          <div className="text-white/80 text-xs font-mono truncate w-full mb-1.5">
            {endpoint.path || "/"}
          </div>

          {/* Connection indicators */}
          <div className="flex items-center gap-2 text-white/70 text-[10px] mt-1">
            {localModels.length > 0 && (
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: EntityColors.databaseModel }} />
                {localModels.length} model{localModels.length !== 1 ? 's' : ''}
              </span>
            )}
            {localMiddlewares.length > 0 && (
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: EntityColors.middleware }} />
                {localMiddlewares.length} middleware{localMiddlewares.length !== 1 ? 's' : ''}
              </span>
            )}
            {localServices.length > 0 && (
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: EntityColors.service }} />
                {localServices.length} service{localServices.length !== 1 ? 's' : ''}
              </span>
            )}
            {localModels.length === 0 && localMiddlewares.length === 0 && localServices.length === 0 && (
              <span className="text-white/50 italic">No connections</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
// Optimized comparison function to reduce re-renders
export default React.memo(BackendEndpointNodeComponent, (prevProps, nextProps) => {
  // Only re-render if relevant data changes
  const prevEndpoint = prevProps.data.endpoint;
  const nextEndpoint = nextProps.data.endpoint;

  // Check if expanded state changed
  const prevExpanded = prevProps.data.isExpanded ?? prevEndpoint.ui?.isExpanded;
  const nextExpanded = nextProps.data.isExpanded ?? nextEndpoint.ui?.isExpanded;

  // Re-render if:
  // 1. ID changed
  if (prevProps.id !== nextProps.id) return false;

  // 2. Expanded state changed
  if (prevExpanded !== nextExpanded) return false;

  // 3. Endpoint reference changed (shallow check first for performance)
  if (prevEndpoint !== nextEndpoint) {
    // Deep check only if reference changed
    if (
      prevEndpoint.id !== nextEndpoint.id ||
      prevEndpoint.name !== nextEndpoint.name ||
      prevEndpoint.method !== nextEndpoint.method ||
      prevEndpoint.path !== nextEndpoint.path ||
      prevEndpoint.description !== nextEndpoint.description ||
      prevEndpoint.accessLevel !== nextEndpoint.accessLevel ||
      prevEndpoint.requiresAuth !== nextEndpoint.requiresAuth ||
      prevEndpoint.enabled !== nextEndpoint.enabled ||
      prevEndpoint.updated !== nextEndpoint.updated ||
      prevEndpoint.isStaticGenerated !== nextEndpoint.isStaticGenerated
    ) {
      return false; // Re-render
    }

    // Check arrays only if other properties changed (performance optimization)
    const prevMiddlewareIds = prevEndpoint.middlewareIds || [];
    const nextMiddlewareIds = nextEndpoint.middlewareIds || [];
    if (prevMiddlewareIds.length !== nextMiddlewareIds.length ||
      prevMiddlewareIds.some((id, i) => id !== nextMiddlewareIds[i])) {
      return false;
    }

    const prevServices = prevEndpoint.servicesRequired || [];
    const nextServices = nextEndpoint.servicesRequired || [];
    if (prevServices.length !== nextServices.length ||
      prevServices.some((id, i) => id !== nextServices[i])) {
      return false;
    }

    const prevModels = prevEndpoint.modelsRequired || [];
    const nextModels = nextEndpoint.modelsRequired || [];
    if (prevModels.length !== nextModels.length ||
      prevModels.some((id, i) => id !== nextModels[i])) {
      return false;
    }

    const prevSteps = prevEndpoint.implementationSteps || [];
    const nextSteps = nextEndpoint.implementationSteps || [];
    if (prevSteps.length !== nextSteps.length ||
      prevSteps.some((step, i) => step !== nextSteps[i])) {
      return false;
    }
  }

  // Check if callbacks changed
  if (prevProps.data.onEdit !== nextProps.data.onEdit) return false;

  // No significant changes, skip re-render
  return true;
});
