import React from 'react';
import { ChevronLeft, Save, Share2, Settings, HelpCircle } from 'lucide-react';

const WorkSpaceHeaderBar = () => {
  return (
    <div className='h-16 w-full bg-white flex items-center justify-between px-4'>
      <div className="flex items-center">
        <button className="flex items-center text-gray-700 hover:text-gray-900 mr-4">
          <ChevronLeft size={18} className="mr-1" />
          <span className="font-medium">Back</span>
        </button>
        <h1 className="text-lg font-medium text-gray-900">Project Workspace</h1>
      </div>

      <div className="flex items-center space-x-3">
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Save size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Share2 size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <Settings size={18} />
        </button>
        <button className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
          <HelpCircle size={18} />
        </button>
        <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center ml-3">
          <span className="text-sm font-medium">US</span>
        </div>
      </div>
    </div>
  );
};

export default WorkSpaceHeaderBar;