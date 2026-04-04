"use client";
import React, { useState, useEffect } from "react";
import { FileText } from "lucide-react";
import { useFlow } from "@/context/FlowContext";
import useDashboard from "@/context/DashboardContext";
import { ActionName, sidebarData } from "@/constants/workspace/sidebarConstants";
import { AllModels } from "@/data/TemplateModels";
import UnifiedToolBar, { ToolbarSection, ToolbarItem, DropdownItem } from "./UnifiedToolBar";

interface WorkSpaceSideBarProps {
  onShowSRS: () => void;
  onShowTasks: () => void;
  onShowChat: () => void;
  onAddNode: () => void;
  onOpenModelTemplateModal: () => void;
  isSettingsModalOpen: boolean;
  setIsSettingsModalOpen: (val: boolean) => void;
}

const templateOptions: string[] = Object.keys(AllModels);

const WorkSpaceSideBar: React.FC<WorkSpaceSideBarProps> = ({
  onShowSRS,
  onShowTasks,
  onShowChat,
  onAddNode,
  onOpenModelTemplateModal,
  isSettingsModalOpen,
  setIsSettingsModalOpen,
}) => {
  const { generateSchemaFromTemplate, metaData, alignNodes } = useFlow();
  const { setIsSideBarOpen } = useDashboard();

  const [editData, setEditData] = useState<any>(metaData);

  useEffect(() => {
    if (isSettingsModalOpen) {
      setEditData(metaData);
    }
  }, [isSettingsModalOpen, metaData]);

  const handleTemplateSelect = (templateName: string): void => {
    generateSchemaFromTemplate(templateName);
    setIsSideBarOpen(false);
  };

  type ActionFunction = () => void;

  const actionMap: Record<
    Exclude<ActionName, "generateSchemaFromTemplate">,
    ActionFunction
  > = {
    showSRS: onShowSRS,
    showTasks: onShowTasks,
    showChat: onShowChat,
    addNode: onAddNode,
    openSettings: () => setIsSettingsModalOpen(true),
    openModelTemplateModal: onOpenModelTemplateModal,
    alignNodes: () => {
      // We need to access alignNodes from useFlow, but it's not destructured above.
      // Let's destructure it at the top of the component.
      alignNodes();
    },
    noop: () => { },
  };

  interface SidebarActionItem {
    onClick: ActionName;
    isSideBarAction?: boolean;
  }

  const handleItemClick = (
    actionName: SidebarActionItem["onClick"],
    isSideBarAction?: SidebarActionItem["isSideBarAction"]
  ): void => {
    if (actionName === "generateSchemaFromTemplate") {
      return;
    }

    const action =
      actionMap[
      actionName as Exclude<ActionName, "generateSchemaFromTemplate">
      ] || actionMap.noop;

    action();

    if (isSideBarAction) {
      setIsSideBarOpen(false);
    }
  };

  const sections: ToolbarSection[] = sidebarData.map((section) => ({
    id: String(section.id),
    items: section.items.map((item) => {
      const toolbarItem: ToolbarItem = {
        id: item.id,
        label: item.label,
        icon: item.icon,
      };

      if (item.onClick === "generateSchemaFromTemplate") {
        toolbarItem.dropdownItems = templateOptions.map((template: string) => ({
          title: template,
          onClick: () => handleTemplateSelect(template),
          image: <FileText className="w-4 h-4" />,
        }));
      } else {
        toolbarItem.onClick = () => handleItemClick(item.onClick, item.isSideBarAction);
      }

      return toolbarItem;
    }),
  }));

  return (
    <div className="w-full max-h-[80vh] h-fit flex flex-col space-y-4 items-center">
      <UnifiedToolBar sections={sections} />
    </div>
  );
};

export default WorkSpaceSideBar;

