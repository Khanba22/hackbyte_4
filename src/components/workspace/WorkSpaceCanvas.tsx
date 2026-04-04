"use client";
import React from 'react';
import {
  ReactFlow,
  Controls,
  Panel,
  type NodeOrigin,
  ConnectionLineType,
  MiniMap,
  Background
} from '@xyflow/react';
 
// Import React Flow styles
import '@xyflow/react/dist/style.css';
import { useFlow } from '@/context/FlowContext';
import ModelNode from '../flow/CustomNodes/ModelNode';
 
// Node origin to be in the center of a node
const nodeOrigin: NodeOrigin = [0.5, 0.5];
const connectionLineStyle = { stroke: '#F6AD55', strokeWidth: 3 };
const defaultEdgeOptions = { style: connectionLineStyle, type: 'default' };

// Define the node types
const nodeTypes = {
  custom: ModelNode
};
 
function WorkSpaceCanvas() {
  const { nodes, edges, onNodesChange, onEdgesChange, addNode } = useFlow();
 
  return (
    <div className="h-screen w-full">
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
      >
        <Controls showInteractive={false} />
        <MiniMap position="top-left" bgColor='#151515' />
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
 
export default WorkSpaceCanvas;