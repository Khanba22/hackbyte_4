"use client";
import { FlowInterface } from "@/interfaces/FlowInterface";
import {
  createContext,
  useState,
  ReactNode,
  useContext,
  useCallback,
  SetStateAction,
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

const createNewNode = (
  newNodeId: string,
  prevNodes: CustomNode[],
  setNodes: React.Dispatch<SetStateAction<CustomNode[]>>
) => {
  const newNode: CustomNode = {
    id: newNodeId,
    type: "custom",
    position: {
      x: Math.random() * 1000,
      y: Math.random() * 1000,
    },
    data: {
      id: newNodeId,
      name: `New Node ${prevNodes.length + 1}`,
      label: `New Node ${prevNodes.length + 1} Schema`,
      properties: [],
      addProperty: () => {},
      updateNodeName: () => {},
      removeProperty: () => {},
      updateProperty: () => {},
    },
  };

  newNode.data.addProperty = (name: string, type: string) => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === newNodeId
          ? {
              ...node,
              data: {
                ...node.data,
                properties: [...node.data.properties, { name, type }],
              },
            }
          : node
      )
    );
  };

    newNode.data.updateNodeName = (nodeId: string, name: string) => {
        setNodes((nodes) =>
        nodes.map((node) =>
            node.id === nodeId ? { ...node, data: { ...node.data, name } } : node
        )
        );
    };

    newNode.data.removeProperty = (propertyName: string) => {
        setNodes((nodes) =>
        nodes.map((node) =>
            node.id === newNodeId
            ? {
                ...node,
                data: {
                ...node.data,
                properties: node.data.properties.filter(
                    (property) => property.name !== propertyName
                ),
                },
            }
            : node
        )
        );
    }
    newNode.data.updateProperty = (propertyName: string, type: string) => {
        setNodes((nodes) =>
        nodes.map((node) =>
            node.id === newNodeId
            ? {
                ...node,
                data: {
                ...node.data,
                properties: node.data.properties.map((property) =>
                    property.name === propertyName
                    ? { ...property, type }
                    : property
                ),
                },
            }
            : node
        )
        );
    };
  
    newNode.data.addEdge = (sourceId: string, targetModelName: string) => {
        setNodes((nodes) =>
        nodes.map((node) =>
            node.id === sourceId
            ? {
                ...node,
                data: {
                ...node.data,
                allModels: [
                    ...(node.data.allModels || []),
                    { name: targetModelName },
                ],
                },
            }
            : node
        )
        );
    }

  return newNode;
};

// Define initial nodes with the custom node type
const initialNodes: CustomNode[] = [
  {
    id: "1",
    type: "custom", // Using custom node type
    position: { x: 200, y: 200 },
    data: {
      id: "1",
      addProperty: () => {
        alert("Add Property");
      },
      updateNodeName: () => {},
      removeProperty: () => {},
      updateProperty: () => {},

      name: "User Model",
      label: "User Schema",
      properties: [
        { name: "username", type: "String" },
        { name: "email", type: "String" },
        { name: "password", type: "String" },
        { name: "createdAt", type: "Date" },
      ],
    },
  },
  {
    id: "2",
    type: "custom", // Using custom node type
    position: { x: 500, y: 200 },
    data: {
      id: "2",
      name: "Post Model",
      label: "Post Schema",
      properties: [
        { name: "title", type: "String" },
        { name: "content", type: "String" },
        { name: "author", type: "ObjectId" },
        { name: "createdAt", type: "Date" },
      ],
    },
  },
];

// Define initial edges
// const initialEdges: Edge[] = [
//   {
//     id: "e1-2",
//     source: "1",
//     target: "2",
//     animated: true,
//     style: { stroke: "#0ea5e9" },
//   },
// ];

export const FlowContext = createContext<
  FlowInterface & {
    onConnect: (params: Connection) => void;
  }
>({
  nodes: initialNodes,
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

  const addNode = useCallback(() => {
    setNodes((prevNodes: CustomNode[]) => {
      const newNodeId = `${prevNodes.length + 1}`;
      const newNode: CustomNode = createNewNode(newNodeId, prevNodes, setNodes);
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

  const addEdge = useCallback((from: string, to: string) => {
    const newEdge: Edge = {
      id: `e${from}-${to}`,
      source: from,
      target: to,
      animated: true,
      style: { stroke: "#0ea5e9" },
    };
    setEdges((eds) => [...eds, newEdge]);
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
