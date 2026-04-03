import React from 'react';
import { Layers, Image, Type, Square, Circle, PenTool, Palette } from 'lucide-react';

const WorkSpaceSideBar = () => {
  return (
    <div className="h-full w-full bg-gray-50 flex flex-col">
      {/* Tools section */}
      <div className="p-4">
        <h2 className="text-sm font-medium text-gray-500 mb-3">TOOLS</h2>
        <div className="space-y-2">
          {[
            { icon: <Layers size={16} />, label: 'Layers' },
            { icon: <Image size={16} />, label: 'Images' },
            { icon: <Type size={16} />, label: 'Text' },
            { icon: <Square size={16} />, label: 'Shapes' },
            { icon: <Circle size={16} />, label: 'Icons' },
            { icon: <PenTool size={16} />, label: 'Draw' },
            { icon: <Palette size={16} />, label: 'Colors' },
          ].map((item, index) => (
            <button 
              key={index} 
              className="flex items-center w-full p-2 rounded-md hover:bg-gray-200 text-gray-700"
            >
              <span className="mr-3 text-gray-500">{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent section */}
      <div className="p-4 border-t border-gray-200 mt-2">
        <h2 className="text-sm font-medium text-gray-500 mb-3">RECENT</h2>
        <div className="space-y-2">
          {['Project Alpha', 'Homepage Design', 'Logo Concepts'].map((item, index) => (
            <div key={index} className="p-2 text-sm text-gray-700 hover:bg-gray-200 rounded-md cursor-pointer">
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WorkSpaceSideBar
