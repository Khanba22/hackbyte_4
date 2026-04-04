"use client";
import React, { useState } from 'react';
import {
  ReactFlow,
  Controls,
  Panel,
  type NodeOrigin,
  ConnectionLineType,
  MiniMap,
  Background,
  ReactFlowProvider,
  useReactFlow,
  type Node
} from '@xyflow/react';
 
// Import React Flow styles
import '@xyflow/react/dist/style.css';
import { useFlow } from '@/context/FlowContext';
import ModelNode from '../flow/CustomNodes/ModelNode';
// import { generateConstellationSchema } from '../../../codeGenerator/utils/constellationSchemaAlgo';
// import testResponse from '@/data/testResponse.json';
 
// Node origin to be in the center of a node
const nodeOrigin: NodeOrigin = [0.5, 0.5];
const connectionLineStyle = { stroke: '#F6AD55', strokeWidth: 3 };
const defaultEdgeOptions = { style: connectionLineStyle, type: 'default' };

// Define the node types
const nodeTypes = {
  custom: ModelNode
};

type NodeDrawerProps = {
  nodes: Node[];
  onNodeClick: (nodeId: string) => void;
  open: boolean;
  onClose: () => void;
};

function NodeDrawer({ nodes, onNodeClick, open, onClose }: NodeDrawerProps) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: open ? 0 : -260,
        width: 260,
        height: '100vh',
        background: '#222',
        color: 'white',
        boxShadow: '-2px 0 8px rgba(0,0,0,0.2)',
        transition: 'right 0.3s',
        zIndex: 20,
        overflowY: 'auto',
        padding: '1rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontWeight: 'bold', fontSize: 18 }}>Nodes</span>
        <button onClick={onClose} style={{ color: 'white', background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' }}>×</button>
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {nodes.map((node) => (
          <li key={node.id} style={{ marginBottom: 12 }}>
            <button
              style={{
                width: '100%',
                background: '#333',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                padding: '8px 12px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onClick={() => onNodeClick(node.id)}
            >
              {String(node.data?.label ?? node.data?.name ?? node.id)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CanvasWithDrawer() {
  const { nodes, edges, onNodesChange, onEdgesChange, addNode } = useFlow();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const reactFlowInstance = useReactFlow();

  // Focus viewport on node by id
  const focusNode = (nodeId: string) => {
    const node = reactFlowInstance.getNode(nodeId);
    if (node) {
      // Get the bounding box for this node
      const bounds = reactFlowInstance.getNodesBounds([node]);
      // Fit the node in the viewport with padding
      reactFlowInstance.fitBounds(bounds, { padding: .6, duration: 500 });
      setDrawerOpen(false);
    }
  };

  // Minimap click handler
  const handleMiniMapClick = (_event: React.MouseEvent<Element, MouseEvent>, position: { x: number; y: number }) => {
    const { zoom } = reactFlowInstance.getViewport();
    reactFlowInstance.setCenter(position.x, position.y, { zoom, duration: 500 });
  };

  return (
    <div className="h-screen w-full" style={{ position: 'relative' }}>
      <button
        className={`group fixed top-2/5 z-30 p-0 border-none outline-none bg-transparent cursor-pointer transition-[right] duration-300 ${drawerOpen ? 'right-[270px] animate-floatRight' : 'right-2 animate-floatLeft'}`}
        onClick={() => setDrawerOpen((o) => !o)}
        aria-label={drawerOpen ? 'Close drawer' : 'Open drawer'}
      >
        <span
          className={`inline-block text-4xl font-bold bg-black text-white px-2 rounded-[10px] leading-none transition-transform duration-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)] select-none group-hover:drop-shadow-[0_4px_8px_rgba(124,58,237,0.5)] group-hover:scale-110 ${drawerOpen ? 'translate-x-[2px]' : '-translate-x-[2px]'}`}
        >
          {drawerOpen ? '>' : '<'}
        </span>
      </button>
      {/* Tailwind custom animation classes */}
      <style>{`
        @keyframes floatLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-5px); }
        }
        @keyframes floatRight {
          0% { transform: translateX(0); }
          100% { transform: translateX(5px); }
        }
        .animate-floatLeft {
          animation: floatLeft 1.5s infinite alternate;
        }
        .animate-floatRight {
          animation: floatRight 1.5s infinite alternate;
        }
      `}</style>
      <NodeDrawer
        nodes={nodes}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNodeClick={focusNode}
      />
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeOrigin={nodeOrigin}
        defaultEdgeOptions={defaultEdgeOptions}
        connectionLineStyle={connectionLineStyle}
        connectionLineType={ConnectionLineType.Straight}
        nodeTypes={nodeTypes}
        minZoom={1e-6}
        maxZoom={1e6}
      >
        <Controls showInteractive={false} />
        <MiniMap
          position="top-left"
          bgColor="#ffffff"
          maskColor="#7c3aed33"
          pannable
          zoomable
          nodeColor={(node)=>{
            return node.data?.theme as string ?? '#f472b6';
          }}
          onClick={handleMiniMapClick}
        />
        <Background color="black" gap={16} />
        <Panel position="top-right">
          <button
            onClick={addNode}
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Add Node
          </button>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export default function WorkSpaceCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasWithDrawer />
    </ReactFlowProvider>
  );
}