"use client";
import React, { useState, useEffect, useCallback, useMemo, useContext } from "react";
import { Settings, Lock, Database, Zap, Globe, Shield, Plus, X } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import { StyledFullscreenModal } from "@/UI/FullScreenModal";
import { Toggle } from "@/UI/Toggle";
import { Dropdown } from "@/UI/DropDown";
import { SETTINGS_CONFIG } from "@/constants/workspace/constants";
import { MetaDataInterface, RBACRole, RBACPermissions } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { StateManagerContext } from "@/context/StateManagerContext";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS";

interface WorkspaceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: string;
}

interface FieldConfig {
  id: string;
  type: "sectionTitle" | "input" | "toggle" | "dropdown" | "methodToggle" | "conditionalGroup";
  label: string;
  path?: string[];
  inputType?: string;
  isArray?: boolean;
  defaultValue?: string | number | boolean | string[] | number[] | undefined;
  options?: string[];
  dependsOn?: string; // simple top-level key dependency
  fields?: FieldConfig[];
  groupLabel?: string;
  gridCol?: string;
  showWhen?: {
    path: string[]; // Path to check the value
    value: string; // Value to match
  }; // Conditionally show field based on another field's value
}

const ICON_MAP: Record<string, React.FC<{ size: number }>> = {
  Settings,
  Lock,
  Database,
  Zap,
  Globe,
  Shield,
};

const SettingInput: React.FC<{
  label: string;
  type?: string;
  value: string | number;
  disabled?: boolean;
  onChange: (value: string | number) => void;
}> = ({ label, type = "text", value, disabled = false, onChange }) => {
  const [localValue, setLocalValue] = useState<string | number>(
    value === undefined || value === null ? "" : value
  );
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) setLocalValue(value === undefined || value === null ? "" : value);
  }, [value, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (type === "number") {
      // allow intermediate states, only parse when valid
      if (raw === "" || isNaN(Number(raw))) {
        setLocalValue(raw);
      } else {
        const parsed = Number(raw);
        setLocalValue(parsed);
        onChange(parsed);
      }
    } else {
      setLocalValue(raw);
      onChange(raw);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (type === "number") {
      const final = typeof localValue === "string" && localValue === "" ? 0 : Number(localValue);
      setLocalValue(final);
      onChange(final);
    }
  };

  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold uppercase text-gray-500 mb-1">{label}</label>
      <input
        type={type === "number" ? "text" : type}
        className={`w-full border rounded-lg p-2 text-sm text-gray-900 focus:ring-blue-500 focus:border-blue-500 transition-shadow ${disabled ? "bg-gray-50 opacity-70" : "bg-white"
          }`}
        value={typeof localValue === "string" ? localValue : String(localValue)}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        disabled={disabled}
      />
    </div>
  );
};


// ==================== RBAC ROLE EDITOR ====================

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

const METHOD_COLORS: Record<string, { active: string; label: string }> = {
  get: { active: "bg-emerald-600 text-white border-emerald-600", label: "GET" },
  post: { active: "bg-blue-600 text-white border-blue-600", label: "POST" },
  put: { active: "bg-indigo-600 text-white border-indigo-600", label: "PUT" },
  patch: { active: "bg-amber-600 text-white border-amber-600", label: "PATCH" },
  delete: { active: "bg-rose-600 text-white border-rose-600", label: "DELETE" },
};

const RBACRoleEditor: React.FC<{
  roles: RBACRole[];
  onChange: (roles: RBACRole[]) => void;
}> = ({ roles, onChange }) => {
  const [newRoleName, setNewRoleName] = useState("");

  const addRole = () => {
    const name = newRoleName.trim();
    if (!name || roles.some((r) => r.type.toLowerCase() === name.toLowerCase())) return;
    const newRole: RBACRole = {
      type: name,
      permission: { get: false, post: false, put: false, patch: false, delete: false },
    };
    onChange([...roles, newRole]);
    setNewRoleName("");
  };

  const removeRole = (index: number) => {
    onChange(roles.filter((_, i) => i !== index));
  };

  const togglePermission = (roleIndex: number, method: keyof RBACPermissions) => {
    const updated = roles.map((role, i) => {
      if (i !== roleIndex) return role;
      return {
        ...role,
        permission: { ...role.permission, [method]: !role.permission[method] },
      };
    });
    onChange(updated);
  };

  return (
    <div className="mt-6 space-y-4">
      <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Manage Roles</h4>

      {/* Add new role */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="New role name (e.g. admin, editor)"
          className="flex-1 border rounded-lg px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
          value={newRoleName}
          onChange={(e) => setNewRoleName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addRole()}
        />
        <button
          type="button"
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          onClick={addRole}
          disabled={!newRoleName.trim()}
        >
          <Plus size={14} />
          Add Role
        </button>
      </div>

      {/* Implicit public role notice */}
      <p className="text-xs text-gray-500 italic">
        A <strong>public</strong> role is always implicitly available and does not need to be defined here.
      </p>

      {/* Role list */}
      {roles.length === 0 ? (
        <p className="text-sm text-gray-400 py-4 text-center border border-dashed rounded-lg">
          No custom roles defined yet. Add a role above.
        </p>
      ) : (
        <div className="space-y-3">
          {roles.map((role, index) => (
            <div
              key={`${role.type}-${index}`}
              className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-800">{role.type}</span>
                <button
                  type="button"
                  className="text-gray-400 hover:text-rose-500 transition-colors p-1"
                  onClick={() => removeRole(index)}
                  title="Remove role"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {HTTP_METHODS.map((method) => {
                  const isActive = role.permission[method];
                  const colors = METHOD_COLORS[method];
                  return (
                    <button
                      key={method}
                      type="button"
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${isActive
                          ? colors.active
                          : "bg-white text-gray-500 border-gray-300 hover:bg-gray-100"
                        }`}
                      onClick={() => togglePermission(index, method)}
                    >
                      {colors.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== WORKSPACE SETTINGS MODAL ====================

const WorkspaceSettingsModal: React.FC<WorkspaceSettingsModalProps> = ({ isOpen, onClose, initialSection = "general" }) => {
  const { metaData, updateMetaData, extractedModels, addRoleModel } = useFlow();
  const stateManagerContext = useContext(StateManagerContext);
  const [activeSection, setActiveSection] = useState<string>(initialSection);
  const [editData, setEditData] = useState<MetaDataInterface>(metaData);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEditData(metaData);
      setActiveSection(initialSection);
    }
  }, [isOpen, metaData, initialSection]);

  const getValueAtPath = useCallback(
    (path?: string[]): unknown => {
      if (!path || path.length === 0) return undefined;
      let cur: unknown = editData;
      for (const p of path) {
        if (cur === undefined || cur === null || typeof cur !== "object") return undefined;
        cur = (cur as Record<string, unknown>)[p];
      }
      return cur;
    },
    [editData]
  );

  const handleSettingChange = useCallback((path: string[], value: unknown) => {
    // Validate RBAC prerequisites when enabling RBAC
    if (path.length === 2 && path[0] === "rbac" && path[1] === "enabled" && value === true) {
      // Check if authentication is enabled
      if (!editData.authentication) {
        alert("Authentication must be enabled before enabling RBAC. Please enable authentication first.");
        return;
      }

      // Check if User model exists
      const userModel = extractedModels?.find((m: ModelInterface) => m.name?.toLowerCase() === "user");
      if (!userModel) {
        alert("User model must exist before enabling RBAC. Please create a User model first.");
        return;
      }

      // Automatically create Role model if it doesn't exist
      const roleModel = extractedModels?.find((m: ModelInterface) => m.name?.toLowerCase() === "role");
      if (!roleModel) {
        addRoleModel();
      }
    }

    setEditData((prev) => {
      const copy: MetaDataInterface = { ...prev };
      let cur: Record<string, unknown> = copy as unknown as Record<string, unknown>;
      for (let i = 0; i < path.length - 1; i++) {
        const key = path[i];
        if (!cur[key] || typeof cur[key] !== "object" || cur[key] === null) {
          cur[key] = {};
        }
        cur[key] = { ...(cur[key] as Record<string, unknown>) };
        cur = cur[key] as Record<string, unknown>;
      }
      cur[path[path.length - 1]] = value;
      return copy;
    });
  }, [editData, extractedModels, addRoleModel]);

  const handleArrayInput = useCallback((path: string[], raw: string) => {
    const arr = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    handleSettingChange(path, arr);
  }, [handleSettingChange]);

  const handleMethodToggle = useCallback((path: string[], method: HttpMethod) => {
    const current = (getValueAtPath(path) ?? []) as HttpMethod[];
    const isSelected = current.includes(method);
    const next = isSelected ? current.filter((m) => m !== method) : [...current, method];
    handleSettingChange(path, next);
  }, [getValueAtPath, handleSettingChange]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      // Update local state
      updateMetaData(editData);

      // Update StateManager metadata (this will trigger static dependency re-application if RBAC is enabled)
      if (stateManagerContext?.setMetadata) {
        stateManagerContext.setMetadata(editData);
      }

      // Get project ID from URL
      const pathParts = window.location.pathname.split('/');
      const projectId = pathParts[pathParts.length - 1];

      if (projectId && projectId !== 'workspace') {
        // Save to API
        const response = await fetch(`/api/projects/${projectId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ metadata: editData }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error('Failed to save metadata:', errorData.error);
          alert(`Failed to save metadata: ${errorData.error || 'Unknown error'}`);
          setIsSaving(false);
          return;
        }

        console.log('Metadata saved successfully');
      }

      onClose();
    } catch (error) {
      console.error('Error saving metadata:', error);
      alert('Failed to save metadata. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [editData, updateMetaData, onClose, stateManagerContext]);

  const modalFooter = useMemo(() => (
    <>
      <button className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg transition-colors hover:bg-gray-100" onClick={onClose}>
        Cancel
      </button>
      <button
        className={`px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
        onClick={handleSave}
        disabled={isSaving}
      >
        {isSaving ? 'Saving...' : 'Save Changes'}
      </button>
    </>
  ), [onClose, handleSave, isSaving]);

  const shouldShowField = useCallback((field: FieldConfig): boolean => {
    if (!field.showWhen) return true;
    const conditionValue = getValueAtPath(field.showWhen.path);
    return conditionValue === field.showWhen.value;
  }, [getValueAtPath]);

  const renderField = (field: FieldConfig, isDisabled = false): React.ReactNode => {
    // Filter out fields that don't meet their showWhen condition
    if (!shouldShowField(field)) {
      return null;
    }

    switch (field.type) {
      case "sectionTitle":
        return <h3 className="text-lg font-bold text-gray-800 border-b pb-2">{field.label}</h3>;

      case "input": {
        const val = field.path ? getValueAtPath(field.path) : undefined;
        const display = field.isArray 
          ? (Array.isArray(val) ? val.map(String).join(", ") : String(val || ""))
          : (val !== undefined && val !== null ? String(val) : (field.defaultValue !== undefined ? String(field.defaultValue) : ""));
        return (
          <SettingInput
            key={field.id}
            label={field.label}
            type={field.inputType}
            value={display}
            disabled={isDisabled}
            onChange={(v) => {
              if (field.isArray && field.path) handleArrayInput(field.path, String(v));
              else if (field.path) handleSettingChange(field.path, v);
            }}
          />
        );
      }

      case "toggle":
        return (
          <Toggle
            label={field.label}
            checked={field.path ? Boolean(getValueAtPath(field.path)) : false}
            onChange={(v) => field.path && handleSettingChange(field.path, v)}
            disabled={isDisabled}
          />
        );

      case "dropdown":
        return (
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">{field.label}</label>
            <Dropdown
              options={field.options || []}
              selected={field.path ? (getValueAtPath(field.path) ?? field.options?.[0]) : field.options?.[0]}
              onSelect={(v) => field.path && handleSettingChange(field.path, v)}
              className={field.gridCol ? "w-full" : ""}
            />
          </div>
        );

      case "methodToggle": {
        if (!field.path) return null;
        const current = (getValueAtPath(field.path) ?? []) as HttpMethod[];
        return (
          <div className="mb-4">
            <label className="block text-xs font-semibold uppercase text-gray-500 mb-1">{field.label}</label>
            <div className={`flex flex-wrap gap-2 mb-2 ${isDisabled ? "opacity-50" : ""}`}>
              {(field.options || []).map((m) => {
                const method = m as HttpMethod;
                const isSelected = current.includes(method);
                return (
                  <button
                    key={method}
                    type="button"
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${isSelected ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-100"
                      }`}
                    disabled={isDisabled}
                    onClick={() => handleMethodToggle(field.path!, method)}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case "conditionalGroup": {
        // Handle both simple key and dot-notation paths for dependsOn
        const dependsPath = field.dependsOn?.includes('.')
          ? field.dependsOn.split('.')
          : field.dependsOn
            ? [field.dependsOn]
            : undefined;
        const depends = dependsPath ? getValueAtPath(dependsPath) : undefined;
        const groupDisabled = !depends || isDisabled;

        // Filter fields based on their showWhen conditions
        const visibleFields = field.fields?.filter(sub => shouldShowField(sub)) || [];

        if (visibleFields.length === 0 && !field.groupLabel) {
          return null;
        }

        return (
          <div className={`pl-4 space-y-4 border-l-4 rounded-l ${!groupDisabled ? "border-green-500" : "border-gray-300"}`}>
            {field.groupLabel && <h4 className="font-semibold text-gray-700 pt-1">{field.groupLabel}</h4>}
            {visibleFields.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-4">
                {visibleFields.map((sub) => {
                  const rendered = renderField(sub, groupDisabled);
                  return rendered ? (
                    <div key={sub.id} className={sub.gridCol ? sub.gridCol : "col-span-2 sm:col-span-1"}>
                      {rendered}
                    </div>
                  ) : null;
                })}
              </div>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  const currentSection = SETTINGS_CONFIG.sections.find((s) => s.id === activeSection);

  return (
    <StyledFullscreenModal isOpen={isOpen} onClose={onClose} title="Workspace Settings" footer={modalFooter}>
      <div className="flex h-full">
        <div className="w-1/4 min-w-[200px] border-r border-gray-200 p-4 hidden sm:block bg-gray-50">
          <nav className="space-y-2">
            {SETTINGS_CONFIG.sections.map((section) => {
              const Icon = ICON_MAP[section.icon];
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  className={`flex items-center w-full px-4 py-3 rounded-lg text-sm font-semibold transition-colors space-x-3 ${isActive ? "bg-blue-600 text-white shadow-md" : "text-gray-700 hover:bg-gray-100"
                    }`}
                  onClick={() => setActiveSection(section.id)}
                >
                  {Icon && <Icon size={18} />}
                  <span>{section.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex-1 p-6 sm:p-10 overflow-auto">
          <div className="max-w-3xl mx-auto">
            <div className="sm:hidden mb-6">
              <label className="block text-sm font-medium mb-1 text-gray-700">Select Setting Category</label>
              <Dropdown
                options={SETTINGS_CONFIG.sections.map((s) => s.name)}
                selected={currentSection?.name || "General"}
                onSelect={(name) => {
                  const sec = SETTINGS_CONFIG.sections.find((s) => s.name === name);
                  if (sec) setActiveSection(sec.id);
                }}
                className="w-full"
              />
            </div>
            {currentSection && (
              <div className="space-y-6">
                {currentSection.fields.map((f) => (
                  <div key={f.id}>{renderField(f as FieldConfig)}</div>
                ))}

                {/* Custom RBAC Role Editor */}
                {activeSection === "rbac" && editData.rbac?.enabled && (
                  <RBACRoleEditor
                    roles={editData.rbac?.roles || []}
                    onChange={(roles) => handleSettingChange(["rbac", "roles"], roles)}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </StyledFullscreenModal>
  );
};

export default WorkspaceSettingsModal;