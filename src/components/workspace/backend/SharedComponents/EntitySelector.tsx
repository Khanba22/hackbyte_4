"use client";
/**
 * EntitySelector - Reusable dropdown component for selecting entities
 * Provides a consistent UI for selecting models, services, middleware, functions
 * Automatically shows only available options and handles edge creation
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X, Check, Search, Plus, AlertCircle } from 'lucide-react';
import { EntityOption } from './useBackendEntityOptions';

export type EntityType = 'model' | 'service' | 'middleware' | 'function' | 'endpoint';

export interface EntitySelectorProps {
  /** Type of entity being selected */
  entityType: EntityType;

  /** Available options to select from */
  options: EntityOption[];

  /** Currently selected value(s) */
  value: string | string[];

  /** Callback when selection changes */
  onChange: (value: string | string[]) => void;

  /** Allow multiple selections */
  multiple?: boolean;

  /** Placeholder text */
  placeholder?: string;

  /** Label for the selector */
  label?: string;

  /** Whether the selector is disabled */
  disabled?: boolean;

  /** Show search input */
  searchable?: boolean;

  /** Custom class name */
  className?: string;

  /** Show add new option */
  showAddNew?: boolean;

  /** Callback when add new is clicked */
  onAddNew?: () => void;

  /** Error message to display */
  error?: string;

  /** Size variant */
  size?: 'sm' | 'md' | 'lg';

  /** Color theme based on entity type */
  themeColor?: string;
}

import { EntityColors } from "@/constants/backend/entityColors";

const entityTypeColors: Record<EntityType, string> = {
  model: EntityColors.databaseModel,
  service: EntityColors.service,
  middleware: EntityColors.middleware,
  function: '#8b5cf6', // Purple
  endpoint: '#3b82f6', // Blue
};

const entityTypeLabels: Record<EntityType, string> = {
  model: 'Model',
  service: 'Service',
  middleware: 'Middleware',
  function: 'Function',
  endpoint: 'Endpoint',
};

export const EntitySelector: React.FC<EntitySelectorProps> = ({
  entityType,
  options,
  value,
  onChange,
  multiple = false,
  placeholder,
  label,
  disabled = false,
  searchable = true,
  className = '',
  showAddNew = false,
  onAddNew,
  error,
  size = 'md',
  themeColor,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const color = themeColor || entityTypeColors[entityType];
  const defaultPlaceholder = placeholder || `Select ${entityTypeLabels[entityType]}...`;

  // Convert value to array for consistent handling
  const selectedValues = useMemo(() => {
    if (Array.isArray(value)) return value;
    return value ? [value] : [];
  }, [value]);

  // Filter options based on search term
  const filteredOptions = useMemo(() => {
    if (!searchTerm) return options;
    const term = searchTerm.toLowerCase();
    return options.filter(
      opt => opt.name.toLowerCase().includes(term) ||
        opt.label?.toLowerCase().includes(term) ||
        opt.description?.toLowerCase().includes(term)
    );
  }, [options, searchTerm]);

  // Get selected option objects
  const selectedOptions = useMemo(() => {
    return options.filter(opt => selectedValues.includes(opt.id));
  }, [options, selectedValues]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen, searchable]);

  const handleToggle = () => {
    if (!disabled) {
      setIsOpen(!isOpen);
    }
  };

  const handleSelect = (optionId: string) => {
    if (multiple) {
      const newValues = selectedValues.includes(optionId)
        ? selectedValues.filter(v => v !== optionId)
        : [...selectedValues, optionId];
      onChange(newValues);
    } else {
      onChange(optionId);
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  const handleRemove = (optionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (multiple) {
      onChange(selectedValues.filter(v => v !== optionId));
    } else {
      onChange('');
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(multiple ? [] : '');
  };

  // Size classes
  const sizeClasses = {
    sm: 'text-xs py-1 px-2',
    md: 'text-sm py-2 px-3',
    lg: 'text-base py-3 px-4',
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Label */}
      {label && (
        <label
          className="block text-xs font-medium text-[var(--primaryText)] mb-1"
          style={{ color: color }}
        >
          {label}
        </label>
      )}

      {/* Trigger (div to avoid nested <button> hydration issues) */}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-expanded={isOpen}
        onClick={handleToggle}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleToggle();
          }
        }}
        className={`
          w-full flex items-center justify-between gap-2
          bg-[var(--primaryBackground)] border rounded-md
          transition-all duration-200
          ${sizeClasses[size]}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-opacity-80'}
          ${error ? 'border-red-500' : 'border-[var(--primaryBorder)]'}
          ${isOpen ? 'ring-2 ring-opacity-30' : ''}
        `}
        style={{
          borderColor: isOpen ? color : undefined,
          boxShadow: isOpen ? `0 0 0 2px ${color}30` : undefined,
        }}
      >
        <div className="flex-1 flex items-center gap-1 overflow-hidden">
          {selectedOptions.length === 0 ? (
            <span className="text-[var(--primaryText)] opacity-50 truncate">
              {defaultPlaceholder}
            </span>
          ) : multiple ? (
            <div className="flex flex-wrap gap-1">
              {selectedOptions.map(opt => (
                <span
                  key={opt.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-white text-xs"
                  style={{ backgroundColor: color }}
                >
                  {opt.name}
                  <button
                    type="button"
                    onClick={(e) => handleRemove(opt.id, e)}
                    className="hover:bg-white/20 rounded-full p-0.5"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[var(--primaryText)] truncate">
              {selectedOptions[0]?.name || selectedOptions[0]?.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {selectedValues.length > 0 && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 hover:bg-[var(--hoverBackground)] rounded"
            >
              <X size={14} className="text-[var(--primaryText)] opacity-50" />
            </button>
          )}
          <ChevronDown
            size={16}
            className={`text-[var(--primaryText)] opacity-50 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-1 mt-1 text-xs text-red-500">
          <AlertCircle size={12} />
          <span>{error}</span>
        </div>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute z-50 w-full mt-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded-md shadow-lg overflow-hidden"
          style={{ borderColor: `${color}40` }}
        >
          {/* Search Input */}
          {searchable && (
            <div className="p-2 border-b border-[var(--primaryBorder)]">
              <div className="relative">
                <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-[var(--primaryText)] opacity-40" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${entityTypeLabels[entityType].toLowerCase()}s...`}
                  className="w-full pl-7 pr-3 py-1.5 text-xs bg-[var(--hoverBackground)] border border-[var(--primaryBorder)] rounded text-[var(--primaryText)] placeholder:text-[var(--primaryText)] placeholder:opacity-40 focus:outline-none focus:ring-1"
                />
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-[var(--primaryText)] opacity-50">
                No {entityTypeLabels[entityType].toLowerCase()}s found
              </div>
            ) : (
              filteredOptions.map(option => {
                const isSelected = selectedValues.includes(option.id);
                const isDisabled = option.disabled;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => !isDisabled && handleSelect(option.id)}
                    disabled={isDisabled}
                    className={`
                      w-full flex items-center gap-2 px-3 py-2 text-left
                      transition-colors duration-150
                      ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                      ${isSelected ? 'bg-opacity-10' : 'hover:bg-[var(--hoverBackground)]'}
                    `}
                    style={{
                      backgroundColor: isSelected ? `${color}15` : undefined,
                    }}
                  >
                    {/* Selection indicator */}
                    <div
                      className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${isSelected ? 'border-transparent' : 'border-[var(--primaryBorder)]'
                        }`}
                      style={{
                        backgroundColor: isSelected ? color : undefined,
                      }}
                    >
                      {isSelected && <Check size={12} className="text-white" />}
                    </div>

                    {/* Option content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[var(--primaryText)] truncate">
                          {option.name}
                        </span>
                        {option.color && (
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: option.color }}
                          />
                        )}
                      </div>
                      {option.description && (
                        <div className="text-xs text-[var(--primaryText)] opacity-60 truncate">
                          {option.description}
                        </div>
                      )}
                      {option.disabledReason && (
                        <div className="text-xs text-red-500 truncate">
                          {option.disabledReason}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Add New Option */}
          {showAddNew && onAddNew && (
            <div className="border-t border-[var(--primaryBorder)]">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onAddNew();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-[var(--hoverBackground)] transition-colors"
              >
                <Plus size={14} style={{ color }} />
                <span className="text-sm" style={{ color }}>
                  Add new {entityTypeLabels[entityType].toLowerCase()}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EntitySelector;

