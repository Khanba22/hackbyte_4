"use client";
import { createContext, useState } from "react";

interface WorkSpaceContextProps {
  children: React.ReactNode;
}

const WorkSpaceContext = createContext({
  workspace: {
    id: "",
    name: "",
    description: "",
    ownerId: "",
    createdAt: "",
    updatedAt: "",
    members: [],
    boards: [],
  },
  setWorkspace: (workspace: any) => {},
});

export const WorkSpaceContextProvider = ({
  children,
}: WorkSpaceContextProps) => {
  const [workspace, setWorkspace] = useState({
    id: "",
    name: "",
    description: "",
    ownerId: "",
    createdAt: "",
    updatedAt: "",
    members: [],
    boards: [],
  });

  return (
    <WorkSpaceContext.Provider value={{ workspace, setWorkspace }}>
      {children}
    </WorkSpaceContext.Provider>
  );
};
