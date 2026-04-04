"use client"
import { createContext, useContext, useState } from "react";

import DashBoardContextInterface from "@/interfaces/DashBoardContextInterface";

const DashboardContext = createContext<DashBoardContextInterface>({
    isSideBarOpen: false,
    setIsSideBarOpen: () => {},
});

export const DashboardContextProvider = ({children}: {children: React.ReactNode}) => { 
    const [isSideBarOpen, setIsSideBarOpen] = useState(false);
    return <DashboardContext.Provider value={{isSideBarOpen, setIsSideBarOpen}}>{children}</DashboardContext.Provider>
}

const useDashboard = ()=>{
    const context = useContext(DashboardContext);
    if(!context){
        throw new Error("useDashboard must be used within a DashboardContextProvider");
    }
    return context;
}

export default useDashboard