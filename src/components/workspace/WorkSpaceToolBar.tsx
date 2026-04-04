"use client"
import React from 'react';
import { Undo, Redo, ZoomIn, ZoomOut,  Eye, Box, Trash2 } from 'lucide-react';
import { useFlow } from '@/context/FlowContext';
import { Property } from '@/interfaces/Property';
import { Model } from '@/interfaces/Model';
// import { exampleUsage } from '../../../test';

const WorkSpaceToolBar = () => {

  const {nodes,edges,metaData} = useFlow()

  const handleCodeGeneration = async () => {
    console.log(JSON.stringify(nodes))
    console.log(JSON.stringify(edges))
    const models: Model[] = nodes.map(node => ({
      name: node.data.name,
      properties: node.data.properties as Property[],
      options: { timestamps: true }
    }));
    console.log("models",models);
    const res = await fetch("/api/node/mongo", {
      method: "POST",
      body: JSON.stringify({
        projectName:"test-project",
        models,
        metaData
      })
    });
    const blob = await res.blob();

    // Create a link and trigger download
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'generated-code.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);

    // exampleUsage();
  }

  return (
    <div className="h-16 w-full bg-white flex items-center justify-between px-6">
      <div className="flex items-center space-x-4">
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Undo size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Redo size={18} />
        </button>
        <div className="h-4 border-r border-gray-200 mx-2"></div>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <ZoomIn size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <ZoomOut size={18} />
        </button>
        <span className="text-sm text-gray-500">100%</span>
      </div>

      <div className="flex items-center space-x-4">
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Eye size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Box size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Trash2 size={18} />
        </button>
        <button onClick={handleCodeGeneration} className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-medium">
          Generate Code
        </button>
      </div>
    </div>
  );
};

export default WorkSpaceToolBar;