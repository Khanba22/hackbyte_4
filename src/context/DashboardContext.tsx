"use client";
import { createContext, useContext, useState, useCallback, useMemo, ReactNode } from "react";
import DashboardContextInterface from "@/interfaces/contextInterfaces/DashboardContextInterface";

// ==================== CONSTANTS ====================
const CONTEXT_ERROR_MESSAGE = "useDashboard must be used within a DashboardContextProvider";

// ==================== DEFAULT VALUES ====================
const DEFAULT_CONTEXT_VALUE: DashboardContextInterface = {
  isSideBarOpen: false,
  setIsSideBarOpen: () => {},
};

// ==================== TYPES ====================
interface DashboardProviderProps {
  children: ReactNode;
}

// ==================== CONTEXT CREATION ====================
const DashboardContext = createContext<DashboardContextInterface>(DEFAULT_CONTEXT_VALUE);

// ==================== CONTEXT PROVIDER ====================
export const DashboardContextProvider = ({ children }: DashboardProviderProps) => {
  // ==================== STATE ====================
  const [isSideBarOpen, setIsSideBarOpen] = useState<boolean>(false);

  // ==================== SIDEBAR HANDLERS ====================
  const toggleSidebar = useCallback(() => {
    setIsSideBarOpen(prev => !prev);
  }, []);

  const openSidebar = useCallback(() => {
    setIsSideBarOpen(true);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSideBarOpen(false);
  }, []);

  // ==================== CONTEXT VALUE ====================
  const contextValue = useMemo(() => ({
    // State
    isSideBarOpen,
    
    // State setters
    setIsSideBarOpen,
    
    // Helper methods
    toggleSidebar,
    openSidebar,
    closeSidebar,
  }), [isSideBarOpen, toggleSidebar, openSidebar, closeSidebar]);

  // ==================== RENDER ====================
  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
};

// ==================== CUSTOM HOOK ====================
const useDashboard = (): DashboardContextInterface => {
  const context = useContext(DashboardContext);
  
  if (!context) {
    throw new Error(CONTEXT_ERROR_MESSAGE);
  }
  
  return context;
};

// ==================== EXPORTS ====================
export { DashboardContext };
export default useDashboard;