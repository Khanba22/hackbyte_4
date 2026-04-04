"use client";
import React, { useState, useMemo } from "react";
import { X, Link2, Database, Code, Shield, Globe, Settings } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useSystemState, useEndpointOperations, useServiceOperations, useMiddlewareOperations } from "@/hooks/useStateManagement";
import { SystemState } from "@/interfaces/stateManagement/StateManagerInterfaces";
import { EntityColors } from "@/constants/backend/entityColors";

interface BackendQueryPanelProps {
  open: boolean;
  onClose: () => void;
  selectedNodeId?: string;
  selectedNodeType?: "service" | "middleware" | "endpoint";
}

export default function BackendQueryPanel({
  open,
  onClose,
  selectedNodeId,
  selectedNodeType,
}: BackendQueryPanelProps) {
  const { colors } = useTheme();
  const { systemState } = useSystemState();
  const { attachMiddleware, detachMiddleware, updateEndpoint } = useEndpointOperations();
  const { updateService } = useServiceOperations();
  const { updateMiddleware } = useMiddlewareOperations();
  const [activeTab, setActiveTab] = useState<"connections" | "data">("connections");

  const selectedNode = useMemo(() => {
    if (!selectedNodeId || !selectedNodeType) return null;
    switch (selectedNodeType) {
      case "service":
        return systemState.services.find((svc) => svc.id === selectedNodeId) ?? null;
      case "middleware":
        return systemState.middlewares.find((mw) => mw.id === selectedNodeId) ?? null;
      case "endpoint":
        return systemState.endpoints.find((ep) => ep.id === selectedNodeId) ?? null;
      default:
        return null;
    }
  }, [selectedNodeId, selectedNodeType, systemState]);

  const selectedEndpoint = selectedNodeType === "endpoint"
    ? systemState.endpoints.find((ep) => ep.id === selectedNodeId) ?? null
    : null;

  const requirements = useMemo(() => {
    if (!selectedNodeId || !selectedNodeType) {
      return {
        modelsRequired: [],
        middlewaresRequired: [],
        servicesRequired: [],
      };
    }

    if (selectedNodeType === "endpoint") {
      const endpoint = systemState.endpoints.find((ep) => ep.id === selectedNodeId);
      return {
        modelsRequired: endpoint?.modelsRequired || [],
        middlewaresRequired: endpoint?.middlewareIds || [],
        servicesRequired: endpoint?.servicesRequired || [],
      };
    }

    if (selectedNodeType === "service") {
      const service = systemState.services.find((svc) => svc.id === selectedNodeId);
      return {
        modelsRequired: service?.dependencies?.models || [],
        middlewaresRequired: [],
        servicesRequired: service?.servicesRequired || service?.dependencies?.services || [],
      };
    }

    return {
      modelsRequired: [],
      middlewaresRequired: [],
      servicesRequired: [],
    };
  }, [selectedNodeId, selectedNodeType, systemState]);

  const handleAttachMiddleware = React.useCallback((middlewareId: string) => {
    if (selectedEndpoint) {
      attachMiddleware(selectedEndpoint.id, middlewareId);
    }
  }, [attachMiddleware, selectedEndpoint]);

  const handleDetachMiddleware = React.useCallback((middlewareId: string) => {
    if (selectedEndpoint) {
      detachMiddleware(selectedEndpoint, middlewareId);
    }
  }, [detachMiddleware, selectedEndpoint]);

  if (!open) return null;

  const handleSaveData = React.useCallback(async (updated: any) => {
    if (!selectedNodeId || !selectedNodeType) return;
    switch (selectedNodeType) {
      case "service":
        await updateService(selectedNodeId, updated);
        break;
      case "middleware":
        await updateMiddleware(selectedNodeId, updated);
        break;
      case "endpoint":
        await updateEndpoint(selectedNodeId, updated);
        break;
    }
  }, [selectedNodeId, selectedNodeType, updateService, updateMiddleware, updateEndpoint]);

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 h-96 z-30 transition-transform duration-300 ${open ? "translate-y-0" : "translate-y-full"
        }`}
      style={{ backgroundColor: colors.background?.dark || "var(--primaryBackground)" }}
    >
      <div className="h-full flex flex-col border-t shadow-xl" style={{ borderColor: colors.border }}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: colors.border }}>
          <div className="flex items-center gap-3">
            <Settings size={20} style={{ color: colors.text.primary }} />
            <h3 className="font-semibold text-lg" style={{ color: colors.text.primary }}>
              {selectedNode ? `${selectedNodeType?.toUpperCase()}: ${getNodeName(selectedNode, selectedNodeType!)}` : "Query Panel"}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("connections")}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === "connections" ? "font-semibold" : "opacity-70"
                }`}
              style={{
                backgroundColor: activeTab === "connections" ? `${colors.primary}20` : "transparent",
                color: activeTab === "connections" ? colors.primary : colors.text.primary,
                border: `1px solid ${activeTab === "connections" ? colors.primary : colors.border}`,
              }}
            >
              <Link2 size={14} className="inline mr-1" />
              Connections
            </button>
            <button
              onClick={() => setActiveTab("data")}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === "data" ? "font-semibold" : "opacity-70"
                }`}
              style={{
                backgroundColor: activeTab === "data" ? `${colors.primary}20` : "transparent",
                color: activeTab === "data" ? colors.primary : colors.text.primary,
                border: `1px solid ${activeTab === "data" ? colors.primary : colors.border}`,
              }}
            >
              <Settings size={14} className="inline mr-1" />
              Data
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:opacity-80 transition"
              style={{ color: colors.text.secondary }}
              aria-label="Close panel"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {!selectedNode ? (
            <div className="text-center py-8" style={{ color: colors.text.secondary }}>
              Select a node to view and edit its connections and data
            </div>
          ) : activeTab === "connections" ? (
            <ConnectionsTab
              nodeType={selectedNodeType!}
              nodeId={selectedNodeId!}
              requirements={requirements}
              systemState={systemState}
              onAttachMiddleware={selectedNodeType === "endpoint" ? handleAttachMiddleware : undefined}
              onDetachMiddleware={selectedNodeType === "endpoint" ? handleDetachMiddleware : undefined}
            />
          ) : (
            <DataTab
              nodeType={selectedNodeType!}
              node={selectedNode}
              onSave={handleSaveData}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ConnectionsTab({
  nodeType,
  nodeId,
  requirements,
  systemState,
  onAttachMiddleware,
  onDetachMiddleware,
}: {
  nodeType: "service" | "middleware" | "endpoint";
  nodeId: string;
  requirements: {
    modelsRequired: string[];
    middlewaresRequired: string[];
    servicesRequired: string[];
  };
  systemState: SystemState;
  onAttachMiddleware?: (middlewareId: string) => void;
  onDetachMiddleware?: (middlewareId: string) => void;
}) {
  const { colors } = useTheme();

  return (
    <div className="space-y-4">
      {/* Models Required */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Database size={16} style={{ color: colors.primary }} />
          <h4 className="font-semibold" style={{ color: colors.text.primary }}>
            Models Required
          </h4>
        </div>
        <div className="flex flex-wrap gap-2">
          {requirements.modelsRequired.length > 0 ? (
            requirements.modelsRequired.map((modelId) => {
              const model = systemState.models.find((m) => m.id === modelId.toLowerCase());
              return (
                <div
                  key={modelId}
                  className="px-3 py-1.5 rounded-md border flex items-center gap-2"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background?.light || "var(--hoverBackground)",
                    color: colors.text.primary,
                  }}
                >
                  <Database size={14} />
                  <span>{model?.name || modelId}</span>
                </div>
              );
            })
          ) : (
            <span className="text-sm opacity-70" style={{ color: colors.text.secondary }}>
              No models required
            </span>
          )}
        </div>
      </div>

      {/* Middlewares Required */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Shield size={16} style={{ color: EntityColors.middleware }} />
          <h4 className="font-semibold" style={{ color: colors.text.primary }}>
            Middlewares Required
          </h4>
        </div>
        <div className="flex flex-wrap gap-2">
          {requirements.middlewaresRequired.length > 0 ? (
            requirements.middlewaresRequired.map((middlewareId) => {
              const middleware = systemState.middlewares.find((mw) => mw.id === middlewareId);
              return (
                <div
                  key={middlewareId}
                  className="px-3 py-1.5 rounded-md border flex items-center gap-2"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background?.light || "var(--hoverBackground)",
                    color: colors.text.primary,
                  }}
                >
                  <Shield size={14} />
                  <span>{middleware?.middlewareName || middlewareId}</span>
                  {nodeType === "endpoint" && onDetachMiddleware && (
                    <button
                      onClick={() => onDetachMiddleware(middlewareId)}
                      className="ml-2 text-xs opacity-70 hover:opacity-100"
                      style={{ color: colors.text.secondary }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <span className="text-sm opacity-70" style={{ color: colors.text.secondary }}>
              No middlewares required
            </span>
          )}
        </div>
        {nodeType === "endpoint" && onAttachMiddleware && (
          <div className="mt-2">
            <select
              onChange={(e) => {
                if (e.target.value) {
                  onAttachMiddleware(e.target.value);
                  e.target.value = "";
                }
              }}
              className="text-sm px-3 py-1.5 rounded-md border"
              style={{
                borderColor: colors.border,
                backgroundColor: colors.background?.light || "var(--hoverBackground)",
                color: colors.text.primary,
              }}
            >
              <option value="">Add Middleware...</option>
              {systemState.middlewares
                .filter((m) => !requirements.middlewaresRequired.includes(m.id))
                .map((middleware) => (
                  <option key={middleware.id} value={middleware.id}>
                    {middleware.middlewareName}
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>

      {/* Services Required */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Code size={16} style={{ color: "#3b82f6" }} />
          <h4 className="font-semibold" style={{ color: colors.text.primary }}>
            Services Required
          </h4>
        </div>
        <div className="flex flex-wrap gap-2">
          {requirements.servicesRequired.length > 0 ? (
            requirements.servicesRequired.map((serviceId) => {
              const service = systemState.services.find((svc) => svc.id === serviceId);
              return (
                <div
                  key={serviceId}
                  className="px-3 py-1.5 rounded-md border flex items-center gap-2"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background?.light || "var(--hoverBackground)",
                    color: colors.text.primary,
                  }}
                >
                  <Code size={14} />
                  <span>{service?.serviceName || serviceId}</span>
                </div>
              );
            })
          ) : (
            <span className="text-sm opacity-70" style={{ color: colors.text.secondary }}>
              No services required
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function DataTab({
  nodeType,
  node,
  onSave,
}: {
  nodeType: "service" | "middleware" | "endpoint";
  node: any;
  onSave: (updated: any) => Promise<void>;
}) {
  const { colors } = useTheme();
  const [localData, setLocalData] = useState(JSON.stringify(node, null, 2));

  const handleSave = async () => {
    try {
      const parsed = JSON.parse(localData);
      await onSave(parsed);
    } catch (error) {
      console.error("Invalid JSON:", error);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-semibold mb-2" style={{ color: colors.text.primary }}>
          Edit {nodeType.toUpperCase()} Data
        </h4>
        <textarea
          value={localData}
          onChange={(e) => setLocalData(e.target.value)}
          className="w-full h-64 p-3 rounded-md border font-mono text-sm"
          style={{
            borderColor: colors.border,
            backgroundColor: colors.background?.dark || "var(--primaryBackground)",
            color: colors.text.primary,
          }}
        />
        <button
          onClick={handleSave}
          className="mt-2 px-4 py-2 rounded-md text-sm font-medium transition-colors"
          style={{
            backgroundColor: colors.primary,
            color: "white",
          }}
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}

function getNodeName(node: any, nodeType: string): string {
  switch (nodeType) {
    case "service":
      return node.serviceName || "Unknown Service";
    case "middleware":
      return node.middlewareName || "Unknown Middleware";
    case "endpoint":
      return node.name || "Unknown Endpoint";
    default:
      return "Unknown";
  }
}

