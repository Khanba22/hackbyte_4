"use client";
import { FlowInterface } from "@/interfaces/FlowInterface";
import {
  createContext,
  useState,
  ReactNode,
  useContext,
  useCallback,
} from "react";
import {
  Edge,
  NodeChange,
  EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  Connection,
  addEdge as reactFlowAddEdge,
} from "@xyflow/react";
import { CustomNode } from "@/interfaces/CustomNode";
import { createNewNode } from "@/utils/createNewNode";

export const FlowContext = createContext<
  FlowInterface & {
    onConnect: (params: Connection) => void;
  }
>({
  nodes: [],
  edges: [],
  onNodesChange: () => {},
  addNode: () => {},
  removeNode: () => "",
  addEdge: () => {},
  removeEdge: () => "",
  onEdgesChange: () => {},
  onConnect: () => {},
});

export const FlowContextProvider = ({ children }: { children: ReactNode }) => {
  const [nodes, setNodes] = useState<CustomNode[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  const onNodesChange = useCallback((changes: NodeChange<CustomNode>[]) => {
    setNodes((prevNodes) => applyNodeChanges<CustomNode>(changes, prevNodes));
  }, []);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds));
  }, []);

  const onConnect = useCallback((params: Connection) => {
    alert("Trying To Add an Edge");
    setEdges((eds) =>
      reactFlowAddEdge(
        {
          ...params,
          animated: true,
          style: { stroke: "#0ea5e9" },
        },
        eds
      )
    );
  }, []);

  const addEdge = useCallback((from: string, to: string, property?: string) => {
    const propertyId = `${from}-${property}`;
    console.log(`Adding Edge from ${from} To ${to} ${propertyId}`)
    if (!from || !to) alert(`Invalid From ${from} TO ${to}`);
    const newEdge: Edge = {
      id: `e${from}-${to}-${Math.random() * 100000}`,
      source: from,
      target: to,
      targetHandle: `${to}-target-center`,
      animated: true,
      style: { stroke: "#0ea5e9" },
      sourceHandle: propertyId,
    };
    console.log(newEdge);
    setEdges((eds) => [...eds, newEdge]);
  }, []);

  const addNode = useCallback(() => {
    setNodes((prevNodes: CustomNode[]) => {
      const newNodeId = `${prevNodes.length + 1}`;
      const newNode: CustomNode = createNewNode(
        newNodeId,
        prevNodes,
        setNodes,
        addEdge
      );
      return [...prevNodes, newNode];
    });
  }, []);

  const removeNode = useCallback((id: string) => {
    setNodes((nds) => nds.filter((node) => node.id !== id));
    setEdges((eds) =>
      eds.filter((edge) => edge.source !== id && edge.target !== id)
    );
    return id;
  }, []);

  const removeEdge = useCallback((id: string) => {
    setEdges((eds) => eds.filter((edge) => edge.id !== id));
    return id;
  }, []);

  return (
    <FlowContext.Provider
      value={{
        nodes,
        edges,
        addNode,
        removeNode,
        addEdge,
        removeEdge,
        onNodesChange,
        onEdgesChange,
        onConnect,
      }}
    >
      {children}
    </FlowContext.Provider>
  );
};

export default FlowContext;

export const useFlow = () => {
  return useContext(FlowContext);
};
