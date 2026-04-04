import React from 'react';
import { Menu, Search, Bell, ChevronDown } from 'lucide-react';

const Navbar = () => {
  return (
    <div className="h-14 w-full bg-white border-b border-gray-200 text-gray-800 flex items-center justify-between px-6">
      <div className="flex items-center">
        <button className="p-2 mr-2 rounded-md hover:bg-gray-100">
          <Menu size={18} />
        </button>
        <span className="font-medium text-lg">Workspace</span>
      </div>
      
      <div className="flex items-center">
        <div className="relative mr-4">
          <input 
            type="text" 
            placeholder="Search..." 
            className="pl-8 pr-4 py-1 rounded-md bg-gray-100 text-sm border border-transparent focus:border-gray-300 focus:outline-none"
          />
          <Search size={16} className="absolute left-2 top-2 text-gray-400" />
        </div>
        
        <button className="p-2 rounded-md hover:bg-gray-100 relative">
          <Bell size={18} />
          <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
        </button>
        
        <div className="flex items-center ml-4">
          <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
            <span className="text-sm font-medium">US</span>
          </div>
          <ChevronDown size={16} className="ml-1 text-gray-400" />
        </div>
      </div>
    </div>
  );
};

export default Navbar;