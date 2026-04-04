export type IconName =
  | "Sparkles"
  | "MessageSquareMore"
  | "LayoutTemplate"
  | "FileText"
  | "FileCog"
  | "Settings"
  | "Plus"
  | "CopyPlus"
  | "AlignLeft";

export type ActionName =
  | "showSRS"
  | "showTasks"
  | "showChat"
  | "addNode"
  | "openSettings"
  | "generateSchemaFromTemplate"
  | "openModelTemplateModal"
  | "alignNodes"
  | "noop";

export interface SidebarItem {
  id: string;
  label: string;
  icon: IconName;
  onClick: ActionName;
  isSideBarAction: boolean;
}

export interface SidebarSection {
  id: number;
  title: string;
  items: SidebarItem[];
}

export const sidebarData: SidebarSection[] = [
  {
    "id": 1,
    "title": "Schema Tools",
    "items": [
      {
        "id": "item-1-1",
        "label": "Generate Schema",
        "icon": "Sparkles",
        "onClick": "showSRS",
        "isSideBarAction": true
      },
      {
        "id": "item-1-2",
        "label": "Chat With Schema",
        "icon": "MessageSquareMore",
        "onClick": "showChat",
        "isSideBarAction": true
      },
      {
        "id": "item-1-3",
        "label": "Align Nodes",
        "icon": "AlignLeft",
        "onClick": "alignNodes",
        "isSideBarAction": true
      }
    ]
  },
  {
    "id": 2,
    "title": "Task and Settings",
    "items": [
      {
        "id": "item-2-1",
        "label": "Choose Template",
        "icon": "LayoutTemplate",
        "onClick": "generateSchemaFromTemplate",
        "isSideBarAction": true
      },
      {
        "id": "item-2-3",
        "label": "Settings",
        "icon": "Settings",
        "onClick": "openSettings",
        "isSideBarAction": false
      }
    ]
  },
  {
    "id": 3,
    "title": "ModelInterface Management",
    "items": [
      {
        "id": "item-3-1",
        "label": "Add ModelInterface",
        "icon": "Plus",
        "onClick": "addNode",
        "isSideBarAction": false
      },
      {
        "id": "item-3-2",
        "label": "Add ModelInterface From Template",
        "icon": "CopyPlus",
        "onClick": "openModelTemplateModal",
        "isSideBarAction": false
      }
    ]
  }
];