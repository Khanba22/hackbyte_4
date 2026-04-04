"use client";
import React, { useState } from "react";
import {
  ReactFlow,
  Controls,
  type NodeOrigin,
  ConnectionLineType,
  MiniMap,
  Background,
  ReactFlowProvider,
  useReactFlow,
  type Node,
} from "@xyflow/react";

// Import React Flow styles
import "@xyflow/react/dist/style.css";
import { useFlow } from "@/context/FlowContext";
import { useTheme } from "@/context/ThemeContext";
import ModelNodeComponent from "./databasemodeling/ModelNode";
import { ModelNodeInterface } from "@/interfaces/uiNodeInterfaces/ModelNodeInterface";
import { X } from "lucide-react";
import CustomControls from "./Canvas/Controller";

// Node origin uses top-left so stored positions are respected as-is
const nodeOrigin: NodeOrigin = [0, 0];
const connectionLineStyle = { stroke: "#F6AD55", strokeWidth: 3 };
const defaultEdgeOptions = { style: connectionLineStyle, type: "default" };

// Define the node types
const nodeTypes = {
  database_model: ModelNodeComponent,
};

type NodeDrawerProps = {
  nodes: ModelNodeInterface[];
  onNodeClick: (nodeId: string) => void;
  open: boolean;
  onClose: () => void;
};

function NodeDrawer({ nodes: modelNodes, onNodeClick, open, onClose }: NodeDrawerProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Trim and set the search term
    setSearchTerm(e.target.value.trim());
  };

  // Helper function to calculate the length of the Longest Common Subsequence
  // between two strings.
  const calculateLCSLength = (str1: string, str2: string): number => {
    const m = str1.length;
    const n = str2.length;
    // Initialize a 2D array (m+1 rows, n+1 columns)
    const dp: number[][] = Array(m + 1)
      .fill(0)
      .map(() => Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          // Characters match, extend the LCS
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          // Characters don't match, take the max from top or left
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    // The bottom-right cell contains the length of the LCS
    return dp[m][n];
  };

  const filteredModelNodes = modelNodes.filter((node) => {
    const trimmedSearchTerm = searchTerm.trim();

    if (!trimmedSearchTerm) {
      return true; // Show all nodes if search term is empty or only whitespace
    }

    const nodeName = String(node.data?.name ?? node.data?.label ?? "")
      .trim()
      .toLowerCase();
    const search = trimmedSearchTerm.toLowerCase();

    if (nodeName.includes(search)) {
      return true;
    }

    // 2. LCS Check: Calculate the length of the Longest Common Subsequence
    const lcsLength = calculateLCSLength(nodeName, search);
    const minLCSLength = Math.ceil(search.length * 0.6);

    return lcsLength >= minLCSLength;
  });

  const clearSearch = () => {
    setSearchTerm("");
  };
  const { colors } = useTheme();

  return (
    <div
      className={`fixed top-0 ${open ? "right-0" : "-right-72"
        } w-72 h-screen z-20 transition-[right] duration-300`}
    >
      <div
        className={`h-full p-4 border shadow-xl backdrop-blur-md rounded bg-[var(--primaryBackground)]`} // background
      // style={{ borderColor: colors.border, boxShadow: colors.shadow }}
      >
        <div className="flex items-center justify-between mb-4">
          <span
            className={`font-semibold text-lg text-color-[${colors.text.primary}]`}
          >
            Models
          </span>
          <button
            onClick={onClose}
            className={`hover:opacity-80 transition text-color-[${colors.text.secondary}]`}
            aria-label="Close drawer"
          >
            <X />
          </button>
        </div>

        <div className="relative mb-3">
          <input
            type="text"
            // Update onChange to use the new handler
            onChange={handleSearchChange}
            value={searchTerm} // Set the input value to the state
            placeholder="Search models..."
            className={`w-full text-sm px-3 py-2 rounded-md border focus:outline-none focus:ring-2 text-color-[${colors.text.primary}] bg-color-[${colors.background.dark}]`}
            style={{ borderColor: colors.border }}
          />
          {/* 4. Conditionally render the clear search button (X) */}
          {searchTerm && (
            <button
              onClick={clearSearch}
              className={`absolute right-0 top-1/2 -translate-y-1/2 mr-3 text-color-[${colors.text.secondary}] hover:text-color-[${colors.text.primary}] transition`}
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <ul className="space-y-2 overflow-y-auto h-[calc(100vh-120px)] pr-1">
          {filteredModelNodes.length > 0 ? (
            filteredModelNodes.map((node) => (
              <li key={node.id}>
                <button
                  className={`w-full text-left px-3 py-2 rounded-lg border shadow-sm transition bg-color-[${colors.background.light}] text-color-[${colors.text.primary}]`}
                  style={{
                    borderColor: colors.border,
                    boxShadow: colors.dropShadow as any,
                  }}
                  onClick={() => onNodeClick(node.id)}
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate font-medium">
                      {String(node.data?.label ?? node.data?.name ?? node.id)}
                    </span>
                    <span
                      className="ml-2 inline-block w-3 h-3 rounded"
                      style={{
                        background: (node.data as any)?.theme ?? colors.primary,
                      }}
                    />
                  </div>
                </button>
              </li>
            ))
          ) : (
            <li
              className={`text-center py-4 text-color-[${colors.text.secondary}]`}
            >
              No models found for "{searchTerm}"
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function CanvasWithDrawer({
  drawerOpen,
  setDrawerOpen,
}: {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}) {
  const { modelNodes, edges, onNodesChange, onEdgesChange } = useFlow();
  const { colors } = useTheme();
  const reactFlowInstance = useReactFlow();

  // Focus viewport on node by id
  const focusNode = (nodeId: string) => {
    const node = reactFlowInstance.getNode(nodeId);
    if (node) {
      const bounds = reactFlowInstance.getNodesBounds([node]);
      reactFlowInstance.fitBounds(bounds, { padding: 0.6, duration: 500 });
      setDrawerOpen!(false);
    }
  };

  const handleMiniMapClick = (
    _event: React.MouseEvent<Element, MouseEvent>,
    position: { x: number; y: number }
  ) => {
    const { zoom } = reactFlowInstance.getViewport();
    reactFlowInstance.setCenter(position.x, position.y, {
      zoom,
      duration: 500,
    });
  };

  return (
    <div className="h-screen w-full " style={{ position: "relative" }}>
      <NodeDrawer
        nodes={modelNodes}
        open={drawerOpen!}
        onClose={() => setDrawerOpen!(false)}
        onNodeClick={focusNode}
      />
      <ReactFlow
        nodes={modelNodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeOrigin={nodeOrigin}
        defaultEdgeOptions={defaultEdgeOptions}
        connectionLineStyle={connectionLineStyle}
        connectionLineType={ConnectionLineType.Straight}
        nodeTypes={nodeTypes}
        onlyRenderVisibleElements={true}
        proOptions={{ hideAttribution: true }}
        minZoom={1e-6}
        maxZoom={1e6}
      >
        <CustomControls />
        <MiniMap
          position="bottom-right"
          bgColor="transparent"
          maskColor="#7c3aed33"
          // className="botto-0 left-[60px] w-fit flex"
          pannable
          zoomable
          nodeColor={(node) => {
            return (node.data?.theme as string) ?? colors.accent;
          }}
          onClick={handleMiniMapClick}
        />
        <Background color={colors.text.primary} gap={16} />
      </ReactFlow>
    </div>
  );
}

export default function WorkSpaceCanvas({
  drawerOpen,
  setDrawerOpen,
}: {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}) {
  return (
    <>
      <ReactFlowProvider>
        <CanvasWithDrawer
          drawerOpen={drawerOpen}
          setDrawerOpen={setDrawerOpen}
        />
      </ReactFlowProvider>
    </>
  );
}
