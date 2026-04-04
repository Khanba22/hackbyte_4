"use client";
import React from "react";
import { useFlow } from "@/context/FlowContext";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { MetaDataInterface } from "@/interfaces/entities/entity_blueprints/MetaDataInterface";
import { TaskInterface } from "@/interfaces/entities/schema_blueprints/TaskInterface";
import UnifiedToolBar, { ToolbarSection, ToolbarItem } from "./UnifiedToolBar";
import { Save } from "lucide-react";

interface WorkSpaceToolBarProps {
  onSave: (
    models: ModelInterface[],
    metaData: MetaDataInterface,
    tasks: TaskInterface[]
  ) => Promise<void>;
  onDelete: () => Promise<void>;
  onVersionControl: () => void;
  onEyeView: () => void;
  isEyeView: boolean;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  onGenerateCode?: () => void;
}

// Toolbar configuration data
const getToolbarData = (isEyeView: boolean) => [
  {
    id: "top-actions",
    items: [
      {
        id: "generate-code",
        label: "Generate Code",
        icon: "WandSparkles",
        onClick: "generateCode",
        showInEyeView: false,
      },
      {
        id: "all-nodes",
        label: "All Nodes",
        icon: "Rows3",
        onClick: "toggleDrawer",
        showInEyeView: false,
      },
    ],
  },
  {
    id: "main-actions",
    items: [
      {
        id: "version-control",
        label: "Version Control",
        icon: "Box",
        onClick: "versionControl",
        showInEyeView: false,
      },
      {
        id: "save",
        label: "Save Progress",
        icon: "Save",
        onClick: "save",
        showInEyeView: false,
      },
    ],
  },
  {
    id: 'Delete',
    items: [
      {
        id: 'delete',
        label: 'Delete Project',
        icon: 'Trash2',
        onClick: 'delete',
        showInEyeView: false,
      }
    ]
  }
];

export const WorkSpaceToolBarTop = ({
  isEyeView,
  onSave,
  onDelete,
  onVersionControl,
  onEyeView,
  isDrawerOpen,
  setIsDrawerOpen,
  onGenerateCode,
}: WorkSpaceToolBarProps) => {
  const { modelNodes, metaData, extractedTasks, saveProject, isChanged } = useFlow();

  // Map action names to their corresponding functions
  const actionMap: Record<string, () => void> = {
    generateCode: () => onGenerateCode?.(),
    toggleDrawer: () => setIsDrawerOpen(!isDrawerOpen),
    eyeView: onEyeView,
    versionControl: onVersionControl,
    save: async () => {
      await saveProject();
      await onSave(
        modelNodes.map((node) => ({
          name: node.data.name,
          properties: node.data.properties,
          options: { timestamps: true },
          ui: {
            position: node.position,
          },
        })),
        metaData,
        extractedTasks
      );
    },
    delete: onDelete,
    noop: () => { },
  };

  const handleItemClick = (actionName: string) => {
    const action = actionMap[actionName] || actionMap.noop;
    action();
  };

  const rawToolbarData = getToolbarData(isEyeView);

  // Convert to UnifiedToolBar sections
  const sections: ToolbarSection[] = rawToolbarData.map((section) => {
    const visibleItems = section.items.filter((item) =>
      isEyeView ? item.showInEyeView : true
    );

    return {
      id: section.id,
      className:
        isEyeView && section.id === "main-actions"
          ? "shadow-fuchsia-900 shadow-sm"
          : "shadow-black/50 shadow",
      items: visibleItems.map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.id === "save" && isChanged ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full z-10" />
            <Save strokeWidth={1.5} />
          </div>
        ) : (
          item.icon
        ),
        onClick: () => handleItemClick(item.onClick),
      })),
    };
  });

  return (
    <div className="flex justify-end items-center">
      <UnifiedToolBar sections={sections} />
    </div>
  );
};

export default WorkSpaceToolBarTop;

