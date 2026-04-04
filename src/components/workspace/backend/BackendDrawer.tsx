"use client";
import React, { useState, useMemo } from "react";
import { type Node } from "@xyflow/react";
import { X, Database, Code, Filter, Search, Shield, Globe } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { BackendViewData, BackendFunction } from "@/data/backendViewData";
import { getFunctionsForModel } from "@/utils/backend/backendViewLayout";
import { BackendEntitiesData } from "@/data/backendEntitiesData";
import { EntityColors } from "@/constants/backend/entityColors";

type BackendDrawerProps = {
  backendData: BackendViewData | null;
  backendEntitiesData?: BackendEntitiesData | null;
  onModelClick: (modelId: string) => void;
  onFunctionClick: (functionId: string) => void;
  onMiddlewareClick?: (middlewareId: string) => void;
  onServiceClick?: (serviceId: string) => void;
  onEndpointClick?: (endpointId: string) => void;
  open: boolean;
  onClose: () => void;
};

type DrawerItem = {
  id: string;
  name: string;
  type: "model" | "function" | "middleware" | "service" | "endpoint";
  icon: React.ReactNode;
  description?: string;
  searchableText?: string; // All searchable content
};

type FilterType = "all" | "model" | "function" | "middleware" | "service" | "endpoint";

function BackendDrawer({
  backendData,
  backendEntitiesData,
  onModelClick,
  onFunctionClick,
  onMiddlewareClick,
  onServiceClick,
  onEndpointClick,
  open,
  onClose,
}: BackendDrawerProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const { colors } = useTheme();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  // Helper function to calculate the length of the Longest Common Subsequence
  const calculateLCSLength = (str1: string, str2: string): number => {
    const m = str1.length;
    const n = str2.length;
    const dp: number[][] = Array(m + 1)
      .fill(0)
      .map(() => Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    return dp[m][n];
  };

  /**
   * Build searchable text from function metadata
   */
  const buildFunctionSearchableText = (func: BackendFunction, modelName: string): string => {
    const parts: string[] = [
      func.name,
      func.method,
      func.description,
      modelName,
      ...(func.services || []),
      ...(func.sdkUsed || []),
      ...(func.middlewareUsed?.map(m => m.name) || []),
      ...(func.externalFunctions?.map(f => f.name) || []),
    ];
    return parts.join(" ").toLowerCase();
  };


  // Build items list from backend data with searchable text
  const allItems: DrawerItem[] = useMemo(() => {
    const items: DrawerItem[] = [];
    const seenIds = new Set<string>(); // Track seen IDs to prevent duplicates

    // Add items from backendEntitiesData if available (prioritize this)
    if (backendEntitiesData) {
      // Add models
      backendEntitiesData.models.forEach((model) => {
        const itemId = `model-${model.id}`;
        if (seenIds.has(itemId)) return; // Skip if already added
        seenIds.add(itemId);

        const schemaFields = Object.keys(model.schema || {}).join(" ");
        // Count functions for this model from backendEntitiesData.functions (FunctionInterface[])
        const functionCount = backendEntitiesData?.functions 
          ? backendEntitiesData.functions.filter(f => f.modelsRequired?.includes(model.id)).length
          : 0;
        items.push({
          id: itemId,
          name: model.name,
          type: "model",
          icon: <Database size={16} />,
          description: `${functionCount} functions`,
          searchableText: `${model.name} ${model.id} schema ${schemaFields}`.toLowerCase(),
        });
      });

      // Add services
      backendEntitiesData.services.forEach((service) => {
        const itemId = `service-${service.id}`;
        if (seenIds.has(itemId)) return;
        seenIds.add(itemId);

        const deps = [
          ...(service.dependencies?.packages || []),
          ...(service.dependencies?.services || []),
        ].join(" ");
        items.push({
          id: itemId,
          name: service.serviceName,
          type: "service",
          icon: <Code size={16} />,
          description: service.description,
          searchableText: `${service.serviceName} ${service.description} ${deps}`.toLowerCase(),
        });
      });

      // Add middlewares
      backendEntitiesData.middlewares.forEach((middleware) => {
        const itemId = `middleware-${middleware.id}`;
        if (seenIds.has(itemId)) return;
        seenIds.add(itemId);

        const deps = (middleware.dependencies?.packages || []).join(" ");
        items.push({
          id: itemId,
          name: middleware.middlewareName,
          type: "middleware",
          icon: <Shield size={16} />,
          description: middleware.description,
          searchableText: `${middleware.middlewareName} ${middleware.description} ${middleware.middlewareType} ${deps}`.toLowerCase(),
        });
      });

      // Add endpoints
      backendEntitiesData.endpoints.forEach((endpoint) => {
        const itemId = `endpoint-${endpoint.id}`;
        if (seenIds.has(itemId)) return;
        seenIds.add(itemId);

        const tags = (endpoint.tags || []).join(" ");
        items.push({
          id: itemId,
          name: `${endpoint.method} ${endpoint.name}`,
          type: "endpoint",
          icon: <Globe size={16} />,
          description: endpoint.path,
          searchableText: `${endpoint.name} ${endpoint.method} ${endpoint.path} ${endpoint.description || ""} ${tags}`.toLowerCase(),
        });
      });

      // Add functions from separate functions array
      // Note: backendEntitiesData.functions is FunctionInterface[], not BackendFunction[]
      // FunctionInterface has functionName, not name, and doesn't have method
      if (backendEntitiesData.functions) {
        backendEntitiesData.functions.forEach((func) => {
          const itemId = `function-${func.id}`;
          if (seenIds.has(itemId)) return;
          seenIds.add(itemId);

          // Find model name from modelsRequired
          const modelName = func.modelsRequired && func.modelsRequired.length > 0
            ? backendEntitiesData.models.find(m => m.id === func.modelsRequired![0])?.name || ""
            : "";

          items.push({
            id: itemId,
            name: func.functionName,
            type: "function",
            icon: <Code size={16} />,
            description: modelName,
            searchableText: `${func.functionName} ${func.description} ${modelName}`.toLowerCase(),
          });
        });
      }
    }

    // Only add from backendData if backendEntitiesData is not available
    if (backendData && !backendEntitiesData) {
      // Add models (SCHEMA)
      backendData.models.forEach((model) => {
        const itemId = `model-${model.id}`;
        if (seenIds.has(itemId)) return;
        seenIds.add(itemId);

        const schemaFields = Object.keys(model.schema || {}).join(" ");
        // Count functions for this model from backendData.functions
        const functionCount = backendData.functions 
          ? getFunctionsForModel(model.id, backendData.functions).length 
          : 0;
        items.push({
          id: itemId,
          name: model.name,
          type: "model",
          icon: <Database size={16} />,
          description: `${functionCount} functions`,
          searchableText: `${model.name} ${model.id} schema ${schemaFields}`.toLowerCase(),
        });
      });

      // Add functions (CRUD) from separate functions array
      if (backendData.functions) {
        backendData.functions.forEach((func) => {
          const itemId = `function-${func.id}`;
          if (seenIds.has(itemId)) return;
          seenIds.add(itemId);

          // Find model name from modelsRequired
          const modelName = func.modelsRequired && func.modelsRequired.length > 0
            ? backendData.models.find(m => m.id === func.modelsRequired![0])?.name || ""
            : "";

          items.push({
            id: itemId,
            name: `${func.method} ${func.name}`,
            type: "function",
            icon: <Code size={16} />,
            description: modelName,
            searchableText: buildFunctionSearchableText(func, modelName),
          });
        });
      }

    }

    return items;
  }, [backendData, backendEntitiesData]);

  // Filter items based on type filter and search
  const filteredItems = useMemo(() => {
    let items = allItems;

    // Apply type filter
    if (activeFilter !== "all") {
      items = items.filter(item => {
        if (activeFilter === "model") return item.type === "model";
        if (activeFilter === "function") return item.type === "function";
        if (activeFilter === "middleware") return item.type === "middleware";
        if (activeFilter === "service") return item.type === "service";
        if (activeFilter === "endpoint") return item.type === "endpoint";
        return true;
      });
    }

    // Apply search filter
    const trimmedSearchTerm = searchTerm.trim();
    if (!trimmedSearchTerm) {
      return items;
    }

    const search = trimmedSearchTerm.toLowerCase();

    return items.filter((item) => {
      const itemName = item.name.trim().toLowerCase();
      const itemDescription = (item.description || "").trim().toLowerCase();
      const searchableText = (item.searchableText || "").toLowerCase();

      // Direct match in name, description, or searchable text
      if (
        itemName.includes(search) ||
        itemDescription.includes(search) ||
        searchableText.includes(search)
      ) {
        return true;
      }

      // LCS Check for fuzzy matching
      const lcsLength = calculateLCSLength(itemName, search);
      const minLCSLength = Math.ceil(search.length * 0.6);

      return lcsLength >= minLCSLength;
    });
  }, [allItems, activeFilter, searchTerm]);

  const clearFilters = () => {
    setSearchTerm("");
    setActiveFilter("all");
  };

  const hasActiveFilters = searchTerm.trim() !== "" || activeFilter !== "all";

  const handleItemClick = (item: DrawerItem) => {
    if (item.type === "model") {
      onModelClick(item.id.replace("model-", ""));
    } else if (item.type === "function") {
      onFunctionClick(item.id.replace("function-", ""));
    } else if (item.type === "middleware" && onMiddlewareClick) {
      onMiddlewareClick(item.id.replace("middleware-", ""));
    } else if (item.type === "service" && onServiceClick) {
      onServiceClick(item.id.replace("service-", ""));
    } else if (item.type === "endpoint" && onEndpointClick) {
      onEndpointClick(item.id.replace("endpoint-", ""));
    }
  };

  const getTypeColor = (type: DrawerItem["type"]) => {
    switch (type) {
      case "model":
        return colors.primary || EntityColors.databaseModel;
      case "function":
        return EntityColors.function;
      case "middleware":
        return EntityColors.middleware;
      case "service":
        return EntityColors.service;
      case "endpoint":
        return EntityColors.endpoint.GET;
      default:
        return colors.accent;
    }
  };

  return (
    <div
      className={`fixed top-0 ${open ? "right-0" : "-right-72"
        } w-72 h-screen z-20 transition-[right] duration-300`}
    >
      <div
        className={`h-full p-4 border shadow-xl backdrop-blur-md rounded bg-[var(--primaryBackground)]`}
        style={{ borderColor: colors.border }}
      >
        <div className="flex items-center justify-between mb-4">
          <span
            className={`font-semibold text-lg`}
            style={{ color: colors.text.primary }}
          >
            Backend Items
          </span>
          <button
            onClick={onClose}
            className={`hover:opacity-80 transition`}
            style={{ color: colors.text.secondary }}
            aria-label="Close drawer"
          >
            <X />
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mb-3">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: colors.text.secondary }}
          />
          <input
            type="text"
            onChange={handleSearchChange}
            value={searchTerm}
            placeholder="Search by name, service, SDK, middleware..."
            className={`w-full text-sm pl-9 pr-8 py-2 rounded-md border focus:outline-none focus:ring-2`}
            style={{
              borderColor: colors.border,
              color: colors.text.primary,
              backgroundColor: colors.background?.dark || "var(--primaryBackground)",
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className={`absolute right-0 top-1/2 -translate-y-1/2 mr-3 hover:opacity-80 transition`}
              style={{ color: colors.text.secondary }}
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2 mb-3 flex-wrap">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${activeFilter === "all" ? "font-semibold" : "opacity-70"
              }`}
            style={{
              borderColor: activeFilter === "all" ? colors.primary : colors.border,
              backgroundColor: activeFilter === "all"
                ? `${colors.primary}20`
                : colors.background?.light || "var(--hoverBackground)",
              color: activeFilter === "all" ? colors.primary : colors.text.primary,
            }}
          >
            <Filter size={12} />
            All
          </button>
          <button
            onClick={() => setActiveFilter("model")}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${activeFilter === "model" ? "font-semibold" : "opacity-70"
              }`}
            style={{
              borderColor: activeFilter === "model" ? colors.primary : colors.border,
              backgroundColor: activeFilter === "model"
                ? `${colors.primary}20`
                : colors.background?.light || "var(--hoverBackground)",
              color: activeFilter === "model" ? colors.primary : colors.text.primary,
            }}
          >
            <Database size={12} />
            Schema
          </button>
          <button
            onClick={() => setActiveFilter("function")}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${activeFilter === "function" ? "font-semibold" : "opacity-70"
              }`}
            style={{
              borderColor: activeFilter === "function" ? colors.primary : colors.border,
              backgroundColor: activeFilter === "function"
                ? `${colors.primary}20`
                : colors.background?.light || "var(--hoverBackground)",
              color: activeFilter === "function" ? colors.primary : colors.text.primary,
            }}
          >
            <Code size={12} />
            CRUD
          </button>
          {backendEntitiesData && (
            <>
              <button
                onClick={() => setActiveFilter("service")}
                className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${activeFilter === "service" ? "font-semibold" : "opacity-70"
                  }`}
                style={{
                  borderColor: activeFilter === "service" ? "#3b82f6" : colors.border,
                  backgroundColor: activeFilter === "service"
                    ? "#3b82f620"
                    : colors.background?.light || "var(--hoverBackground)",
                  color: activeFilter === "service" ? "#3b82f6" : colors.text.primary,
                }}
              >
                <Code size={12} />
                Service
              </button>
              <button
                onClick={() => setActiveFilter("middleware")}
                className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${activeFilter === "middleware" ? "font-semibold" : "opacity-70"
                  }`}
                style={{
                  borderColor: activeFilter === "middleware" ? EntityColors.middleware : colors.border,
                  backgroundColor: activeFilter === "middleware"
                    ? `${EntityColors.middleware}20`
                    : colors.background?.light || "var(--hoverBackground)",
                  color: activeFilter === "middleware" ? EntityColors.middleware : colors.text.primary,
                }}
              >
                <Shield size={12} />
                Middleware
              </button>
              <button
                onClick={() => setActiveFilter("endpoint")}
                className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 ${activeFilter === "endpoint" ? "font-semibold" : "opacity-70"
                  }`}
                style={{
                  borderColor: activeFilter === "endpoint" ? "#8b5cf6" : colors.border,
                  backgroundColor: activeFilter === "endpoint"
                    ? "#8b5cf620"
                    : colors.background?.light || "var(--hoverBackground)",
                  color: activeFilter === "endpoint" ? "#8b5cf6" : colors.text.primary,
                }}
              >
                <Globe size={12} />
                Endpoint
              </button>
            </>
          )}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className={`px-3 py-1.5 text-xs rounded-md border transition-colors flex items-center gap-1.5 opacity-70 hover:opacity-100`}
              style={{
                borderColor: colors.border,
                backgroundColor: colors.background?.light || "var(--hoverBackground)",
                color: colors.text.secondary,
              }}
              title="Clear all filters"
            >
              <X size={12} />
              Clear
            </button>
          )}
        </div>

        <ul className="space-y-2 overflow-y-auto h-[calc(100vh-200px)] pr-1">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <li key={item.id} title={item.name}>
                <button
                  className={`w-full text-left px-3 py-2 rounded-lg border shadow-sm transition`}
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.background?.light || "var(--hoverBackground)",
                    color: colors.text.primary,
                    boxShadow: colors.dropShadow as any,
                  }}
                  onClick={() => handleItemClick(item)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div style={{ color: getTypeColor(item.type) }}>
                        {item.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{item.name}</div>
                        {item.description && (
                          <div
                            className="text-xs truncate opacity-70"
                            style={{ color: colors.text.secondary }}
                          >
                            {item.description}
                          </div>
                        )}
                      </div>
                    </div>
                    <span
                      className="ml-2 inline-block w-3 h-3 rounded flex-shrink-0"
                      style={{
                        background: getTypeColor(item.type),
                      }}
                    />
                  </div>
                </button>
              </li>
            ))
          ) : (
            <li
              className={`text-center py-4`}
              style={{ color: colors.text.secondary }}
            >
              {backendData || backendEntitiesData ? (
                <>No items found for "{searchTerm}"</>
              ) : (
                <>No backend data available. Click Refresh to load.</>
              )}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

export default BackendDrawer;

