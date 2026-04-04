"use client";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Handle, Position } from "@xyflow/react";
import { Expand, Shrink, Split, ChevronDown, ChevronRight, Lock, Unlock, Shield, Edit } from "lucide-react";
import { RouteGroupNodeDataInterface } from "@/interfaces/uiNodeInterfaces/RouteGroupNodeInterface";
import { HttpMethod } from "@/interfaces/entities/entity_blueprints/EndPointInterface";
import { getEntityColors, getEntityColor } from "@/constants/backend/backendEntityColors";
import { EntityColors } from "@/constants/backend/entityColors";
import { getEndpointVisualConfig } from "@/constants/backend/backendEntityColors";
import { useFlow } from "@/context/FlowContext";

interface CustomNodeProps {
  id: string;
  data: RouteGroupNodeDataInterface;
}

const BackendRouteGroupNodeComponent: React.FC<CustomNodeProps> = ({ id, data }) => {
  const { metaData } = useFlow();
  const routeGroup = data.routeGroup;
  const isExpanded = (data.isExpanded ?? routeGroup.ui?.isExpanded) ?? true;
  const endpoints = data.endpoints || [];

  // Memoize expensive calculations
  const themeColor = useMemo(() => getEntityColor("routeGroup"), []);
  const colors = useMemo(() => getEntityColors("routeGroup"), []);

  // Group endpoints by method for display
  const endpointsByMethod = useMemo(() => {
    const grouped: Record<string, typeof endpoints> = {};
    endpoints.forEach(ep => {
      if (!grouped[ep.method]) {
        grouped[ep.method] = [];
      }
      grouped[ep.method].push(ep);
    });
    return grouped;
  }, [endpoints]);

  // Handler to toggle expansion state
  const handleToggleExpand = useCallback(() => {
    const setExpanded = (data as any).setModelNodeExpanded;
    if (typeof setExpanded === 'function') {
      setExpanded(id, !isExpanded);
    }
  }, [id, isExpanded, data]);

  // Get method color
  const getMethodColor = useCallback((method: HttpMethod) => {
    const config = getEndpointVisualConfig(method);
    return config.color;
  }, []);

  // Get method icon
  const getMethodIcon = useCallback((method: HttpMethod) => {
    const config = getEndpointVisualConfig(method);
    return config.icon;
  }, []);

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

      {/* Additional handles for each endpoint ID - allows edges to connect to specific endpoints */}
      {/* These handles overlap the main handles but are endpoint-specific for proper edge routing */}
      {routeGroup.endpointIds.map((endpointId) => {
        // Model target handle (top center area, overlapping main model handle)
        // Handle ID format: route-group-{routeGroupId}-{endpointId}-model-target
        const modelHandleId = `${id}-${endpointId}-model-target`;
        // Middleware target handle (top right area, overlapping main middleware handle)
        const middlewareHandleId = `${id}-${endpointId}-middleware-target`;
        // Service target handle (top left area, overlapping main service handle)
        const serviceHandleId = `${id}-${endpointId}-service-target`;

        return (
          <React.Fragment key={endpointId}>
            {/* Model handle - positioned at top center (50%) */}
            <Handle
              type="target"
              position={Position.Top}
              id={modelHandleId}
              title={`Connect Model to ${endpointId}`}
              style={{
                background: EntityColors.databaseModel,
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                border: "3px solid white",
                top: "-7px",
                left: "50%",
                marginLeft: "-7px",
                zIndex: 11, // Higher z-index to be on top
                boxShadow: `0 2px 4px ${EntityColors.databaseModel}60, 0 0 0 2px ${EntityColors.databaseModel}20`,
                opacity: 0.8,
              }}
            />
            {/* Middleware handle - positioned at top right (75%) */}
            <Handle
              type="target"
              position={Position.Top}
              id={middlewareHandleId}
              title={`Connect Middleware to ${endpointId}`}
              style={{
                background: EntityColors.middleware,
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                border: "3px solid white",
                top: "-7px",
                left: "75%",
                marginLeft: "-7px",
                zIndex: 11, // Higher z-index to be on top
                boxShadow: `0 2px 4px ${EntityColors.middleware}60, 0 0 0 2px ${EntityColors.middleware}20`,
                opacity: 0.8,
              }}
            />
            {/* Service handle - positioned at top left (25%) */}
            <Handle
              type="target"
              position={Position.Top}
              id={serviceHandleId}
              title={`Connect Service to ${endpointId}`}
              style={{
                background: EntityColors.service,
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                border: "3px solid white",
                top: "-7px",
                left: "25%",
                marginLeft: "-7px",
                zIndex: 11, // Higher z-index to be on top
                boxShadow: `0 2px 4px ${EntityColors.service}60, 0 0 0 2px ${EntityColors.service}20`,
                opacity: 0.8,
              }}
            />
          </React.Fragment>
        );
      })}

      {isExpanded ? (
        <>
          {/* Header */}
          <div
            className="p-3 text-white rounded-t-2xl w-full relative overflow-hidden"
            style={{ backgroundColor: themeColor }}
          >
            {/* Radial gradient overlay */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                background: `radial-gradient(circle at top right, ${colors.secondary}, transparent 70%)`,
              }}
            />

            {/* Top Row: Route path and action buttons */}
            <div className="flex items-center justify-between mb-2 relative z-10">
              <div className="flex items-center gap-2">
                <span className="text-xs bg-white/20 px-2 py-1 rounded font-bold">
                  ROUTE GROUP
                </span>
                <span className="text-xs text-white/80 font-medium">
                  {endpoints.length} endpoint{endpoints.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {data.onUnmerge && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      data.onUnmerge?.(routeGroup.id);
                    }}
                    className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/20"
                    style={{ backgroundColor: `${themeColor}90` }}
                    aria-label="Unmerge Route"
                    title="Unmerge route group into individual endpoints"
                  >
                    <Split size={14} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleExpand();
                  }}
                  className="p-1 rounded-full transition-colors duration-200 w-fit hover:bg-white/30"
                  style={{ backgroundColor: `${themeColor}90` }}
                  aria-label={isExpanded ? "Collapse" : "Expand"}
                  title={isExpanded ? "Collapse" : "Expand"}
                >
                  {isExpanded ? <Shrink size={14} /> : <Expand size={14} />}
                </button>
              </div>
            </div>

            {/* Bottom Row: Route path and depth indicator */}
            <div className="flex items-center gap-2 relative z-10">
              <div className="text-white text-sm font-semibold px-1 py-0.5 truncate flex-1 font-mono">
                {routeGroup.path}
              </div>
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded">
                Depth {routeGroup.mergeDepth}
              </span>
            </div>
          </div>

          {/* Body */}
          <div className="p-3" style={{ backgroundColor: colors.background }}>
            {/* Endpoints grouped by method */}
            <div className="space-y-3">
              {Object.entries(endpointsByMethod).map(([method, methodEndpoints]) => {
                const methodColor = getMethodColor(method as HttpMethod);
                const MethodIcon = getMethodIcon(method as HttpMethod);

                return (
                  <div key={method} className="border rounded-lg p-2" style={{ borderColor: methodColor }}>
                    <div className="flex items-center gap-2 mb-2">
                      {React.createElement(MethodIcon, { size: 14, className: "drop-shadow-sm" })}
                      <span className="text-xs font-bold" style={{ color: methodColor }}>
                        {method}
                      </span>
                      <span className="text-xs text-[var(--primaryText)] opacity-60">
                        ({methodEndpoints.length})
                      </span>
                    </div>
                    <div className="space-y-1 pl-4">
                      {methodEndpoints.map((endpoint) => (
                        <div
                          key={endpoint.id}
                          className="text-xs text-[var(--primaryText)] flex items-center gap-2"
                        >
                          <span className="truncate flex-1">{endpoint.name || "Unnamed"}</span>
                          {endpoint.requiresAuth && (
                            <span title="Requires Authentication">
                              <Lock size={10} className="text-[var(--primaryText)] opacity-60" />
                            </span>
                          )}
                          {metaData.rbac?.enabled && endpoint.access && endpoint.access.length > 0 && (
                            <span title={`Restricted to: ${endpoint.access.join(', ')}`} className="flex items-center gap-0.5">
                              <Shield size={10} className="text-purple-500" />
                            </span>
                          )}
                          {!endpoint.enabled && (
                            <span className="text-[10px] px-1 py-0.5 bg-red-500/20 text-red-600 rounded">
                              Disabled
                            </span>
                          )}
                          {data.onEdit && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                data.onEdit?.(endpoint.id);
                              }}
                              className="p-0.5 rounded hover:bg-[var(--hoverBackground)] transition-colors"
                              title="Edit endpoint"
                            >
                              <Edit size={10} className="text-[var(--primaryText)] opacity-60" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        // Collapsed view
        <div
          className="relative inline-flex flex-col items-start px-3 py-2.5 rounded-xl overflow-visible cursor-pointer select-none min-w-[180px] transition-all duration-300 ease-out hover:scale-[1.02] border-2 shadow-md"
          onClick={handleToggleExpand}
          aria-label="Expand route group"
          style={{
            backgroundColor: themeColor,
            borderColor: colors.dark,
            boxShadow: `0 4px 6px ${colors.primary}40, 0 2px 4px ${colors.primary}20`,
          }}
        >
          {/* Top row: Route group badge and endpoint count */}
          <div className="flex items-center justify-between w-full mb-1.5">
            <div className="flex items-center gap-2">
              <span className="text-white text-xs font-bold px-2 py-0.5 bg-white/25 rounded-md">
                ROUTE GROUP
              </span>
              <span className="text-white/80 text-xs">
                {endpoints.length} endpoint{endpoints.length !== 1 ? 's' : ''}
              </span>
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

          {/* Route path and depth */}
          <div className="flex items-center gap-2 mb-1.5 w-full">
            <div className="text-white text-sm font-semibold truncate flex-1 font-mono">
              {routeGroup.path}
            </div>
            <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded text-white/90">
              D{routeGroup.mergeDepth}
            </span>
          </div>

          {/* Method badges */}
          <div className="flex items-center gap-1 flex-wrap text-white/70 text-[10px] mt-1">
            {Object.keys(endpointsByMethod).map((method) => {
              const methodColor = getMethodColor(method as HttpMethod);
              return (
                <span
                  key={method}
                  className="px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: `${methodColor}40` }}
                >
                  {method}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export default React.memo(BackendRouteGroupNodeComponent, (prevProps, nextProps) => {
  const prevRouteGroup = prevProps.data.routeGroup;
  const nextRouteGroup = nextProps.data.routeGroup;

  const prevExpanded = prevProps.data.isExpanded ?? prevRouteGroup.ui?.isExpanded;
  const nextExpanded = nextProps.data.isExpanded ?? nextRouteGroup.ui?.isExpanded;

  if (prevProps.id !== nextProps.id) return false;
  if (prevExpanded !== nextExpanded) return false;
  if (prevRouteGroup !== nextRouteGroup) {
    if (
      prevRouteGroup.id !== nextRouteGroup.id ||
      prevRouteGroup.path !== nextRouteGroup.path ||
      prevRouteGroup.endpointIds.length !== nextRouteGroup.endpointIds.length ||
      prevRouteGroup.endpointIds.some((id, i) => id !== nextRouteGroup.endpointIds[i])
    ) {
      return false;
    }
  }

  if (prevProps.data.endpoints.length !== nextProps.data.endpoints.length) return false;

  return true;
});

