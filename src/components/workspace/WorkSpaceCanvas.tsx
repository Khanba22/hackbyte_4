// WorkSpaceCanvas component
import React from 'react';
import { Grid } from 'lucide-react';

const WorkSpaceCanvas = () => {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gray-50 p-6">
      <div className="w-full h-full bg-white rounded-lg border border-gray-200 shadow-sm flex items-center justify-center">
        <div className="text-center text-gray-400 flex flex-col items-center">
          <Grid size={48} className="mb-2 opacity-50" />
          <p className="text-sm">Canvas Area</p>
          <p className="text-xs mt-1">Drag and drop elements here</p>
        </div>
      </div>
    </div>
  );
};

export default WorkSpaceCanvas;