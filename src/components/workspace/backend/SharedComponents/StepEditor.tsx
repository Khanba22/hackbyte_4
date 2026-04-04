"use client";
/**
 * StepEditor - Row-based step editor with drag-and-drop reordering
 * Used for editing implementation steps in functions, middleware, etc.
 * Provides add, remove, edit, and reorder functionality
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  GripVertical,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  AlertCircle
} from 'lucide-react';

export interface Step {
  id: string;
  content: string;
  order: number;
}

export interface StepEditorProps {
  /** Array of steps */
  steps: string[];

  /** Callback when steps change */
  onChange: (steps: string[]) => void;

  /** Label for the editor */
  label?: string;

  /** Placeholder for new step input */
  placeholder?: string;

  /** Whether the editor is disabled */
  disabled?: boolean;

  /** Maximum number of steps */
  maxSteps?: number;

  /** Minimum number of steps */
  minSteps?: number;

  /** Custom class name */
  className?: string;

  /** Theme color */
  themeColor?: string;

  /** Show step numbers */
  showNumbers?: boolean;

  /** Allow empty steps */
  allowEmpty?: boolean;

  /** Error message */
  error?: string;

  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
}

export const StepEditor: React.FC<StepEditorProps> = ({
  steps,
  onChange,
  label = 'Steps',
  placeholder = 'Enter step description...',
  disabled = false,
  maxSteps,
  minSteps = 0,
  className = '',
  themeColor = '#8b5cf6',
  showNumbers = true,
  allowEmpty = false,
  error,
  size = 'md',
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newStepValue, setNewStepValue] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const canAddMore = !maxSteps || steps.length < maxSteps;
  const canRemove = steps.length > minSteps;

  // Size classes
  const sizeClasses = {
    sm: { text: 'text-xs', padding: 'py-1 px-2', icon: 12 },
    md: { text: 'text-sm', padding: 'py-2 px-3', icon: 14 },
    lg: { text: 'text-base', padding: 'py-3 px-4', icon: 16 },
  };

  const currentSize = sizeClasses[size];

  // Add new step
  const handleAddStep = useCallback(() => {
    if (!newStepValue.trim() && !allowEmpty) return;
    if (!canAddMore) return;

    onChange([...steps, newStepValue.trim()]);
    setNewStepValue('');
    inputRef.current?.focus();
  }, [newStepValue, steps, onChange, canAddMore, allowEmpty]);

  // Remove step
  const handleRemoveStep = useCallback((index: number) => {
    if (!canRemove) return;

    const newSteps = steps.filter((_, i) => i !== index);
    onChange(newSteps);
  }, [steps, onChange, canRemove]);

  // Start editing
  const handleStartEdit = useCallback((index: number) => {
    setEditingIndex(index);
    setEditValue(steps[index]);
  }, [steps]);

  // Save edit
  const handleSaveEdit = useCallback(() => {
    if (editingIndex === null) return;
    if (!editValue.trim() && !allowEmpty) {
      // If empty and not allowed, remove the step
      handleRemoveStep(editingIndex);
    } else {
      const newSteps = [...steps];
      newSteps[editingIndex] = editValue.trim();
      onChange(newSteps);
    }
    setEditingIndex(null);
    setEditValue('');
  }, [editingIndex, editValue, steps, onChange, allowEmpty, handleRemoveStep]);

  // Cancel edit
  const handleCancelEdit = useCallback(() => {
    setEditingIndex(null);
    setEditValue('');
  }, []);

  // Move step up
  const handleMoveUp = useCallback((index: number) => {
    if (index === 0) return;
    const newSteps = [...steps];
    [newSteps[index - 1], newSteps[index]] = [newSteps[index], newSteps[index - 1]];
    onChange(newSteps);
  }, [steps, onChange]);

  // Move step down
  const handleMoveDown = useCallback((index: number) => {
    if (index === steps.length - 1) return;
    const newSteps = [...steps];
    [newSteps[index], newSteps[index + 1]] = [newSteps[index + 1], newSteps[index]];
    onChange(newSteps);
  }, [steps, onChange]);

  // Drag handlers
  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOverIndex(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();

    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newSteps = [...steps];
    const [draggedStep] = newSteps.splice(draggedIndex, 1);
    newSteps.splice(dropIndex, 0, draggedStep);

    onChange(newSteps);
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, [draggedIndex, steps, onChange]);

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, []);

  // Handle key press in new step input
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddStep();
    }
  }, [handleAddStep]);

  // Handle key press in edit input
  const handleEditKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  }, [handleSaveEdit, handleCancelEdit]);

  return (
    <div className={`${className}`}>
      {/* Label */}
      {label && (
        <label
          className="block text-xs font-medium text-[var(--primaryText)] mb-2"
          style={{ color: themeColor }}
        >
          {label}
          {maxSteps && (
            <span className="ml-1 opacity-60">
              ({steps.length}/{maxSteps})
            </span>
          )}
        </label>
      )}

      {/* Steps List */}
      <div className="space-y-1 mb-2">
        {steps.length === 0 ? (
          <div className="text-xs text-[var(--primaryText)] opacity-50 italic py-2 text-center border border-dashed border-[var(--primaryBorder)] rounded">
            No steps defined. Add your first step below.
          </div>
        ) : (
          steps.map((step, index) => (
            <div
              key={index}
              draggable={!disabled && editingIndex !== index}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={`
                group flex items-center gap-2 bg-[var(--hoverBackground)] rounded border
                transition-all duration-150
                ${currentSize.padding}
                ${draggedIndex === index ? 'opacity-50' : ''}
                ${dragOverIndex === index ? 'border-dashed' : 'border-transparent'}
                ${disabled ? 'opacity-60' : ''}
              `}
              style={{
                borderColor: dragOverIndex === index ? themeColor : undefined,
              }}
            >
              {/* Drag Handle */}
              {!disabled && (
                <div
                  className="cursor-grab active:cursor-grabbing text-[var(--primaryText)] opacity-30 hover:opacity-60 transition-opacity"
                >
                  <GripVertical size={currentSize.icon} />
                </div>
              )}

              {/* Step Number */}
              {showNumbers && (
                <div
                  className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-medium"
                  style={{ backgroundColor: themeColor }}
                >
                  {index + 1}
                </div>
              )}

              {/* Step Content */}
              {editingIndex === index ? (
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={handleEditKeyPress}
                  onBlur={handleSaveEdit}
                  autoFocus
                  className={`flex-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded px-2 py-1 text-[var(--primaryText)] focus:outline-none focus:ring-1 ${currentSize.text}`}
                />
              ) : (
                <span
                  className={`flex-1 text-[var(--primaryText)] ${currentSize.text}`}
                  onDoubleClick={() => !disabled && handleStartEdit(index)}
                >
                  {step}
                </span>
              )}

              {/* Actions */}
              {!disabled && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {editingIndex === index ? (
                    <>
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="p-1 hover:bg-green-500/20 rounded text-green-500 transition-colors"
                        title="Save"
                      >
                        <Check size={currentSize.icon} />
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="p-1 hover:bg-red-500/20 rounded text-red-500 transition-colors"
                        title="Cancel"
                      >
                        <X size={currentSize.icon} />
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Move Up */}
                      <button
                        type="button"
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className={`p-1 hover:bg-[var(--primaryBackground)] rounded text-[var(--primaryText)] transition-colors ${index === 0 ? 'opacity-30 cursor-not-allowed' : 'opacity-60 hover:opacity-100'
                          }`}
                        title="Move up"
                      >
                        <ChevronUp size={currentSize.icon} />
                      </button>

                      {/* Move Down */}
                      <button
                        type="button"
                        onClick={() => handleMoveDown(index)}
                        disabled={index === steps.length - 1}
                        className={`p-1 hover:bg-[var(--primaryBackground)] rounded text-[var(--primaryText)] transition-colors ${index === steps.length - 1 ? 'opacity-30 cursor-not-allowed' : 'opacity-60 hover:opacity-100'
                          }`}
                        title="Move down"
                      >
                        <ChevronDown size={currentSize.icon} />
                      </button>

                      {/* Edit */}
                      <button
                        type="button"
                        onClick={() => handleStartEdit(index)}
                        className="p-1 hover:bg-[var(--primaryBackground)] rounded text-[var(--primaryText)] opacity-60 hover:opacity-100 transition-colors"
                        title="Edit"
                      >
                        <Edit2 size={currentSize.icon} />
                      </button>

                      {/* Delete */}
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(index)}
                          className="p-1 hover:bg-red-500/20 rounded text-red-500 opacity-60 hover:opacity-100 transition-colors"
                          title="Remove"
                        >
                          <Trash2 size={currentSize.icon} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add New Step */}
      {canAddMore && !disabled && (
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={newStepValue}
            onChange={(e) => setNewStepValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={placeholder}
            className={`flex-1 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded px-3 text-[var(--primaryText)] placeholder:text-[var(--primaryText)] placeholder:opacity-40 focus:outline-none focus:ring-1 ${currentSize.padding} ${currentSize.text}`}
          />
          <button
            type="button"
            onClick={handleAddStep}
            disabled={!newStepValue.trim() && !allowEmpty}
            className={`flex items-center gap-1 text-white rounded transition-colors ${currentSize.padding} ${currentSize.text} ${(!newStepValue.trim() && !allowEmpty) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
              }`}
            style={{ backgroundColor: themeColor }}
          >
            <Plus size={currentSize.icon} />
            <span>Add</span>
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-1 mt-2 text-xs text-red-500">
          <AlertCircle size={12} />
          <span>{error}</span>
        </div>
      )}

      {/* Helper Text */}
      {!disabled && steps.length > 0 && (
        <div className="mt-2 text-xs text-[var(--primaryText)] opacity-40">
          Tip: Drag steps to reorder, double-click to edit
        </div>
      )}
    </div>
  );
};

export default StepEditor;

