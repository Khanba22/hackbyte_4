"use client";
import React, { useState, useEffect } from "react";
import { X, Save, Trash2, Plus, Minus, ChevronDown, ChevronRight, Shield } from "lucide-react";
import { ServiceInterface } from "@/interfaces/entities/entity_blueprints/ServiceInterface";
import { MiddlewareInterface, MiddlewareType } from "@/interfaces/entities/entity_blueprints/MiddlewareInterface";
import { EndPointInterface, HttpMethod, EndpointAccessLevel } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { FunctionInterface, ParameterType, FunctionAttachmentType, ParametersInterface } from "@/interfaces/entities/entity_blueprints/FunctionInterface";
import { useSystemState, useServiceOperations, useMiddlewareOperations, useEndpointOperations, useFunctionOperations } from "@/hooks/useStateManagement";
import { getEntityColor } from "@/constants/backend/backendEntityColors";
import { sanitizeServiceName } from "@/utils/sanitizeServiceName";
import { EntitySelector } from "./SharedComponents/EntitySelector";
import { useBackendEntityOptions } from "./SharedComponents/useBackendEntityOptions";
import { useFlow } from "@/context/FlowContext";

type EntityType = "service" | "middleware" | "endpoint" | "function";

interface EntityEditDrawerProps {
  open: boolean;
  onClose: () => void;
  entityType: EntityType | null;
  entityId: string | null;
  onSave?: () => void;
  onDelete?: () => void;
}

export default function EntityEditDrawer({
  open,
  onClose,
  entityType,
  entityId,
  onSave,
  onDelete,
}: EntityEditDrawerProps) {
  const { systemState } = useSystemState();
  const { metaData } = useFlow();
  const { createService, updateService, deleteService } = useServiceOperations();
  const { createMiddleware, updateMiddleware, deleteMiddleware } = useMiddlewareOperations();
  const { createEndpoint, updateEndpoint, deleteEndpoint } = useEndpointOperations();
  const { createFunction, updateFunction, deleteFunction } = useFunctionOperations();
  const entityOptions = useBackendEntityOptions();
  const [formData, setFormData] = useState<any>({});
  const [dataMemberInputs, setDataMemberInputs] = useState<Record<string, string>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    serviceRequired: false,
    endpointModels: false,
    endpointMiddleware: false,
    endpointMiddlewareNames: false,
    endpointMiddlewareRequired: false,
    endpointServices: false,
    endpointQueryParams: false,
    endpointPathParams: false,
    endpointResponses: false,
    endpointTags: false,
    functionParams: false,
    functionSdk: false,
    functionServices: false,
    functionExternal: false,
    functionSteps: false,
    middlewareServices: false,
    middlewareSuccessResponses: false,
    middlewareFailedResponses: false,
    middlewareConfig: false,
    middlewareDependencies: false,
    middlewareUI: false,
  });

  const getEntityById = React.useCallback(() => {
    if (!entityType || !entityId) return null;
    switch (entityType) {
      case "service":
        return systemState.services.find((svc) => svc.id === entityId) ?? null;
      case "middleware":
        return systemState.middlewares.find((mw) => mw.id === entityId) ?? null;
      case "endpoint":
        return systemState.endpoints.find((ep) => ep.id === entityId) ?? null;
      case "function":
        return systemState.functions.find((fn) => fn.id === entityId) ?? null;
      default:
        return null;
    }
  }, [entityType, entityId, systemState]);

  // Load entity data when drawer opens
  useEffect(() => {
    if (open && entityType) {
      if (entityId) {
        // Editing existing entity
        const entity = getEntityById();
        if (entity) {
          setFormData({ ...entity });
          // Initialize input values for data members
          if (entityType === "service" && "dataMembers" in entity) {
            const serviceEntity = entity as ServiceInterface;
            if (serviceEntity.dataMembers) {
              const inputs: Record<string, string> = {};
              Object.keys(serviceEntity.dataMembers).forEach(key => {
                inputs[key] = key;
              });
              setDataMemberInputs(inputs);
            }
          }
        } else {
          // Entity not found, reset
          setFormData({});
          setDataMemberInputs({});
        }
      } else {
        // New entity - initialize with defaults
        initializeNewEntity(entityType);
        setDataMemberInputs({});
      }
    } else if (!open) {
      // Reset form data when drawer closes
      setFormData({});
      setDataMemberInputs({});
    }
  }, [open, entityType, entityId, getEntityById]);

  const initializeNewEntity = (type: EntityType) => {
    const newId = `${type}-${Date.now()}`;
    const themeColor = getEntityColor(type, type === "endpoint" ? HttpMethod.GET : undefined, newId);

    switch (type) {
      case "service":
        setFormData({
          id: newId,
          serviceName: "",
          description: "",
          dataMembers: {},
          serviceFunctions: [],
          functionIds: [],
          dependencies: { packages: [], services: [], externalApis: [] },
          isSingleton: false,
          servicesRequired: [],
          ui: {
            theme: themeColor,
            isExpanded: true,
          },
        });
        break;
      case "middleware":
        setFormData({
          id: newId,
          middlewareName: "",
          description: "",
          middlewareType: MiddlewareType.CUSTOM,
          successResponses: [],
          failedResponses: [],
          implementationSteps: [],
          enabled: true,
          servicesRequired: [],
          ui: {
            theme: themeColor,
            isExpanded: true,
          },
        });
        break;
      case "endpoint":
        setFormData({
          id: newId,
          name: "",
          method: HttpMethod.GET,
          path: "",
          description: "",
          accessLevel: EndpointAccessLevel.PUBLIC,
          requiresAuth: false,
          enabled: true,
          access: [],
          middlewareIds: [],
          middlewareNames: [],
          modelsRequired: [],
          servicesRequired: [],
          ui: {
            theme: themeColor,
            isExpanded: true,
          },
        });
        break;
      case "function":
        setFormData({
          id: newId,
          functionName: "",
          description: "",
          inputParameters: [],
          output: { parameterName: "", parameterType: ParameterType.ANY, required: false },
          implementationSteps: [],
          attachmentTypes: [FunctionAttachmentType.SERVICE],
          sdkUsed: [],
          servicesNeeded: [],
          externalFunctionsNeeded: [],
          isAsync: false,
          ui: {
            theme: themeColor,
            isExpanded: true,
          },
        });
        break;
    }
  };

  const handleSave = async () => {
    if (!entityType) return;

    // Prepare form data with sanitization
    let dataToSave = { ...formData };

    // Sanitize service name if it's a service
    if (entityType === "service" && dataToSave.serviceName) {
      dataToSave.serviceName = sanitizeServiceName(dataToSave.serviceName);
      if (!dataToSave.serviceName) {
        alert("Service name must start with a letter and be in PascalCase format.");
        return;
      }

      // Filter out empty functionIds (legacy)
      if (dataToSave.functionIds && Array.isArray(dataToSave.functionIds)) {
        dataToSave.functionIds = dataToSave.functionIds.filter((id: string) => id && id.trim() !== "");
      }

      // Filter out empty serviceFunctions (functions without a name)
      if (dataToSave.serviceFunctions && Array.isArray(dataToSave.serviceFunctions)) {
        dataToSave.serviceFunctions = dataToSave.serviceFunctions.filter(
          (func: FunctionInterface) => func.functionName && func.functionName.trim() !== ""
        );
      }
    }

    if (entityId) {
      // Update existing entity
      switch (entityType) {
        case "service":
          await updateService(entityId, dataToSave as Partial<ServiceInterface>);
          break;
        case "middleware":
          await updateMiddleware(entityId, formData as Partial<MiddlewareInterface>);
          break;
        case "endpoint":
          await updateEndpoint(entityId, formData as Partial<EndPointInterface>);
          break;
        case "function":
          await updateFunction(entityId, formData as Partial<FunctionInterface>);
          break;
      }
    } else {
      // Create new entity
      switch (entityType) {
        case "service":
          await createService(dataToSave as ServiceInterface);
          break;
        case "middleware":
          await createMiddleware(formData as MiddlewareInterface);
          break;
        case "endpoint":
          await createEndpoint(formData as EndPointInterface);
          break;
        case "function":
          await createFunction(formData as FunctionInterface);
          break;
      }
    }

    onSave?.();
    onClose();
  };

  const handleDelete = async () => {
    if (!entityType || !entityId) return;

    if (window.confirm(`Are you sure you want to delete this ${entityType}?`)) {
      switch (entityType) {
        case "service":
          await deleteService(entityId);
          break;
        case "middleware":
          await deleteMiddleware(entityId);
          break;
        case "endpoint":
          await deleteEndpoint(entityId);
          break;
        case "function":
          await deleteFunction(entityId);
          break;
      }
      onDelete?.();
      onClose();
    }
  };

  const updateField = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const updateNestedField = (path: string[], value: any) => {
    setFormData((prev: any) => {
      const newData = { ...prev };
      let current: any = newData;
      for (let i = 0; i < path.length - 1; i++) {
        if (!current[path[i]]) current[path[i]] = {};
        current = current[path[i]];
      }
      current[path[path.length - 1]] = value;
      return newData;
    });
  };

  const addArrayItem = (field: string, defaultValue: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: [...(prev[field] || []), defaultValue],
    }));
  };

  const removeArrayItem = (field: string, index: number) => {
    setFormData((prev: any) => {
      const fieldParts = field.split(".");
      if (fieldParts.length === 1) {
        return {
          ...prev,
          [field]: (prev[field] || []).filter((_: any, i: number) => i !== index),
        };
      } else {
        const newData = { ...prev };
        let current: any = newData;
        for (let i = 0; i < fieldParts.length - 1; i++) {
          current = current[fieldParts[i]];
        }
        const arrayField = fieldParts[fieldParts.length - 1];
        current[arrayField] = (current[arrayField] || []).filter((_: any, i: number) => i !== index);
        return newData;
      }
    });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      <div
        className="absolute inset-0 bg-black/50 pointer-events-auto"
        onClick={onClose}
      />
      <div
        className={`absolute right-0 top-0 h-full w-[500px] bg-[var(--primaryBackground)] border-l border-[var(--primaryBorder)] shadow-2xl pointer-events-auto transform transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"
          }`}
      >
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-[var(--primaryBorder)] flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--primaryText)]">
              {entityId ? `Edit ${entityType}` : `New ${entityType}`}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[var(--hoverBackground)] rounded transition-colors"
            >
              <X className="w-5 h-5 text-[var(--primaryText)]" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {entityType === "service" && (
              <>
                {/* Service ID (read-only) */}
                {entityId && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                      Service ID
                    </label>
                    <input
                      type="text"
                      value={formData.id || ""}
                      readOnly
                      className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)] text-[var(--primaryText)] opacity-60 cursor-not-allowed"
                    />
                    <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                      Unique identifier for this service
                    </p>
                  </div>
                )}

                {/* Service Name with PascalCase validation */}
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Service Name * (PascalCase)
                  </label>
                  <input
                    type="text"
                    value={formData.serviceName || ""}
                    onChange={(e) => {
                      const sanitized = sanitizeServiceName(e.target.value);
                      updateField("serviceName", sanitized);
                    }}
                    onBlur={(e) => {
                      const sanitized = sanitizeServiceName(e.target.value);
                      if (sanitized !== formData.serviceName) {
                        updateField("serviceName", sanitized);
                      }
                    }}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    placeholder="AuthenticationService"
                  />
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                    Must start with a letter, no spaces, PascalCase format
                  </p>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ""}
                    onChange={(e) => updateField("description", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    rows={3}
                    placeholder="Describe what this service does..."
                  />
                </div>

                {/* Singleton Toggle */}
                <div className="flex items-center gap-3 p-3 border border-[var(--primaryBorder)] rounded-md">
                  <input
                    type="checkbox"
                    id="isSingleton"
                    checked={formData.isSingleton || false}
                    onChange={(e) => updateField("isSingleton", e.target.checked)}
                    className="w-4 h-4"
                  />
                  <label htmlFor="isSingleton" className="text-sm font-medium text-[var(--primaryText)] cursor-pointer">
                    Singleton Service
                  </label>
                  <span className="text-xs text-[var(--primaryText)] opacity-60 ml-auto">
                    Only one instance will be created
                  </span>
                </div>

                {/* Services Required */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, serviceRequired: !prev.serviceRequired }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.serviceRequired ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Services Required ({(formData.servicesRequired || []).length})</span>
                  </button>
                  {expandedSections.serviceRequired && (
                    <div className="pl-6 mb-2">
                      <EntitySelector
                        entityType="service"
                        options={entityOptions.getAvailableServices(entityId ? [entityId] : [])}
                        value={formData.servicesRequired || []}
                        onChange={(value) => updateField("servicesRequired", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select required services..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Services that this service depends on
                      </p>
                    </div>
                  )}
                </div>


                {/* Data Members */}
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-2">
                    Data Members
                  </label>
                  <div className="space-y-2">
                    {Object.entries(formData.dataMembers || {}).map(([key, value]: [string, any], index: number) => {
                      // Handle both string and ServiceDataMember object
                      const memberType = typeof value === "string" ? value : value.type || "string";
                      const memberKey = key;
                      // Use the input state value if available, otherwise use the key
                      const inputValue = dataMemberInputs[memberKey] !== undefined ? dataMemberInputs[memberKey] : memberKey;

                      return (
                        <div key={`data-member-${index}`} className="flex gap-2 items-center p-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)]">
                          <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => {
                              // Update the input state without changing the actual key
                              setDataMemberInputs(prev => ({
                                ...prev,
                                [memberKey]: e.target.value
                              }));
                            }}
                            onBlur={(e) => {
                              const newKey = e.target.value.trim();
                              if (newKey && newKey !== memberKey) {
                                // Update the actual key in dataMembers
                                const newMembers = { ...formData.dataMembers };
                                delete newMembers[memberKey];
                                newMembers[newKey] = typeof value === "string" ? memberType : value;
                                updateField("dataMembers", newMembers);

                                // Update the input state to reflect the new key
                                setDataMemberInputs(prev => {
                                  const updated = { ...prev };
                                  delete updated[memberKey];
                                  updated[newKey] = newKey;
                                  return updated;
                                });
                              } else if (!newKey) {
                                // If empty on blur, restore the original key
                                setDataMemberInputs(prev => ({
                                  ...prev,
                                  [memberKey]: memberKey
                                }));
                              }
                            }}
                            className="flex-1 px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)] text-sm"
                            placeholder="memberName"
                          />
                          <select
                            value={memberType}
                            onChange={(e) => {
                              const newMembers = { ...formData.dataMembers };
                              newMembers[memberKey] = e.target.value;
                              updateField("dataMembers", newMembers);
                            }}
                            className="px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)] text-sm min-w-[140px]"
                          >
                            <option value="string">string</option>
                            <option value="number">number</option>
                            <option value="boolean">boolean</option>
                            <option value="object">object</option>
                            <option value="array">array</option>
                            <option value="Date">Date</option>
                            <option value="Promise">Promise</option>
                            <option value="Function">Function</option>
                          </select>
                          <button
                            onClick={() => {
                              const newMembers = { ...formData.dataMembers };
                              delete newMembers[memberKey];
                              updateField("dataMembers", newMembers);
                              // Remove from input state as well
                              setDataMemberInputs(prev => {
                                const updated = { ...prev };
                                delete updated[memberKey];
                                return updated;
                              });
                            }}
                            className="p-2 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            title="Remove data member"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => {
                        const key = `member${Object.keys(formData.dataMembers || {}).length + 1}`;
                        updateField("dataMembers", {
                          ...formData.dataMembers,
                          [key]: "string"
                        });
                        // Initialize the input value for the new member
                        setDataMemberInputs(prev => ({
                          ...prev,
                          [key]: key
                        }));
                      }}
                      className="flex items-center gap-2 px-3 py-2 border border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)] transition-colors w-full"
                    >
                      <Plus className="w-4 h-4" />
                      Add Data Member
                    </button>
                  </div>
                </div>

                {/* Functions */}
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-2">
                    Functions
                  </label>
                  <div className="space-y-3">
                    {(formData.serviceFunctions || []).map((func: FunctionInterface, index: number) => {
                      const funcExpandedKey = `func-${index}`;
                      const isFuncExpanded = expandedSections[funcExpandedKey] ?? false;

                      return (
                        <div key={func.id || index} className="p-3 border border-[var(--primaryBorder)] rounded-lg bg-[var(--hoverBackground)]">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              {/* Function ID (read-only) */}
                              {func.id && (
                                <div className="mb-2">
                                  <label className="block text-xs font-medium text-[var(--primaryText)] opacity-60 mb-1">
                                    Function ID
                                  </label>
                                  <input
                                    type="text"
                                    value={func.id}
                                    readOnly
                                    className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs opacity-60 cursor-not-allowed"
                                  />
                                </div>
                              )}
                              <input
                                type="text"
                                value={func.functionName || ""}
                                onChange={(e) => {
                                  const newFunctions = [...(formData.serviceFunctions || [])];
                                  newFunctions[index] = { ...newFunctions[index], functionName: e.target.value };
                                  updateField("serviceFunctions", newFunctions);
                                }}
                                placeholder="Function Name"
                                className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)] text-sm font-medium"
                              />
                            </div>
                            <button
                              onClick={() => {
                                const newFunctions = [...(formData.serviceFunctions || [])];
                                newFunctions.splice(index, 1);
                                updateField("serviceFunctions", newFunctions);
                              }}
                              className="ml-2 p-2 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                              title="Remove function"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <textarea
                            value={func.description || ""}
                            onChange={(e) => {
                              const newFunctions = [...(formData.serviceFunctions || [])];
                              newFunctions[index] = { ...newFunctions[index], description: e.target.value };
                              updateField("serviceFunctions", newFunctions);
                            }}
                            placeholder="Description (what does this function do?)"
                            className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)] text-sm mb-3"
                            rows={2}
                          />

                          <div className="flex items-center gap-4 mb-3">
                            <label className="flex items-center gap-2 text-sm text-[var(--primaryText)]">
                              <input
                                type="checkbox"
                                checked={func.isAsync ?? true}
                                onChange={(e) => {
                                  const newFunctions = [...(formData.serviceFunctions || [])];
                                  newFunctions[index] = { ...newFunctions[index], isAsync: e.target.checked };
                                  updateField("serviceFunctions", newFunctions);
                                }}
                                className="rounded border-[var(--primaryBorder)]"
                              />
                              Async
                            </label>
                          </div>

                          {/* Output Configuration */}
                          <div className="mb-3 p-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)]">
                            <label className="block text-xs font-medium text-[var(--primaryText)] mb-2">
                              Output Configuration
                            </label>
                            <div className="space-y-2">
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={func.output?.parameterName || "result"}
                                  onChange={(e) => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    newFunctions[index] = {
                                      ...newFunctions[index],
                                      output: {
                                        ...(newFunctions[index].output || { parameterType: ParameterType.ANY, required: false }),
                                        parameterName: e.target.value
                                      }
                                    };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  placeholder="Parameter Name"
                                  className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs"
                                />
                                <select
                                  value={func.output?.parameterType || ParameterType.ANY}
                                  onChange={(e) => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    newFunctions[index] = {
                                      ...newFunctions[index],
                                      output: {
                                        ...(newFunctions[index].output || { parameterName: "result", required: false }),
                                        parameterType: e.target.value as ParameterType
                                      }
                                    };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  className="px-2 py-1 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs min-w-[100px]"
                                >
                                  <option value={ParameterType.ANY}>Any</option>
                                  <option value={ParameterType.STRING}>String</option>
                                  <option value={ParameterType.NUMBER}>Number</option>
                                  <option value={ParameterType.BOOLEAN}>Boolean</option>
                                  <option value={ParameterType.OBJECT}>Object</option>
                                  <option value={ParameterType.ARRAY}>Array</option>
                                  <option value={ParameterType.DATE}>Date</option>
                                  <option value={ParameterType.FILE}>File</option>
                                </select>
                                <label className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2">
                                  <input
                                    type="checkbox"
                                    checked={func.output?.required ?? false}
                                    onChange={(e) => {
                                      const newFunctions = [...(formData.serviceFunctions || [])];
                                      newFunctions[index] = {
                                        ...newFunctions[index],
                                        output: {
                                          ...(newFunctions[index].output || { parameterName: "result", parameterType: ParameterType.ANY }),
                                          required: e.target.checked
                                        }
                                      };
                                      updateField("serviceFunctions", newFunctions);
                                    }}
                                    className="rounded border-[var(--primaryBorder)]"
                                  />
                                  Required
                                </label>
                              </div>
                            </div>
                          </div>

                          {/* Input Parameters */}
                          <div className="mb-3">
                            <button
                              type="button"
                              onClick={() => setExpandedSections(prev => ({ ...prev, [`${funcExpandedKey}-params`]: !prev[`${funcExpandedKey}-params`] }))}
                              className="flex items-center gap-2 w-full text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                            >
                              {expandedSections[`${funcExpandedKey}-params`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>Input Parameters ({(func.inputParameters || []).length})</span>
                            </button>
                            {expandedSections[`${funcExpandedKey}-params`] && (
                              <div className="pl-4 space-y-2">
                                {(func.inputParameters || []).map((param: ParametersInterface, paramIndex: number) => (
                                  <div key={paramIndex} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)]">
                                    <div className="flex gap-2 mb-2">
                                      <input
                                        type="text"
                                        value={param.parameterName || ""}
                                        onChange={(e) => {
                                          const newFunctions = [...(formData.serviceFunctions || [])];
                                          const newParams = [...(newFunctions[index].inputParameters || [])];
                                          newParams[paramIndex] = { ...newParams[paramIndex], parameterName: e.target.value };
                                          newFunctions[index] = { ...newFunctions[index], inputParameters: newParams };
                                          updateField("serviceFunctions", newFunctions);
                                        }}
                                        placeholder="Parameter Name"
                                        className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs"
                                      />
                                      <select
                                        value={param.parameterType || ParameterType.ANY}
                                        onChange={(e) => {
                                          const newFunctions = [...(formData.serviceFunctions || [])];
                                          const newParams = [...(newFunctions[index].inputParameters || [])];
                                          newParams[paramIndex] = { ...newParams[paramIndex], parameterType: e.target.value as ParameterType };
                                          newFunctions[index] = { ...newFunctions[index], inputParameters: newParams };
                                          updateField("serviceFunctions", newFunctions);
                                        }}
                                        className="px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs min-w-[100px]"
                                      >
                                        <option value={ParameterType.ANY}>Any</option>
                                        <option value={ParameterType.STRING}>String</option>
                                        <option value={ParameterType.NUMBER}>Number</option>
                                        <option value={ParameterType.BOOLEAN}>Boolean</option>
                                        <option value={ParameterType.OBJECT}>Object</option>
                                        <option value={ParameterType.ARRAY}>Array</option>
                                        <option value={ParameterType.DATE}>Date</option>
                                        <option value={ParameterType.FILE}>File</option>
                                      </select>
                                      <label className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2">
                                        <input
                                          type="checkbox"
                                          checked={param.required ?? false}
                                          onChange={(e) => {
                                            const newFunctions = [...(formData.serviceFunctions || [])];
                                            const newParams = [...(newFunctions[index].inputParameters || [])];
                                            newParams[paramIndex] = { ...newParams[paramIndex], required: e.target.checked };
                                            newFunctions[index] = { ...newFunctions[index], inputParameters: newParams };
                                            updateField("serviceFunctions", newFunctions);
                                          }}
                                          className="rounded border-[var(--primaryBorder)]"
                                        />
                                        Required
                                      </label>
                                      <button
                                        onClick={() => {
                                          const newFunctions = [...(formData.serviceFunctions || [])];
                                          const newParams = [...(newFunctions[index].inputParameters || [])];
                                          newParams.splice(paramIndex, 1);
                                          newFunctions[index] = { ...newFunctions[index], inputParameters: newParams };
                                          updateField("serviceFunctions", newFunctions);
                                        }}
                                        className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                                      >
                                        <Minus className="w-3 h-3" />
                                      </button>
                                    </div>
                                    {param.description && (
                                      <input
                                        type="text"
                                        value={param.description}
                                        onChange={(e) => {
                                          const newFunctions = [...(formData.serviceFunctions || [])];
                                          const newParams = [...(newFunctions[index].inputParameters || [])];
                                          newParams[paramIndex] = { ...newParams[paramIndex], description: e.target.value };
                                          newFunctions[index] = { ...newFunctions[index], inputParameters: newParams };
                                          updateField("serviceFunctions", newFunctions);
                                        }}
                                        placeholder="Description (optional)"
                                        className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs mt-1"
                                      />
                                    )}
                                  </div>
                                ))}
                                <button
                                  onClick={() => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    const newParams = [...(newFunctions[index].inputParameters || []), {
                                      parameterName: "",
                                      parameterType: ParameterType.ANY,
                                      required: false
                                    }];
                                    newFunctions[index] = { ...newFunctions[index], inputParameters: newParams };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                                >
                                  <Plus className="w-3 h-3" />
                                  Add Parameter
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Attachment Types */}
                          <div className="mb-3">
                            <label className="block text-xs font-medium text-[var(--primaryText)] mb-2">
                              Attachment Types
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {Object.values(FunctionAttachmentType).map((type) => (
                                <label key={type} className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2 py-1 border border-[var(--primaryBorder)] rounded cursor-pointer hover:bg-[var(--hoverBackground)]">
                                  <input
                                    type="checkbox"
                                    checked={(func.attachmentTypes || []).includes(type)}
                                    onChange={(e) => {
                                      const newFunctions = [...(formData.serviceFunctions || [])];
                                      const currentTypes = func.attachmentTypes || [];
                                      const newTypes = e.target.checked
                                        ? [...currentTypes, type]
                                        : currentTypes.filter(t => t !== type);
                                      newFunctions[index] = { ...newFunctions[index], attachmentTypes: newTypes };
                                      updateField("serviceFunctions", newFunctions);
                                    }}
                                    className="rounded border-[var(--primaryBorder)]"
                                  />
                                  {type}
                                </label>
                              ))}
                            </div>
                          </div>

                          {/* SDK Used */}
                          <div className="mb-3">
                            <button
                              type="button"
                              onClick={() => setExpandedSections(prev => ({ ...prev, [`${funcExpandedKey}-sdk`]: !prev[`${funcExpandedKey}-sdk`] }))}
                              className="flex items-center gap-2 w-full text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                            >
                              {expandedSections[`${funcExpandedKey}-sdk`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>SDK Used ({(func.sdkUsed || []).length})</span>
                            </button>
                            {expandedSections[`${funcExpandedKey}-sdk`] && (
                              <div className="pl-4 space-y-1">
                                {(func.sdkUsed || []).map((sdk: string, sdkIndex: number) => (
                                  <div key={sdkIndex} className="flex gap-2 items-center">
                                    <input
                                      type="text"
                                      value={sdk}
                                      onChange={(e) => {
                                        const newFunctions = [...(formData.serviceFunctions || [])];
                                        const newSdks = [...(newFunctions[index].sdkUsed || [])];
                                        newSdks[sdkIndex] = e.target.value;
                                        newFunctions[index] = { ...newFunctions[index], sdkUsed: newSdks };
                                        updateField("serviceFunctions", newFunctions);
                                      }}
                                      className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                                      placeholder="SDK name..."
                                    />
                                    <button
                                      onClick={() => {
                                        const newFunctions = [...(formData.serviceFunctions || [])];
                                        const newSdks = [...(newFunctions[index].sdkUsed || [])];
                                        newSdks.splice(sdkIndex, 1);
                                        newFunctions[index] = { ...newFunctions[index], sdkUsed: newSdks };
                                        updateField("serviceFunctions", newFunctions);
                                      }}
                                      className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  onClick={() => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    const newSdks = [...(newFunctions[index].sdkUsed || []), ""];
                                    newFunctions[index] = { ...newFunctions[index], sdkUsed: newSdks };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                                >
                                  <Plus className="w-3 h-3" />
                                  Add SDK
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Services Needed */}
                          <div className="mb-3">
                            <button
                              type="button"
                              onClick={() => setExpandedSections(prev => ({ ...prev, [`${funcExpandedKey}-services`]: !prev[`${funcExpandedKey}-services`] }))}
                              className="flex items-center gap-2 w-full text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                            >
                              {expandedSections[`${funcExpandedKey}-services`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>Services Needed ({(func.servicesNeeded || []).length})</span>
                            </button>
                            {expandedSections[`${funcExpandedKey}-services`] && (
                              <div className="pl-4">
                                <EntitySelector
                                  entityType="service"
                                  options={entityOptions.services}
                                  value={func.servicesNeeded || []}
                                  onChange={(value) => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    newFunctions[index] = {
                                      ...newFunctions[index],
                                      servicesNeeded: Array.isArray(value) ? value : [value]
                                    };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  multiple={true}
                                  placeholder="Select services..."
                                  searchable={true}
                                  size="sm"
                                />
                              </div>
                            )}
                          </div>

                          {/* External Functions Needed */}
                          <div className="mb-3">
                            <button
                              type="button"
                              onClick={() => setExpandedSections(prev => ({ ...prev, [`${funcExpandedKey}-external`]: !prev[`${funcExpandedKey}-external`] }))}
                              className="flex items-center gap-2 w-full text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                            >
                              {expandedSections[`${funcExpandedKey}-external`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>External Functions Needed ({(func.externalFunctionsNeeded || []).length})</span>
                            </button>
                            {expandedSections[`${funcExpandedKey}-external`] && (
                              <div className="pl-4">
                                <EntitySelector
                                  entityType="function"
                                  options={entityOptions.functions}
                                  value={func.externalFunctionsNeeded || []}
                                  onChange={(value) => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    newFunctions[index] = {
                                      ...newFunctions[index],
                                      externalFunctionsNeeded: Array.isArray(value) ? value : [value]
                                    };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  multiple={true}
                                  placeholder="Select external functions..."
                                  searchable={true}
                                  size="sm"
                                />
                                <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                                  Select existing functions that this function depends on
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Models Required */}
                          <div className="mb-3">
                            <button
                              type="button"
                              onClick={() => setExpandedSections(prev => ({ ...prev, [`${funcExpandedKey}-models`]: !prev[`${funcExpandedKey}-models`] }))}
                              className="flex items-center gap-2 w-full text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                            >
                              {expandedSections[`${funcExpandedKey}-models`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>Models Required ({(func.modelsRequired || []).length})</span>
                            </button>
                            {expandedSections[`${funcExpandedKey}-models`] && (
                              <div className="pl-4">
                                <EntitySelector
                                  entityType="model"
                                  options={entityOptions.models}
                                  value={func.modelsRequired || []}
                                  onChange={(value) => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    newFunctions[index] = {
                                      ...newFunctions[index],
                                      modelsRequired: Array.isArray(value) ? value : [value]
                                    };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  multiple={true}
                                  placeholder="Select models..."
                                  searchable={true}
                                  size="sm"
                                />
                              </div>
                            )}
                          </div>

                          {/* Implementation Steps */}
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() => setExpandedSections(prev => ({ ...prev, [`${funcExpandedKey}-steps`]: !prev[`${funcExpandedKey}-steps`] }))}
                              className="flex items-center gap-2 w-full text-xs font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                            >
                              {expandedSections[`${funcExpandedKey}-steps`] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>Implementation Steps ({(func.implementationSteps || []).length})</span>
                            </button>
                            {expandedSections[`${funcExpandedKey}-steps`] && (
                              <div className="pl-4 space-y-1">
                                {(func.implementationSteps || []).map((step: string, stepIndex: number) => (
                                  <div key={stepIndex} className="flex gap-2 items-center">
                                    <span className="text-xs text-[var(--primaryText)] opacity-50 w-4">{stepIndex + 1}.</span>
                                    <input
                                      type="text"
                                      value={step}
                                      onChange={(e) => {
                                        const newFunctions = [...(formData.serviceFunctions || [])];
                                        const newSteps = [...(newFunctions[index].implementationSteps || [])];
                                        newSteps[stepIndex] = e.target.value;
                                        newFunctions[index] = { ...newFunctions[index], implementationSteps: newSteps };
                                        updateField("serviceFunctions", newFunctions);
                                      }}
                                      className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                                      placeholder="Step description..."
                                    />
                                    <button
                                      onClick={() => {
                                        const newFunctions = [...(formData.serviceFunctions || [])];
                                        const newSteps = [...(newFunctions[index].implementationSteps || [])];
                                        newSteps.splice(stepIndex, 1);
                                        newFunctions[index] = { ...newFunctions[index], implementationSteps: newSteps };
                                        updateField("serviceFunctions", newFunctions);
                                      }}
                                      className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  onClick={() => {
                                    const newFunctions = [...(formData.serviceFunctions || [])];
                                    const newSteps = [...(newFunctions[index].implementationSteps || []), ""];
                                    newFunctions[index] = { ...newFunctions[index], implementationSteps: newSteps };
                                    updateField("serviceFunctions", newFunctions);
                                  }}
                                  className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                                >
                                  <Plus className="w-3 h-3" />
                                  Add Step
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <button
                      onClick={() => {
                        const newFunction: FunctionInterface = {
                          id: `func_${Date.now()}`,
                          functionName: "",
                          description: "",
                          inputParameters: [],
                          output: { parameterName: "result", parameterType: ParameterType.ANY, required: true },
                          implementationSteps: [],
                          attachmentTypes: [FunctionAttachmentType.SERVICE],
                          sdkUsed: [],
                          servicesNeeded: [],
                          externalFunctionsNeeded: [],
                          modelsRequired: [],
                          isAsync: true,
                        };
                        updateField("serviceFunctions", [...(formData.serviceFunctions || []), newFunction]);
                      }}
                      className="flex items-center gap-2 px-3 py-2 border border-dashed border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)] transition-colors w-full"
                    >
                      <Plus className="w-4 h-4" />
                      Add Service Function
                    </button>
                  </div>
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-2">
                    Define functions that belong to this service. These functions are embedded within the service.
                  </p>
                </div>
              </>
            )}

            {entityType === "middleware" && (
              <>
                {/* Middleware ID (read-only) */}
                {entityId && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                      Middleware ID
                    </label>
                    <input
                      type="text"
                      value={formData.id || ""}
                      readOnly
                      className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)] text-[var(--primaryText)] opacity-60 cursor-not-allowed"
                    />
                    <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                      Unique identifier for this middleware
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Middleware Name *
                  </label>
                  <input
                    type="text"
                    value={formData.middlewareName || ""}
                    onChange={(e) => updateField("middlewareName", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Type *
                  </label>
                  <select
                    value={formData.middlewareType || MiddlewareType.CUSTOM}
                    onChange={(e) => updateField("middlewareType", e.target.value as MiddlewareType)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                  >
                    {Object.values(MiddlewareType).map((type) => (
                      <option key={type} value={type}>
                        {type.replace("_", " ").toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ""}
                    onChange={(e) => updateField("description", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                    <input
                      type="checkbox"
                      checked={formData.enabled !== false}
                      onChange={(e) => updateField("enabled", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Enabled
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={formData.order ?? 0}
                    onChange={(e) => updateField("order", parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    placeholder="0"
                  />
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                    Order/priority when multiple middlewares are applied (lower numbers execute first)
                  </p>
                </div>

                {/* Function ID */}
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Handler Function ID
                  </label>
                  <EntitySelector
                    entityType="function"
                    options={entityOptions.functions}
                    value={formData.functionId || ""}
                    onChange={(value) => updateField("functionId", Array.isArray(value) ? value[0] : value)}
                    multiple={false}
                    placeholder="Select handler function..."
                    searchable={true}
                    size="sm"
                  />
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                    Function that implements the middleware logic
                  </p>
                </div>

                {/* Services Required */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, middlewareServices: !prev.middlewareServices }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.middlewareServices ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Services Required ({(formData.servicesRequired || []).length})</span>
                  </button>
                  {expandedSections.middlewareServices && (
                    <div className="pl-6 mb-2">
                      <EntitySelector
                        entityType="service"
                        options={entityOptions.services}
                        value={formData.servicesRequired || []}
                        onChange={(value) => updateField("servicesRequired", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select services..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Services required by this middleware
                      </p>
                    </div>
                  )}
                </div>

                {/* Success Responses */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, middlewareSuccessResponses: !prev.middlewareSuccessResponses }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.middlewareSuccessResponses ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Success Responses ({(formData.successResponses || []).length})</span>
                  </button>
                  {expandedSections.middlewareSuccessResponses && (
                    <div className="pl-6 mb-2 space-y-2">
                      {(formData.successResponses || []).map((response: any, index: number) => (
                        <div key={index} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)]">
                          <div className="flex gap-2 mb-2">
                            <input
                              type="number"
                              value={response.statusCode || 200}
                              onChange={(e) => {
                                const newResponses = [...(formData.successResponses || [])];
                                newResponses[index] = { ...newResponses[index], statusCode: parseInt(e.target.value) || 200 };
                                updateField("successResponses", newResponses);
                              }}
                              placeholder="Status Code"
                              className="w-24 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <input
                              type="text"
                              value={response.message || ""}
                              onChange={(e) => {
                                const newResponses = [...(formData.successResponses || [])];
                                newResponses[index] = { ...newResponses[index], message: e.target.value };
                                updateField("successResponses", newResponses);
                              }}
                              placeholder="Message"
                              className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <button
                              onClick={() => {
                                const newResponses = [...(formData.successResponses || [])];
                                newResponses.splice(index, 1);
                                updateField("successResponses", newResponses);
                              }}
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newResponses = [...(formData.successResponses || []), { statusCode: 200, message: "" }];
                          updateField("successResponses", newResponses);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Success Response
                      </button>
                    </div>
                  )}
                </div>

                {/* Failed Responses */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, middlewareFailedResponses: !prev.middlewareFailedResponses }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.middlewareFailedResponses ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Failed Responses ({(formData.failedResponses || []).length})</span>
                  </button>
                  {expandedSections.middlewareFailedResponses && (
                    <div className="pl-6 mb-2 space-y-2">
                      {(formData.failedResponses || []).map((response: any, index: number) => (
                        <div key={index} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)]">
                          <div className="flex gap-2 mb-2">
                            <input
                              type="number"
                              value={response.statusCode || 500}
                              onChange={(e) => {
                                const newResponses = [...(formData.failedResponses || [])];
                                newResponses[index] = { ...newResponses[index], statusCode: parseInt(e.target.value) || 500 };
                                updateField("failedResponses", newResponses);
                              }}
                              placeholder="Status Code"
                              className="w-24 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <input
                              type="text"
                              value={response.message || ""}
                              onChange={(e) => {
                                const newResponses = [...(formData.failedResponses || [])];
                                newResponses[index] = { ...newResponses[index], message: e.target.value };
                                updateField("failedResponses", newResponses);
                              }}
                              placeholder="Message"
                              className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <button
                              onClick={() => {
                                const newResponses = [...(formData.failedResponses || [])];
                                newResponses.splice(index, 1);
                                updateField("failedResponses", newResponses);
                              }}
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newResponses = [...(formData.failedResponses || []), { statusCode: 500, message: "" }];
                          updateField("failedResponses", newResponses);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Failed Response
                      </button>
                    </div>
                  )}
                </div>

                {/* Config */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, middlewareConfig: !prev.middlewareConfig }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.middlewareConfig ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Configuration</span>
                  </button>
                  {expandedSections.middlewareConfig && (
                    <div className="pl-6 mb-2">
                      <textarea
                        value={JSON.stringify(formData.config || {}, null, 2)}
                        onChange={(e) => {
                          try {
                            const parsed = JSON.parse(e.target.value);
                            updateField("config", parsed);
                          } catch {
                            // Invalid JSON, don't update
                          }
                        }}
                        className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs font-mono"
                        rows={6}
                        placeholder='{"windowMs": 60000, "maxRequests": 100}'
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Configuration options as JSON (e.g., {'{"windowMs": 60000, "maxRequests": 100}'})
                      </p>
                    </div>
                  )}
                </div>

                {/* Dependencies */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, middlewareDependencies: !prev.middlewareDependencies }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.middlewareDependencies ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Dependencies</span>
                  </button>
                  {expandedSections.middlewareDependencies && (
                    <div className="pl-6 mb-2 space-y-3">
                      {/* Packages */}
                      <div>
                        <label className="block text-xs font-medium text-[var(--primaryText)] mb-2">
                          Packages ({(formData.dependencies?.packages || []).length})
                        </label>
                        <div className="space-y-1">
                          {(formData.dependencies?.packages || []).map((pkg: any, index: number) => (
                            <div key={index} className="flex gap-2 items-center">
                              <input
                                type="text"
                                value={typeof pkg === 'string' ? pkg : pkg.name || ""}
                                onChange={(e) => {
                                  const newDeps = { ...formData.dependencies };
                                  const newPackages = [...(newDeps.packages || [])];
                                  newPackages[index] = { name: e.target.value };
                                  newDeps.packages = newPackages;
                                  updateField("dependencies", newDeps);
                                }}
                                className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                                placeholder="Package name..."
                              />
                              <button
                                onClick={() => {
                                  const newDeps = { ...formData.dependencies };
                                  const newPackages = [...(newDeps.packages || [])];
                                  newPackages.splice(index, 1);
                                  newDeps.packages = newPackages;
                                  updateField("dependencies", newDeps);
                                }}
                                className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <button
                            onClick={() => {
                              const newDeps = { ...formData.dependencies };
                              newDeps.packages = [...(newDeps.packages || []), { name: "" }];
                              updateField("dependencies", newDeps);
                            }}
                            className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                          >
                            <Plus className="w-3 h-3" />
                            Add Package
                          </button>
                        </div>
                      </div>
                      {/* Services */}
                      <div>
                        <label className="block text-xs font-medium text-[var(--primaryText)] mb-2">
                          Services ({(formData.dependencies?.services || []).length})
                        </label>
                        <EntitySelector
                          entityType="service"
                          options={entityOptions.services}
                          value={formData.dependencies?.services || []}
                          onChange={(value) => {
                            const newDeps = { ...formData.dependencies };
                            newDeps.services = Array.isArray(value) ? value : [value];
                            updateField("dependencies", newDeps);
                          }}
                          multiple={true}
                          placeholder="Select services..."
                          searchable={true}
                          size="sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* UI Fields */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, middlewareUI: !prev.middlewareUI }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.middlewareUI ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>UI Settings</span>
                  </button>
                  {expandedSections.middlewareUI && (
                    <div className="pl-6 mb-2 space-y-2">
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                          <input
                            type="checkbox"
                            checked={formData.ui?.isStaticGenerated || false}
                            onChange={(e) => {
                              updateField("ui", {
                                ...formData.ui,
                                isStaticGenerated: e.target.checked
                              });
                            }}
                            className="w-4 h-4"
                          />
                          Static Generated
                        </label>
                      </div>
                      <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                          <input
                            type="checkbox"
                            checked={formData.ui?.updated || false}
                            onChange={(e) => {
                              updateField("ui", {
                                ...formData.ui,
                                updated: e.target.checked
                              });
                            }}
                            className="w-4 h-4"
                          />
                          Updated
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Implementation Steps
                  </label>
                  <div className="space-y-2">
                    {(formData.implementationSteps || []).map((step: string, index: number) => (
                      <div key={index} className="flex gap-2">
                        <span className="px-2 py-2 text-sm text-[var(--primaryText)] opacity-70">
                          {index + 1}.
                        </span>
                        <input
                          type="text"
                          value={step}
                          onChange={(e) => {
                            const newSteps = [...(formData.implementationSteps || [])];
                            newSteps[index] = e.target.value;
                            updateField("implementationSteps", newSteps);
                          }}
                          className="flex-1 px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                        />
                        <button
                          onClick={() => removeArrayItem("implementationSteps", index)}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addArrayItem("implementationSteps", "")}
                      className="flex items-center gap-2 px-3 py-2 border border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)]"
                    >
                      <Plus className="w-4 h-4" />
                      Add Step
                    </button>
                  </div>
                </div>
              </>
            )}

            {entityType === "endpoint" && (
              <>
                {/* Endpoint ID (read-only) */}
                {entityId && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                      Endpoint ID
                    </label>
                    <input
                      type="text"
                      value={formData.id || ""}
                      readOnly
                      className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)] text-[var(--primaryText)] opacity-60 cursor-not-allowed"
                    />
                    <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                      Unique identifier for this endpoint
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Endpoint Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name || ""}
                    onChange={(e) => updateField("name", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    HTTP Method *
                  </label>
                  <select
                    value={formData.method || HttpMethod.GET}
                    onChange={(e) => updateField("method", e.target.value as HttpMethod)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                  >
                    {Object.values(HttpMethod).map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Path *
                  </label>
                  <input
                    type="text"
                    value={formData.path || ""}
                    onChange={(e) => updateField("path", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    placeholder="/api/users"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ""}
                    onChange={(e) => updateField("description", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Access Level
                  </label>
                  <select
                    value={formData.accessLevel || EndpointAccessLevel.PUBLIC}
                    onChange={(e) => updateField("accessLevel", e.target.value as EndpointAccessLevel)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                  >
                    {Object.values(EndpointAccessLevel).map((level) => (
                      <option key={level} value={level}>
                        {level.charAt(0).toUpperCase() + level.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                    <input
                      type="checkbox"
                      checked={formData.requiresAuth || false}
                      onChange={(e) => updateField("requiresAuth", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Requires Authentication
                  </label>
                </div>

                {/* RBAC Access Control - Only show if RBAC is enabled */}
                {metaData.rbac?.enabled && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--primaryText)] mb-2">
                      Restrict Access To
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(metaData.rbac?.roles?.map((r) => r.type) || []).map((roleName) => {
                        const currentAccess = formData.access || [];
                        const isSelected = currentAccess.includes(roleName);
                        return (
                          <button
                            key={roleName}
                            type="button"
                            onClick={() => {
                              let newAccess;
                              if (isSelected) {
                                newAccess = currentAccess.filter((r: string) => r !== roleName);
                              } else {
                                newAccess = [...currentAccess, roleName];
                              }
                              updateField("access", newAccess);
                            }}
                            className={`px-3 py-1.5 rounded text-sm border transition-colors flex items-center gap-1.5 ${
                              isSelected
                                ? "bg-purple-500/20 text-purple-600 border-purple-500/50"
                                : "bg-[var(--hoverBackground)] text-[var(--primaryText)] border-[var(--primaryBorder)] hover:border-purple-500/50"
                            }`}
                          >
                            <Shield size={14} />
                            {roleName}
                          </button>
                        );
                      })}
                    </div>
                    {(!formData.access || formData.access.length === 0) && (
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-2 italic">
                        No roles selected. Access is controlled by Access Level: {formData.accessLevel || EndpointAccessLevel.PUBLIC}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                    <input
                      type="checkbox"
                      checked={formData.enabled !== false}
                      onChange={(e) => updateField("enabled", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Enabled
                  </label>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                    <input
                      type="checkbox"
                      checked={formData.isStaticGenerated || false}
                      onChange={(e) => updateField("isStaticGenerated", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Static Generated
                  </label>
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1 ml-6">
                    Whether this endpoint is statically generated
                  </p>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                    <input
                      type="checkbox"
                      checked={formData.updated || false}
                      onChange={(e) => updateField("updated", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Updated
                  </label>
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1 ml-6">
                    Mark as updated when changes are made
                  </p>
                </div>

                {/* Model Name */}
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Model Name
                  </label>
                  <input
                    type="text"
                    value={formData.modelName || ""}
                    onChange={(e) => updateField("modelName", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    placeholder="Message"
                  />
                  <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                    Associated database model name (deprecated: use Models Required instead)
                  </p>
                </div>

                {/* Models Required */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointModels: !prev.endpointModels }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointModels ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Models Required ({(formData.modelsRequired || []).length})</span>
                  </button>
                  {expandedSections.endpointModels && (
                    <div className="pl-6 mb-2">
                      <EntitySelector
                        entityType="model"
                        options={entityOptions.models}
                        value={formData.modelsRequired || []}
                        onChange={(value) => updateField("modelsRequired", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select models..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Database models required by this endpoint
                      </p>
                    </div>
                  )}
                </div>

                {/* Middleware IDs */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointMiddleware: !prev.endpointMiddleware }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointMiddleware ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Middleware IDs ({(formData.middlewareIds || []).length})</span>
                  </button>
                  {expandedSections.endpointMiddleware && (
                    <div className="pl-6 mb-2">
                      <EntitySelector
                        entityType="middleware"
                        options={entityOptions.middlewares}
                        value={formData.middlewareIds || []}
                        onChange={(value) => updateField("middlewareIds", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select middleware..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Middleware to execute before this endpoint (order matters)
                      </p>
                    </div>
                  )}
                </div>

                {/* Middleware Names (Legacy) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointMiddlewareNames: !prev.endpointMiddlewareNames }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointMiddlewareNames ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Middleware Names (Legacy) ({(formData.middlewareNames || []).length})</span>
                  </button>
                  {expandedSections.endpointMiddlewareNames && (
                    <div className="pl-6 mb-2 space-y-1">
                      {(formData.middlewareNames || []).map((name: string, index: number) => (
                        <div key={index} className="flex gap-2 items-center">
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                              const newNames = [...(formData.middlewareNames || [])];
                              newNames[index] = e.target.value;
                              updateField("middlewareNames", newNames);
                            }}
                            className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            placeholder="Middleware name..."
                          />
                          <button
                            onClick={() => {
                              const newNames = [...(formData.middlewareNames || [])];
                              newNames.splice(index, 1);
                              updateField("middlewareNames", newNames);
                            }}
                            className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newNames = [...(formData.middlewareNames || []), ""];
                          updateField("middlewareNames", newNames);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Middleware Name
                      </button>
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Legacy field - use Middleware IDs instead
                      </p>
                    </div>
                  )}
                </div>

                {/* Middleware Required (Legacy) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointMiddlewareRequired: !prev.endpointMiddlewareRequired }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointMiddlewareRequired ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Middleware Required (Legacy) ({(formData.middlewareRequired || []).length})</span>
                  </button>
                  {expandedSections.endpointMiddlewareRequired && (
                    <div className="pl-6 mb-2">
                      <EntitySelector
                        entityType="middleware"
                        options={entityOptions.middlewares}
                        value={formData.middlewareRequired || []}
                        onChange={(value) => updateField("middlewareRequired", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select middleware..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Legacy field - use Middleware IDs instead
                      </p>
                    </div>
                  )}
                </div>

                {/* Services Required */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointServices: !prev.endpointServices }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointServices ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Services Required ({(formData.servicesRequired || []).length})</span>
                  </button>
                  {expandedSections.endpointServices && (
                    <div className="pl-6 mb-2">
                      <EntitySelector
                        entityType="service"
                        options={entityOptions.services}
                        value={formData.servicesRequired || []}
                        onChange={(value) => updateField("servicesRequired", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select services..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Services required by this endpoint
                      </p>
                    </div>
                  )}
                </div>

                {/* Query Parameters */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointQueryParams: !prev.endpointQueryParams }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointQueryParams ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Query Parameters ({(formData.queryParameters || []).length})</span>
                  </button>
                  {expandedSections.endpointQueryParams && (
                    <div className="pl-6 mb-2 space-y-2">
                      {(formData.queryParameters || []).map((param: any, index: number) => (
                        <div key={index} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)]">
                          <div className="flex gap-2 mb-2">
                            <input
                              type="text"
                              value={param.name || ""}
                              onChange={(e) => {
                                const newParams = [...(formData.queryParameters || [])];
                                newParams[index] = { ...newParams[index], name: e.target.value };
                                updateField("queryParameters", newParams);
                              }}
                              placeholder="Parameter name"
                              className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <input
                              type="text"
                              value={param.type || ""}
                              onChange={(e) => {
                                const newParams = [...(formData.queryParameters || [])];
                                newParams[index] = { ...newParams[index], type: e.target.value };
                                updateField("queryParameters", newParams);
                              }}
                              placeholder="Type"
                              className="w-24 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <label className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2">
                              <input
                                type="checkbox"
                                checked={param.required ?? false}
                                onChange={(e) => {
                                  const newParams = [...(formData.queryParameters || [])];
                                  newParams[index] = { ...newParams[index], required: e.target.checked };
                                  updateField("queryParameters", newParams);
                                }}
                                className="rounded border-[var(--primaryBorder)]"
                              />
                              Required
                            </label>
                            <button
                              onClick={() => {
                                const newParams = [...(formData.queryParameters || [])];
                                newParams.splice(index, 1);
                                updateField("queryParameters", newParams);
                              }}
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={param.description || ""}
                            onChange={(e) => {
                              const newParams = [...(formData.queryParameters || [])];
                              newParams[index] = { ...newParams[index], description: e.target.value };
                              updateField("queryParameters", newParams);
                            }}
                            placeholder="Description (optional)"
                            className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                          />
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newParams = [...(formData.queryParameters || []), { name: "", type: "string", required: false }];
                          updateField("queryParameters", newParams);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Query Parameter
                      </button>
                    </div>
                  )}
                </div>

                {/* Path Parameters */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointPathParams: !prev.endpointPathParams }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointPathParams ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Path Parameters ({(formData.pathParameters || []).length})</span>
                  </button>
                  {expandedSections.endpointPathParams && (
                    <div className="pl-6 mb-2 space-y-2">
                      {(formData.pathParameters || []).map((param: any, index: number) => (
                        <div key={index} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)]">
                          <div className="flex gap-2 mb-2">
                            <input
                              type="text"
                              value={param.name || ""}
                              onChange={(e) => {
                                const newParams = [...(formData.pathParameters || [])];
                                newParams[index] = { ...newParams[index], name: e.target.value };
                                updateField("pathParameters", newParams);
                              }}
                              placeholder="Parameter name (e.g., id)"
                              className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <input
                              type="text"
                              value={param.type || ""}
                              onChange={(e) => {
                                const newParams = [...(formData.pathParameters || [])];
                                newParams[index] = { ...newParams[index], type: e.target.value };
                                updateField("pathParameters", newParams);
                              }}
                              placeholder="Type"
                              className="w-24 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <button
                              onClick={() => {
                                const newParams = [...(formData.pathParameters || [])];
                                newParams.splice(index, 1);
                                updateField("pathParameters", newParams);
                              }}
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={param.description || ""}
                            onChange={(e) => {
                              const newParams = [...(formData.pathParameters || [])];
                              newParams[index] = { ...newParams[index], description: e.target.value };
                              updateField("pathParameters", newParams);
                            }}
                            placeholder="Description (optional)"
                            className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                          />
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newParams = [...(formData.pathParameters || []), { name: "", type: "string" }];
                          updateField("pathParameters", newParams);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Path Parameter
                      </button>
                    </div>
                  )}
                </div>

                {/* Responses */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointResponses: !prev.endpointResponses }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointResponses ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Responses ({(formData.responses || []).length})</span>
                  </button>
                  {expandedSections.endpointResponses && (
                    <div className="pl-6 mb-2 space-y-2">
                      {(formData.responses || []).map((response: any, index: number) => (
                        <div key={index} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)]">
                          <div className="flex gap-2 mb-2">
                            <input
                              type="number"
                              value={response.statusCode || 200}
                              onChange={(e) => {
                                const newResponses = [...(formData.responses || [])];
                                newResponses[index] = { ...newResponses[index], statusCode: parseInt(e.target.value) || 200 };
                                updateField("responses", newResponses);
                              }}
                              placeholder="Status Code"
                              className="w-24 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <input
                              type="text"
                              value={response.contentType || ""}
                              onChange={(e) => {
                                const newResponses = [...(formData.responses || [])];
                                newResponses[index] = { ...newResponses[index], contentType: e.target.value };
                                updateField("responses", newResponses);
                              }}
                              placeholder="Content Type"
                              className="w-32 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <button
                              onClick={() => {
                                const newResponses = [...(formData.responses || [])];
                                newResponses.splice(index, 1);
                                updateField("responses", newResponses);
                              }}
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={response.description || ""}
                            onChange={(e) => {
                              const newResponses = [...(formData.responses || [])];
                              newResponses[index] = { ...newResponses[index], description: e.target.value };
                              updateField("responses", newResponses);
                            }}
                            placeholder="Description (optional)"
                            className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs mb-2"
                          />
                          <textarea
                            value={typeof response.schema === 'string' ? response.schema : JSON.stringify(response.schema || {}, null, 2)}
                            onChange={(e) => {
                              const newResponses = [...(formData.responses || [])];
                              try {
                                const parsed = JSON.parse(e.target.value);
                                newResponses[index] = { ...newResponses[index], schema: parsed };
                              } catch {
                                newResponses[index] = { ...newResponses[index], schema: e.target.value };
                              }
                              updateField("responses", newResponses);
                            }}
                            placeholder="Schema (JSON or string)"
                            className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs font-mono"
                            rows={3}
                          />
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newResponses = [...(formData.responses || []), { statusCode: 200, contentType: "application/json" }];
                          updateField("responses", newResponses);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Response
                      </button>
                    </div>
                  )}
                </div>

                {/* Tags */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, endpointTags: !prev.endpointTags }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.endpointTags ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Tags ({(formData.tags || []).length})</span>
                  </button>
                  {expandedSections.endpointTags && (
                    <div className="pl-6 mb-2 space-y-1">
                      {(formData.tags || []).map((tag: string, index: number) => (
                        <div key={index} className="flex gap-2 items-center">
                          <input
                            type="text"
                            value={tag}
                            onChange={(e) => {
                              const newTags = [...(formData.tags || [])];
                              newTags[index] = e.target.value;
                              updateField("tags", newTags);
                            }}
                            className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            placeholder="Tag name..."
                          />
                          <button
                            onClick={() => {
                              const newTags = [...(formData.tags || [])];
                              newTags.splice(index, 1);
                              updateField("tags", newTags);
                            }}
                            className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newTags = [...(formData.tags || []), ""];
                          updateField("tags", newTags);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Tag
                      </button>
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Tags for API documentation (Swagger/OpenAPI)
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Implementation Steps
                  </label>
                  <div className="space-y-2">
                    {(formData.implementationSteps || []).map((step: string, index: number) => (
                      <div key={index} className="flex gap-2">
                        <span className="px-2 py-2 text-sm text-[var(--primaryText)] opacity-70">
                          {index + 1}.
                        </span>
                        <input
                          type="text"
                          value={step}
                          onChange={(e) => {
                            const newSteps = [...(formData.implementationSteps || [])];
                            newSteps[index] = e.target.value;
                            updateField("implementationSteps", newSteps);
                          }}
                          className="flex-1 px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                        />
                        <button
                          onClick={() => removeArrayItem("implementationSteps", index)}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addArrayItem("implementationSteps", "")}
                      className="flex items-center gap-2 px-3 py-2 border border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)]"
                    >
                      <Plus className="w-4 h-4" />
                      Add Step
                    </button>
                  </div>
                </div>
              </>
            )}

            {entityType === "function" && (
              <>
                {/* Function ID (read-only) */}
                {entityId && (
                  <div>
                    <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                      Function ID
                    </label>
                    <input
                      type="text"
                      value={formData.id || ""}
                      readOnly
                      className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)] text-[var(--primaryText)] opacity-60 cursor-not-allowed"
                    />
                    <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                      Unique identifier for this function
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Function Name *
                  </label>
                  <input
                    type="text"
                    value={formData.functionName || ""}
                    onChange={(e) => updateField("functionName", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--primaryText)] mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ""}
                    onChange={(e) => updateField("description", e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-[var(--primaryText)]">
                    <input
                      type="checkbox"
                      checked={formData.isAsync || false}
                      onChange={(e) => updateField("isAsync", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Async Function
                  </label>
                </div>

                {/* Output Configuration */}
                <div className="mb-3 p-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)]">
                  <label className="block text-xs font-medium text-[var(--primaryText)] mb-2">
                    Output Configuration
                  </label>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formData.output?.parameterName || "result"}
                        onChange={(e) => {
                          updateField("output", {
                            ...(formData.output || { parameterType: ParameterType.ANY, required: false }),
                            parameterName: e.target.value
                          });
                        }}
                        placeholder="Parameter Name"
                        className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs"
                      />
                      <select
                        value={formData.output?.parameterType || ParameterType.ANY}
                        onChange={(e) => {
                          updateField("output", {
                            ...(formData.output || { parameterName: "result", required: false }),
                            parameterType: e.target.value as ParameterType
                          });
                        }}
                        className="px-2 py-1 border border-[var(--primaryBorder)] rounded-md bg-[var(--hoverBackground)] text-[var(--primaryText)] text-xs min-w-[100px]"
                      >
                        <option value={ParameterType.ANY}>Any</option>
                        <option value={ParameterType.STRING}>String</option>
                        <option value={ParameterType.NUMBER}>Number</option>
                        <option value={ParameterType.BOOLEAN}>Boolean</option>
                        <option value={ParameterType.OBJECT}>Object</option>
                        <option value={ParameterType.ARRAY}>Array</option>
                        <option value={ParameterType.DATE}>Date</option>
                        <option value={ParameterType.FILE}>File</option>
                      </select>
                      <label className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2">
                        <input
                          type="checkbox"
                          checked={formData.output?.required ?? false}
                          onChange={(e) => {
                            updateField("output", {
                              ...(formData.output || { parameterName: "result", parameterType: ParameterType.ANY }),
                              required: e.target.checked
                            });
                          }}
                          className="rounded border-[var(--primaryBorder)]"
                        />
                        Required
                      </label>
                    </div>
                  </div>
                </div>

                {/* Input Parameters */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, functionParams: !prev.functionParams }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.functionParams ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Input Parameters ({(formData.inputParameters || []).length})</span>
                  </button>
                  {expandedSections.functionParams && (
                    <div className="pl-4 space-y-2 mb-2">
                      {(formData.inputParameters || []).map((param: ParametersInterface, paramIndex: number) => (
                        <div key={paramIndex} className="p-2 border border-[var(--primaryBorder)] rounded bg-[var(--hoverBackground)]">
                          <div className="flex gap-2 mb-2">
                            <input
                              type="text"
                              value={param.parameterName || ""}
                              onChange={(e) => {
                                const newParams = [...(formData.inputParameters || [])];
                                newParams[paramIndex] = { ...newParams[paramIndex], parameterName: e.target.value };
                                updateField("inputParameters", newParams);
                              }}
                              placeholder="Parameter Name"
                              className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            />
                            <select
                              value={param.parameterType || ParameterType.ANY}
                              onChange={(e) => {
                                const newParams = [...(formData.inputParameters || [])];
                                newParams[paramIndex] = { ...newParams[paramIndex], parameterType: e.target.value as ParameterType };
                                updateField("inputParameters", newParams);
                              }}
                              className="px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs min-w-[100px]"
                            >
                              <option value={ParameterType.ANY}>Any</option>
                              <option value={ParameterType.STRING}>String</option>
                              <option value={ParameterType.NUMBER}>Number</option>
                              <option value={ParameterType.BOOLEAN}>Boolean</option>
                              <option value={ParameterType.OBJECT}>Object</option>
                              <option value={ParameterType.ARRAY}>Array</option>
                              <option value={ParameterType.DATE}>Date</option>
                              <option value={ParameterType.FILE}>File</option>
                            </select>
                            <label className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2">
                              <input
                                type="checkbox"
                                checked={param.required ?? false}
                                onChange={(e) => {
                                  const newParams = [...(formData.inputParameters || [])];
                                  newParams[paramIndex] = { ...newParams[paramIndex], required: e.target.checked };
                                  updateField("inputParameters", newParams);
                                }}
                                className="rounded border-[var(--primaryBorder)]"
                              />
                              Required
                            </label>
                            <button
                              onClick={() => {
                                const newParams = [...(formData.inputParameters || [])];
                                newParams.splice(paramIndex, 1);
                                updateField("inputParameters", newParams);
                              }}
                              className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={param.description || ""}
                            onChange={(e) => {
                              const newParams = [...(formData.inputParameters || [])];
                              newParams[paramIndex] = { ...newParams[paramIndex], description: e.target.value };
                              updateField("inputParameters", newParams);
                            }}
                            placeholder="Description (optional)"
                            className="w-full px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs mt-1"
                          />
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newParams = [...(formData.inputParameters || []), {
                            parameterName: "",
                            parameterType: ParameterType.ANY,
                            required: false
                          }];
                          updateField("inputParameters", newParams);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Parameter
                      </button>
                    </div>
                  )}
                </div>

                {/* Attachment Types */}
                <div className="mb-3">
                  <label className="block text-xs font-medium text-[var(--primaryText)] mb-2">
                    Attachment Types
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(FunctionAttachmentType).map((type) => (
                      <label key={type} className="flex items-center gap-1 text-xs text-[var(--primaryText)] px-2 py-1 border border-[var(--primaryBorder)] rounded cursor-pointer hover:bg-[var(--hoverBackground)]">
                        <input
                          type="checkbox"
                          checked={(formData.attachmentTypes || []).includes(type)}
                          onChange={(e) => {
                            const currentTypes = formData.attachmentTypes || [];
                            const newTypes = e.target.checked
                              ? [...currentTypes, type]
                              : currentTypes.filter((t: string) => t !== type);
                            updateField("attachmentTypes", newTypes);
                          }}
                          className="rounded border-[var(--primaryBorder)]"
                        />
                        {type}
                      </label>
                    ))}
                  </div>
                </div>

                {/* SDK Used */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, functionSdk: !prev.functionSdk }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.functionSdk ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>SDK Used ({(formData.sdkUsed || []).length})</span>
                  </button>
                  {expandedSections.functionSdk && (
                    <div className="pl-4 space-y-1 mb-2">
                      {(formData.sdkUsed || []).map((sdk: string, sdkIndex: number) => (
                        <div key={sdkIndex} className="flex gap-2 items-center">
                          <input
                            type="text"
                            value={sdk}
                            onChange={(e) => {
                              const newSdks = [...(formData.sdkUsed || [])];
                              newSdks[sdkIndex] = e.target.value;
                              updateField("sdkUsed", newSdks);
                            }}
                            className="flex-1 px-2 py-1 border border-[var(--primaryBorder)] rounded bg-[var(--primaryBackground)] text-[var(--primaryText)] text-xs"
                            placeholder="SDK name..."
                          />
                          <button
                            onClick={() => {
                              const newSdks = [...(formData.sdkUsed || [])];
                              newSdks.splice(sdkIndex, 1);
                              updateField("sdkUsed", newSdks);
                            }}
                            className="p-1 text-red-500 hover:bg-red-500/10 rounded transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => {
                          const newSdks = [...(formData.sdkUsed || []), ""];
                          updateField("sdkUsed", newSdks);
                        }}
                        className="flex items-center gap-1 text-xs text-blue-500 hover:text-blue-400 px-2 py-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add SDK
                      </button>
                    </div>
                  )}
                </div>

                {/* Services Needed */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, functionServices: !prev.functionServices }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.functionServices ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Services Needed ({(formData.servicesNeeded || []).length})</span>
                  </button>
                  {expandedSections.functionServices && (
                    <div className="pl-4 mb-2">
                      <EntitySelector
                        entityType="service"
                        options={entityOptions.services}
                        value={formData.servicesNeeded || []}
                        onChange={(value) => updateField("servicesNeeded", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select services..."
                        searchable={true}
                        size="sm"
                      />
                    </div>
                  )}
                </div>

                {/* External Functions Needed */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, functionExternal: !prev.functionExternal }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.functionExternal ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>External Functions Needed ({(formData.externalFunctionsNeeded || []).length})</span>
                  </button>
                  {expandedSections.functionExternal && (
                    <div className="pl-4 mb-2">
                      <EntitySelector
                        entityType="function"
                        options={entityOptions.functions.filter(f => f.id !== entityId)}
                        value={formData.externalFunctionsNeeded || []}
                        onChange={(value) => updateField("externalFunctionsNeeded", Array.isArray(value) ? value : [value])}
                        multiple={true}
                        placeholder="Select external functions..."
                        searchable={true}
                        size="sm"
                      />
                      <p className="text-xs text-[var(--primaryText)] opacity-60 mt-1">
                        Select existing functions that this function depends on
                      </p>
                    </div>
                  )}
                </div>

                {/* Implementation Steps */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSections(prev => ({ ...prev, functionSteps: !prev.functionSteps }))}
                    className="flex items-center gap-2 w-full text-sm font-medium text-[var(--primaryText)] mb-2 hover:opacity-80 transition"
                  >
                    {expandedSections.functionSteps ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span>Implementation Steps ({(formData.implementationSteps || []).length})</span>
                  </button>
                  {expandedSections.functionSteps && (
                    <div className="pl-4 space-y-2">
                      {(formData.implementationSteps || []).map((step: string, index: number) => (
                        <div key={index} className="flex gap-2">
                          <span className="px-2 py-2 text-sm text-[var(--primaryText)] opacity-70">
                            {index + 1}.
                          </span>
                          <input
                            type="text"
                            value={step}
                            onChange={(e) => {
                              const newSteps = [...(formData.implementationSteps || [])];
                              newSteps[index] = e.target.value;
                              updateField("implementationSteps", newSteps);
                            }}
                            className="flex-1 px-3 py-2 border border-[var(--primaryBorder)] rounded-md bg-[var(--primaryBackground)] text-[var(--primaryText)]"
                          />
                          <button
                            onClick={() => removeArrayItem("implementationSteps", index)}
                            className="p-2 text-red-500 hover:bg-red-500/10 rounded"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => addArrayItem("implementationSteps", "")}
                        className="flex items-center gap-2 px-3 py-2 border border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)]"
                      >
                        <Plus className="w-4 h-4" />
                        Add Step
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[var(--primaryBorder)] flex gap-2">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            {entityId && (
              <button
                onClick={handleDelete}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 border border-[var(--primaryBorder)] rounded-md text-[var(--primaryText)] hover:bg-[var(--hoverBackground)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

