import React from 'react';
import { Undo, Redo, ZoomIn, ZoomOut, Save, Eye, Box, Trash2 } from 'lucide-react';

const WorkSpaceToolBar = () => {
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
        <button className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-sm font-medium">
          Publish
        </button>
      </div>
    </div>
  );
};

export default WorkSpaceToolBar;