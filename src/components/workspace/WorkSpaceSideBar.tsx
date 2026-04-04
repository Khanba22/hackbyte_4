"use client";
import Button from "@/UI/Button";
import FullscreenModal from "@/UI/FullScreenModal";
import React, { useState } from "react";
import { useFlow } from "@/context/FlowContext";
import { Toggle } from "@/UI/Toggle";
import { Dropdown } from "@/UI/DropDown";

const databaseOptions = ["postgresql", "mysql", "sqlite", "mongodb"] as const;
const storageOptions = ["AWS S3", "Google Cloud", "Azure File Storage"] as const;
const methodOptions = ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"] as const;

const WorkSpaceSideBar = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { metaData, updateMetaData, generateSchemaFromTemplate } = useFlow();
  const [editData, setEditData] = useState(metaData);
  const [showRateLimiter, setShowRateLimiter] = useState(metaData.rateLimiterEnabled);
  const [showCors, setShowCors] = useState(metaData.corsEnabled);

  // Keep editData in sync with metaData when modal opens
  React.useEffect(() => {
    if (isModalOpen) {
      setEditData(metaData);
      setShowRateLimiter(metaData.rateLimiterEnabled);
      setShowCors(metaData.corsEnabled);
    }
  }, [isModalOpen, metaData]);

  // Helper for array input (comma separated)
  const handleArrayInput = (field: string, value: string, parent: "corsConfig") => {
    setEditData((prev) => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
        allowedMethods: (((prev[parent]?.allowedMethods ?? []) as string[]).filter((m): m is typeof methodOptions[number] => methodOptions.includes(m as typeof methodOptions[number]))) as ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[],
        allowedHeaders: prev[parent]?.allowedHeaders ?? [],
        allowedOrigins: prev[parent]?.allowedOrigins ?? [],
        allowCredentials: prev[parent]?.allowCredentials ?? false,
      },
    }));
  };

  // Helper for allowedMethods (enum array)
  const handleAllowedMethods = (method: typeof methodOptions[number]) => {
    setEditData((prev) => {
      const current = (((prev.corsConfig?.allowedMethods ?? []) as string[]).filter((m): m is typeof methodOptions[number] => methodOptions.includes(m as typeof methodOptions[number]))) as ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[];
      const exists = current.includes(method);
      const updated = exists ? current.filter((m) => m !== method) : [...current, method];
      return {
        ...prev,
        corsConfig: {
          ...prev.corsConfig,
          allowedMethods: updated as ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[],
          allowedHeaders: prev.corsConfig?.allowedHeaders ?? [],
          allowedOrigins: prev.corsConfig?.allowedOrigins ?? [],
          allowCredentials: prev.corsConfig?.allowCredentials ?? false,
        },
      };
    });
  };

  const handleSave = () => {
    updateMetaData(editData);
    setIsModalOpen(false);
  };

  return (
    <div className="h-full w-full bg-gray-50 flex flex-col">
      <div className="flex flex-col gap-4 p-1">
        <Button text="Config" onClick={() => setIsModalOpen(true)} />
        <Button text="Generate Dummy Schema" onClick={generateSchemaFromTemplate} />
      </div>
      <FullscreenModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Config"
        footer={
          <>
            <button
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded mr-2"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button
              className="px-4 py-2 bg-blue-500 text-white rounded"
              onClick={handleSave}
            >
              Save
            </button>
          </>
        }
      >
        <form className="space-y-6 max-w-xl mx-auto">
          <Toggle
            label="Enable Authentication"
            checked={editData.authentication}
            onChange={(val) =>
              setEditData((prev) => ({
                ...prev,
                authentication: val,
              }))
            }
          />
          {editData.authentication && (
            <div className="pl-4 space-y-2">
              <Toggle
                label="Email/Password Auth"
                checked={editData.authenticationMethods.emailPassword}
                onChange={(val) =>
                  setEditData((prev) => ({
                    ...prev,
                    authenticationMethods: {
                      ...prev.authenticationMethods,
                      emailPassword: val,
                    },
                  }))
                }
              />
              <Toggle
                label="Google Auth"
                checked={editData.authenticationMethods.googleAuth}
                onChange={(val) =>
                  setEditData((prev) => ({
                    ...prev,
                    authenticationMethods: {
                      ...prev.authenticationMethods,
                      googleAuth: val,
                    },
                  }))
                }
              />
            </div>
          )}

          <Toggle
            label="Enable File Storage"
            checked={editData.fileStorage}
            onChange={(val) =>
              setEditData((prev) => ({ ...prev, fileStorage: val }))
            }
          />

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1">Database Type</label>
              <Dropdown
                options={[...databaseOptions]}
                selected={editData.databaseType}
                onSelect={(val) =>
                  setEditData((prev) => ({ ...prev, databaseType: val as typeof prev.databaseType }))
                }
                className=""
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1">Storage Type</label>
              <Dropdown
                options={[...storageOptions]}
                selected={editData.storageType}
                onSelect={(val) =>
                  setEditData((prev) => ({ ...prev, storageType: val as typeof prev.storageType }))
                }
                className=""
              />
            </div>
          </div>

          <Toggle
            label="Enable Rate Limiter"
            checked={editData.rateLimiterEnabled}
            onChange={(val) => {
              setEditData((prev) => ({ ...prev, rateLimiterEnabled: val }));
              setShowRateLimiter(val);
            }}
          />
          {showRateLimiter && (
            <div className="pl-4 space-y-2">
              <label className="block text-sm font-medium mb-1">Window (ms)</label>
              <input
                type="number"
                className="w-full border rounded p-2"
                value={editData.rateLimiterConfig?.windowMs ?? 0}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    rateLimiterConfig: {
                      ...prev.rateLimiterConfig,
                      windowMs: Number(e.target.value) || 0,
                      maxRequests: prev.rateLimiterConfig?.maxRequests ?? 100,
                      max: prev.rateLimiterConfig?.max ?? 100,
                      standardHeaders: prev.rateLimiterConfig?.standardHeaders ?? true,
                      skipFailedRequests: prev.rateLimiterConfig?.skipFailedRequests ?? false,
                      legacyHeaders: prev.rateLimiterConfig?.legacyHeaders ?? false,
                      message: prev.rateLimiterConfig?.message ?? "Too many requests from this IP, please try again later",
                    },
                  }))
                }
              />
              <label className="block text-sm font-medium mb-1">Max Requests</label>
              <input
                type="number"
                className="w-full border rounded p-2"
                value={editData.rateLimiterConfig?.maxRequests ?? 0}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    rateLimiterConfig: {
                      ...prev.rateLimiterConfig,
                      maxRequests: Number(e.target.value) || 0,
                      windowMs: prev.rateLimiterConfig?.windowMs ?? 15 * 60 * 1000,
                      max: prev.rateLimiterConfig?.max ?? 100,
                      standardHeaders: prev.rateLimiterConfig?.standardHeaders ?? true,
                      skipFailedRequests: prev.rateLimiterConfig?.skipFailedRequests ?? false,
                      legacyHeaders: prev.rateLimiterConfig?.legacyHeaders ?? false,
                      message: prev.rateLimiterConfig?.message ?? "Too many requests from this IP, please try again later",
                    },
                  }))
                }
              />
              <Toggle
                label="Standard Headers"
                checked={!!editData.rateLimiterConfig?.standardHeaders}
                onChange={(val) =>
                  setEditData((prev) => ({
                    ...prev,
                    rateLimiterConfig: {
                      ...prev.rateLimiterConfig,
                      standardHeaders: val,
                      windowMs: prev.rateLimiterConfig?.windowMs ?? 15 * 60 * 1000,
                      maxRequests: prev.rateLimiterConfig?.maxRequests ?? 100,
                      max: prev.rateLimiterConfig?.max ?? 100,
                      skipFailedRequests: prev.rateLimiterConfig?.skipFailedRequests ?? false,
                      legacyHeaders: prev.rateLimiterConfig?.legacyHeaders ?? false,
                      message: prev.rateLimiterConfig?.message ?? "Too many requests from this IP, please try again later",
                    },
                  }))
                }
              />
              <Toggle
                label="Legacy Headers"
                checked={!!editData.rateLimiterConfig?.legacyHeaders}
                onChange={(val) =>
                  setEditData((prev) => ({
                    ...prev,
                    rateLimiterConfig: {
                      ...prev.rateLimiterConfig,
                      legacyHeaders: val,
                      windowMs: prev.rateLimiterConfig?.windowMs ?? 15 * 60 * 1000,
                      maxRequests: prev.rateLimiterConfig?.maxRequests ?? 100,
                      max: prev.rateLimiterConfig?.max ?? 100,
                      standardHeaders: prev.rateLimiterConfig?.standardHeaders ?? true,
                      skipFailedRequests: prev.rateLimiterConfig?.skipFailedRequests ?? false,
                      message: prev.rateLimiterConfig?.message ?? "Too many requests from this IP, please try again later",
                    },
                  }))
                }
              />
              <Toggle
                label="Skip Failed Requests"
                checked={!!editData.rateLimiterConfig?.skipFailedRequests}
                onChange={(val) =>
                  setEditData((prev) => ({
                    ...prev,
                    rateLimiterConfig: {
                      ...prev.rateLimiterConfig,
                      skipFailedRequests: val,
                      windowMs: prev.rateLimiterConfig?.windowMs ?? 15 * 60 * 1000,
                      maxRequests: prev.rateLimiterConfig?.maxRequests ?? 100,
                      max: prev.rateLimiterConfig?.max ?? 100,
                      standardHeaders: prev.rateLimiterConfig?.standardHeaders ?? true,
                      legacyHeaders: prev.rateLimiterConfig?.legacyHeaders ?? false,
                      message: prev.rateLimiterConfig?.message ?? "Too many requests from this IP, please try again later",
                    },
                  }))
                }
              />
              <label className="block text-sm font-medium mb-1">Custom Message</label>
              <input
                type="text"
                className="w-full border rounded p-2"
                value={editData.rateLimiterConfig?.message || ""}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    rateLimiterConfig: {
                      ...prev.rateLimiterConfig,
                      message: e.target.value,
                      windowMs: prev.rateLimiterConfig?.windowMs ?? 15 * 60 * 1000,
                      maxRequests: prev.rateLimiterConfig?.maxRequests ?? 100,
                      max: prev.rateLimiterConfig?.max ?? 100,
                      standardHeaders: prev.rateLimiterConfig?.standardHeaders ?? true,
                      skipFailedRequests: prev.rateLimiterConfig?.skipFailedRequests ?? false,
                      legacyHeaders: prev.rateLimiterConfig?.legacyHeaders ?? false,
                    },
                  }))
                }
              />
            </div>
          )}

          <Toggle
            label="Enable CORS"
            checked={editData.corsEnabled}
            onChange={(val) => {
              setEditData((prev) => ({ ...prev, corsEnabled: val }));
              setShowCors(val);
            }}
          />
          {showCors && (
            <div className="pl-4 space-y-2">
              <label className="block text-sm font-medium mb-1">Allowed Methods</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {(() => {
                  const allowedMethodsArr = (((editData.corsConfig?.allowedMethods ?? []) as string[]).filter((m): m is typeof methodOptions[number] => methodOptions.includes(m as typeof methodOptions[number]))) as ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[];
                  return methodOptions.map((method: typeof methodOptions[number]) => (
                    <button
                      key={method}
                      type="button"
                      className={`px-2 py-1 rounded border text-xs ${
                        allowedMethodsArr.includes(method)
                          ? "bg-blue-500 text-white border-blue-500"
                          : "bg-white text-gray-700 border-gray-300"
                      }`}
                      onClick={() => handleAllowedMethods(method)}
                    >
                      {method}
                    </button>
                  ));
                })()}
              </div>
              <label className="block text-sm font-medium mb-1">Allowed Headers (comma separated)</label>
              <input
                type="text"
                className="w-full border rounded p-2"
                value={editData.corsConfig?.allowedHeaders?.join(", ") || ""}
                onChange={(e) => handleArrayInput("allowedHeaders", e.target.value, "corsConfig")}
              />
              <label className="block text-sm font-medium mb-1">Allowed Origins (comma separated)</label>
              <input
                type="text"
                className="w-full border rounded p-2"
                value={editData.corsConfig?.allowedOrigins?.join(", ") || ""}
                onChange={(e) => handleArrayInput("allowedOrigins", e.target.value, "corsConfig")}
              />
              <Toggle
                label="Allow Credentials"
                checked={!!editData.corsConfig?.allowCredentials}
                onChange={(val) =>
                  setEditData((prev) => ({
                    ...prev,
                    corsConfig: {
                      ...prev.corsConfig,
                      allowCredentials: val,
                      allowedMethods: (((prev.corsConfig?.allowedMethods ?? []) as string[]).filter((m): m is typeof methodOptions[number] => methodOptions.includes(m as typeof methodOptions[number]))) as ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[],
                      allowedHeaders: prev.corsConfig?.allowedHeaders ?? [],
                      allowedOrigins: prev.corsConfig?.allowedOrigins ?? [],
                    },
                  }))
                }
              />
            </div>
          )}
        </form>
      </FullscreenModal>
      <Button text="Generate Test Data" onClick={generateSchemaFromTemplate} />

      {/* Recent section */}
      <div className="p-4 border-t border-gray-200 mt-2">
        <h2 className="text-sm font-medium text-gray-500 mb-3">RECENT</h2>
        <div className="space-y-2">
          {["Project Alpha", "Homepage Design", "Logo Concepts"].map(
            (item, index) => (
              <div
                key={index}
                className="p-2 text-sm text-gray-700 hover:bg-gray-200 rounded-md cursor-pointer"
              >
                {item}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkSpaceSideBar;
