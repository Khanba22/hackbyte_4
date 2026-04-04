"use client";
import React, { useState } from "react";
import { Plus, Code, Shield, Globe, Zap } from "lucide-react";
import { EntityColors } from "@/constants/backend/entityColors";

type EntityType = "service" | "middleware" | "endpoint" | "function";

interface EntityAddButtonProps {
  onAddEntity: (type: EntityType) => void;
}

export default function EntityAddButton({ onAddEntity }: EntityAddButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const entityTypes: { type: EntityType; label: string; icon: React.ReactNode; color: string }[] = [
    { type: "service", label: "Service", icon: <Code className="w-5 h-5" />, color: EntityColors.service },
    { type: "middleware", label: "Middleware", icon: <Shield className="w-5 h-5" />, color: EntityColors.middleware },
    { type: "endpoint", label: "Endpoint", icon: <Globe className="w-5 h-5" />, color: EntityColors.endpoint.GET },
    { type: "function", label: "Function", icon: <Zap className="w-5 h-5" />, color: EntityColors.function },
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen && (
        <div className="absolute bottom-16 right-0 flex flex-col gap-2 mb-2">
          {entityTypes.map((entity) => (
            <button
              key={entity.type}
              onClick={() => {
                onAddEntity(entity.type);
                setIsOpen(false);
              }}
              className="flex items-center gap-3 px-4 py-3 bg-[var(--primaryBackground)] border border-[var(--primaryBorder)] rounded-lg shadow-lg hover:bg-[var(--hoverBackground)] transition-all transform hover:scale-105"
              style={{ borderLeftColor: entity.color, borderLeftWidth: "4px" }}
            >
              <div style={{ color: entity.color }}>{entity.icon}</div>
              <span className="text-sm font-medium text-[var(--primaryText)]">{entity.label}</span>
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all transform ${
          isOpen ? "rotate-45 bg-red-500" : "bg-blue-600 hover:bg-blue-700"
        }`}
      >
        <Plus className="w-6 h-6 text-white" />
      </button>
    </div>
  );
}

