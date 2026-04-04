"use client"
import React from 'react';
import { Menu, Search, Bell, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

const Navbar = () => {
  const { user, loading, logout } = useAuth();

  return (
    <div className="h-14 w-full bg-[var(--primaryBackground)] border-b border-gray-200 text-[var(--primaryText)] flex items-center justify-between px-6">
      <div className="flex items-center">
        <button className="p-2 mr-2 rounded-md hover:bg-gray-100">
          <Menu size={18} />
        </button>
        <span className="font-medium text-lg">Workspace</span>
      </div>
      
      <div className="flex items-center">
        {!loading && (user ? (
          <>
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
            
            <div className="flex items-center ml-4 group relative">
              <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center cursor-pointer">
                <span className="text-sm font-medium">{user.name.charAt(0).toUpperCase()}</span>
              </div>
              <ChevronDown size={16} className="ml-1 text-gray-400 cursor-pointer" />
              <div className="absolute right-0 top-full mt-2 w-48 bg-[var(--primaryBackground)] border border-gray-200 rounded-md shadow-lg py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none group-hover:pointer-events-auto z-10">
                <div className="px-4 py-2 text-sm text-[var(--primaryText)]">{user.name}</div>
                <button 
                  onClick={logout}
                  className="block w-full text-left px-4 py-2 text-sm text-[var(--primaryText)] hover:bg-gray-100"
                >
                  Logout
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center space-x-4">
            <Link href="/login" className="text-sm font-medium text-blue-600 hover:text-blue-800">
              Login
            </Link>
            <Link href="/register" className="text-sm font-medium text-[var(--primaryText)] bg-blue-600 px-3 py-1 rounded-md hover:bg-blue-700">
              Register
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Navbar;