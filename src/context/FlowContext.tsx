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
import { ModelNode } from "@/interfaces/NodeInterfaces/ModelNode";
import { createNewNode } from "@/utils/createNewNode";
import { Property } from "@/interfaces/Property";
import { MetaDataInterface } from "@/interfaces/MetaDataInterface";

const professionalBackgroundColors = [
  "#1e90ff", // Dodger Blue
  "#00b894", // Vibrant Teal
  "#ff7675", // Watermelon Pink
  "#fdcb6e", // Bright Mustard
  "#6c5ce7", // Vivid Indigo
  "#00cec9", // Aqua Cyan
  "#fab1a0", // Soft Coral
  "#0984e3", // Electric Blue
  "#e17055", // Tangerine
  "#ffeaa7", // Light Yellow (still works on white with bold text)
  "#d63031", // Bright Red
  "#e84393", // Neon Pink
  "#74b9ff", // Sky Blue
  "#55efc4", // Mint Green
  "#fd79a8", // Flamingo Pink
  "#a29bfe", // Soft Purple
  "#ff6b6b", // Coral Red
  "#00a8ff", // Azure Blue
  "#e67e22", // Carrot Orange
  "#2ecc71"  // Emerald Green
];



const defaultAuthProperties: Property[] = [
  {
    name: "name",
    type: "String",
    required: true,
  },
  {
    name: "email",
    type: "String",
    required: true,
    unique: true,
  },
  {
    name: "password",
    type: "String",
  },
  {
    name: "googleId",
    type: "String",
  },
  {
    name: "picture",
    type: "String",
  },
];

export const FlowContext = createContext<
  FlowInterface & {
    onConnect: (params: Connection) => void;
  }
>({
  nodes: [],
  edges: [],
  metaData: {} as MetaDataInterface,
  updateMetaData: () => {},
  onNodesChange: () => {},
  addNode: () => {},
  removeNode: () => "",
  addEdge: () => {},
  removeEdge: () => "",
  onEdgesChange: () => {},
  onConnect: () => {},
  addAuthentication: () => {},
});

export const FlowContextProvider = ({ children }: { children: ReactNode }) => {
  const [nodes, setNodes] = useState<ModelNode[]>([]);
  const [metaData, setMetaData] = useState<MetaDataInterface>({
    fileStorage: false,
    storageType: "Google Cloud",
    authentication: false,
    authenticationMethods: {
      emailPassword: false,
      googleAuth: false,
    },
  });
  const [edges, setEdges] = useState<Edge[]>([]);

  const onNodesChange = useCallback((changes: NodeChange<ModelNode>[]) => {
    setNodes((prevNodes) => applyNodeChanges<ModelNode>(changes, prevNodes));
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
    console.log(`Adding Edge from ${from} To ${to} ${propertyId}`);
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
    setNodes((prevNodes: ModelNode[]) => {
      const newNodeId = `${prevNodes.length + 1}`;
      const newNode: ModelNode = createNewNode(
        newNodeId,
        prevNodes,
        setNodes,
        addEdge,
        `New Node ${prevNodes.length + 1}`,
        professionalBackgroundColors[
          (prevNodes.length + 1) % professionalBackgroundColors.length
        ] // Cycle through colors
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

  const updateMetaData = (newData: MetaDataInterface) => {
    setMetaData({
      ...metaData,
      ...newData,
    });
  };

  const addAuthentication = () => {
    let userExists = false;
    setNodes((nodes) => {
      const updatedNodes = nodes.map((node) => {
        if (node.data.name === "User") {
          userExists = true;
          // Filter out properties that already exist in node.data.properties
          const existingPropertyNames = node.data.properties.map((p) => p.name);
          const propertiesToAdd = defaultAuthProperties.filter(
            (property) => !existingPropertyNames.includes(property.name)
          );
          return {
            ...node,
            data: {
              ...node.data,
              properties: [...node.data.properties, ...propertiesToAdd],
            },
          };
        }
        return node;
      });
      // If "User" node does not exist, add it with defaultAuthProperties
      if (!userExists) {
        const newNodeId = `${nodes.length + 1}`;
        const newNode: ModelNode = createNewNode(
          newNodeId,
          nodes,
          setNodes,
          addEdge,
          "User",
          professionalBackgroundColors[
            nodes.length % professionalBackgroundColors.length
          ]
        );
        // Add defaultAuthProperties to the new User node
        newNode.data.properties = [
          ...(newNode.data.properties || []),
          ...defaultAuthProperties,
        ];
        return [...updatedNodes, newNode];
      }
      return updatedNodes;
    });
  };

  return (
    <FlowContext.Provider
      value={{
        nodes,
        edges,
        metaData,
        updateMetaData,
        addNode,
        removeNode,
        addEdge,
        removeEdge,
        onNodesChange,
        onEdgesChange,
        onConnect,
        addAuthentication,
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
