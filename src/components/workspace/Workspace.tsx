
"use client";
import WorkSpaceCanvas from "@/components/workspace/WorkSpaceCanvas";
import WorkSpaceSideBar from "@/components/workspace/dashboardUI/WorkSpaceSideBar";
import { WorkSpaceToolBarTop } from "@/components/workspace/dashboardUI/WorkSpaceToolBar";
import SRSPanel from "@/components/workspace/tools/SRSPanel";
import TasksPanel from "@/components/workspace/tools/TasksPanel";
import { useFlow } from "@/context/FlowContext";
import { useState, useEffect } from "react";
import { ModelInterface, MetaDataInterface, TaskInterface } from "@/interfaces";
import { DraggableResizablePanel } from "./dashboardUI/DraggableComponent";
import { PanelProvider, usePanel } from "@/context/PanelContext";
import { ChatContent } from "./tools/ChatPanel";
import WorkspaceSettingsModal from "./tools/SettingModal";
import WorkSpaceHeaderBar from "./dashboardUI/WorkSpaceHeaderBar";
import { Eye, View, Ellipsis } from "lucide-react";
import { MinimizedPanels } from "./dashboardUI/MinimizedPanels";
import ViewToggle from "./dashboardUI/ViewToggle";
import BackendView from "./backend/BackendView";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useNodes } from "@/context/NodeContext";
import ModelTemplateModal from "./tools/ModelTemplateModal";

interface WorkspaceProps {
  onSave: (
    models: ModelInterface[],
    metadata: MetaDataInterface,
    tasks: TaskInterface[]
  ) => Promise<void>;
  onDelete: () => Promise<void>;
  onVersionControl: () => void; // Future feature
  projectName: string;
  projectDescription?: string;
  projectId: string;
  onNameChange: (name: string) => void;
  onDescriptionChange: (description: string) => void;
  EyeView: boolean;
  toggleEyeView: () => void;
}

const Workspace = ({
  onSave,
  onDelete,
  onVersionControl,
  projectName,
  projectDescription,
  projectId,
  onNameChange,
  onDescriptionChange,
  EyeView,
  toggleEyeView,
}: WorkspaceProps) => {
  const {
    extractedTasks,
    extractedModels,
    selectedTasks,
    isExtracting,
    isGenerating,
    extractionError,
    extractTasksFromSRS,
    selectTask,
    selectAllTasks,
    generateCodeFromTasks,
    metaData,
    addCustomTask,
    removeTask,
    addNode,
  } = useFlow();

  const { bulkAddNodes, modelNodes } = useNodes(); // Get bulkAddNodes and modelNodes from NodeContext

  const { state, openPanel, restorePanel } = usePanel();

  // Overlay states (now controlled by sidebar)
  const [showSRSOverlay, setShowSRSOverlay] = useState(false);
  const [showTasksOverlay, setShowTasksOverlay] = useState(false);
  const [showChatOverlay, setShowChatOverlay] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isModelTemplateModalOpen, setIsModelTemplateModalOpen] = useState(false); // New state
  const [settingsActiveSection, setSettingsActiveSection] = useState<string>("general");
  const [topPanel, setTopPanel] = useState<string | null>(null);
  const [zMap, setZMap] = useState<{ [key: string]: number }>({});
  const zBase = 1000;

  // Listen for custom event to open settings modal with specific section
  useEffect(() => {
    const handleOpenSettings = (event: CustomEvent<{ section?: string }>) => {
      const section = event.detail?.section || "general";
      setSettingsActiveSection(section);
      setIsSettingsModalOpen(true);
    };

    window.addEventListener('openSettings' as any, handleOpenSettings as EventListener);
    return () => {
      window.removeEventListener('openSettings' as any, handleOpenSettings as EventListener);
    };
  }, []);

  const togglePanel = (
    panelId: string,
    setVisibility: (value: boolean) => void
  ) => {
    const panel = state.panels[panelId];

    if (typeof window === "undefined") {
      return null;
    }

    if (!panel) {
      setVisibility(true);
      openPanel(panelId);
    } else if (panel.isMinimized) {
      setVisibility(true);
      restorePanel(panelId);
    } else {
      setVisibility(true);
    }
  };

  const showSRS = () => {
    togglePanel("SRS window", setShowSRSOverlay);
  };

  const showTask = () => {
    togglePanel("task", setShowTasksOverlay);
  };

  const showChat = () => {
    togglePanel("Chat Workspace", setShowChatOverlay);
  };

  const bringToFront = (panelKey: string) => {
    setZMap((prev) => {
      const maxZ = Math.max(zBase, ...Object.values(prev));
      return { ...prev, [panelKey]: maxZ + 1 };
    });
    setTopPanel(panelKey);
  };

  const searchParams = useSearchParams();
  const isBackendView = searchParams.get("backend") === "true";
  const [prevView, setPrevView] = useState<"database" | "backend">("database");

  // Track view changes for animation direction
  useEffect(() => {
    if (isBackendView && prevView === "database") {
      setPrevView("backend");
    } else if (!isBackendView && prevView === "backend") {
      setPrevView("database");
    }
  }, [isBackendView, prevView]);

  const handleImportModels = (models: ModelInterface[]) => {
    bulkAddNodes(models);
    setIsModelTemplateModalOpen(false);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[var(--primaryBackground)] text-[var(--primaryText)] ">
      {/* Header bar with fixed height */}
      {!EyeView && (
        <div className="absolute top-5 left-30 flex z-10 p-1 bg-[var(--hoverBackground)] border rounded m-1">
          <WorkSpaceHeaderBar
            projectName={projectName}
            projectDescription={projectDescription}
            onNameChange={onNameChange}
            onDescriptionChange={onDescriptionChange}
          />
        </div>
      )}
      {/* Sidebar - Only show in Database view, not in Backend view */}
      {!EyeView && !isBackendView && (
        <div className="absolute flex items-center justify-center top-20 left-10 transform z-10 bg-transparent ">
          <WorkSpaceSideBar
            onOpenModelTemplateModal={() => setIsModelTemplateModalOpen(true)}
            onShowSRS={() => showSRS()}
            onShowTasks={() => showTask()}
            onShowChat={() => showChat()}
            isSettingsModalOpen={isSettingsModalOpen}
            setIsSettingsModalOpen={setIsSettingsModalOpen}
            onAddNode={addNode}
          />
        </div>
      )}

      {/* Eye View Toggle - Positioned beside WorkSpaceSideBar (only in Database view) */}
      {!isBackendView && (
        <div className="absolute flex items-center justify-center mt-[5px] left-10 transform z-10 bg-transparent">
          <div className="w-[44px] py-1">
            <div
              className={`bg-[var(--hoverBackground)] flex flex-col items-center justify-center h-full gap-2 p-[2px] ${EyeView
                ? "shadow-fuchsia-900 shadow-sm"
                : "shadow-black/50 shadow"
                } rounded-[.2rem]`}
            >
              {/* Ellipsis Separator */}
              <span className="w-full flex items-center h-2 justify-center rounded-[2px]">
                <Ellipsis
                  className="w-8 h-5 text-[var(--primaryText)]"
                  strokeWidth={1.5}
                />
              </span>
              <div
                onClick={toggleEyeView}
                title={EyeView ? "Exit Full Screen" : "Full Screen"}
                className="aspect-square flex items-center justify-center w-full text-[var(--primaryText)] hover:bg-[var(--primaryBackground)] rounded cursor-pointer"
              >
                {EyeView ? (
                  <View className="w-6 h-6" strokeWidth={1.5} />
                ) : (
                  <Eye className="w-6 h-6" strokeWidth={1.5} />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Toggle - Database/Backend */}
      {!EyeView && <ViewToggle />}

      {/* Fill remaining vertical space */}
      <div className="flex flex-1 w-full overflow-hidden relative">
        <div className="flex-1 bg-[var(--primaryBackground)] relative">
          <AnimatePresence mode="wait" initial={false}>
            {isBackendView ? (
              <motion.div
                key="backend"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{
                  type: "tween",
                  ease: [0.4, 0, 0.2, 1],
                  duration: 0.4,
                }}
                className="absolute inset-0"
              >
                <BackendView />
              </motion.div>
            ) : (
              <motion.div
                key="database"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{
                  type: "tween",
                  ease: [0.4, 0, 0.2, 1],
                  duration: 0.4,
                }}
                className="absolute inset-0"
              >
                <WorkSpaceCanvas
                  drawerOpen={isDrawerOpen}
                  setDrawerOpen={setIsDrawerOpen}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {/* Toolbar - Only show in Database view, not in Backend view */}
      {!isBackendView && (
        <div className="absolute top-20 left-30 overflow-hidden px-2 bg-transparent">
          <WorkSpaceToolBarTop
            onGenerateCode={() => generateCodeFromTasks(projectId)}
            onSave={onSave}
            onDelete={onDelete}
            onEyeView={toggleEyeView}
            onVersionControl={onVersionControl}
            isDrawerOpen={isDrawerOpen}
            setIsDrawerOpen={setIsDrawerOpen}
            isEyeView={EyeView}
          />
        </div>
      )}

      <PanelProvider>
        {/* Panels - Only show in Database view, not in Backend view */}
        {!isBackendView && showSRSOverlay && (
          <DraggableResizablePanel
            title="Generate Software Requirements Specification"
            storageKey="SRS window"
            className="z-[999]"
            defaultPos={{
              width: 600,
              height: 500,
              zIndex: zMap["srs"] ?? (topPanel === "srs" ? zBase + 10 : zBase),
              x: 100,
              y: 100,
            }}
            isResizable={true}
            onClose={() => setShowSRSOverlay(false)}
            onFocus={() => bringToFront("srs")}
            bounds={{
              top: 10,
              left: 10,
              right: window.innerWidth - 10,
              bottom: window.innerHeight - 10,
            }}
          >
            <SRSPanel
              toggleSRSOverlay={() => setShowSRSOverlay(!showSRSOverlay)}
              onExtractTasks={extractTasksFromSRS}
              isLoading={isExtracting}
              error={extractionError || undefined}
            />
          </DraggableResizablePanel>
        )}


        {!isBackendView && showChatOverlay && (
          <DraggableResizablePanel
            title="AI Assistant"
            storageKey="Chat Workspace"
            defaultPos={{
              width: 500,
              height: 500,
              zIndex:
                zMap["chat"] ?? (topPanel === "chat" ? zBase + 10 : zBase),
              x: window.innerWidth - 820, // 20px from right
              y: window.innerHeight - 650, // 20px from bottom (based on height)
            }}
            isResizable={true}
            onFocus={() => bringToFront("chat")}
            onClose={() => setShowChatOverlay(false)}
            bounds={{
              top: 10,
              left: 10,
              right: window.innerWidth - 10,
              bottom: window.innerHeight - 10,
            }}
          >
            <ChatContent projectId={projectId} />
          </DraggableResizablePanel>
        )}

        {/* Add MinimizedPanels component inside PanelProvider */}
        <MinimizedPanels />
      </PanelProvider>

      {isSettingsModalOpen && (
        <WorkspaceSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          initialSection={settingsActiveSection}
        />
      )}

      {/* Model Template Modal */}
      {isModelTemplateModalOpen && (
        <ModelTemplateModal
          isOpen={isModelTemplateModalOpen}
          onClose={() => setIsModelTemplateModalOpen(false)}
          onImport={handleImportModels}
          existingModelNames={modelNodes.map((node) => node.data.name)}
        />
      )}
    </div>
  );
};

export default Workspace;
