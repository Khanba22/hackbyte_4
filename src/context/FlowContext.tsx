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
  XYPosition,
} from "@xyflow/react";
import { ModelNode } from "@/interfaces/NodeInterfaces/ModelNode";
import { Property } from "@/interfaces/Property";
import { MetaDataInterface } from "@/interfaces/MetaDataInterface";
// import testResponse from "@/data/testResponse.json";
import { Model as CGModel } from "../../codeGenerator/interfaces/Model";
import { NodeFactory } from "@/classes/Factories/NodeFactory";
import { generateConstellationSchema } from "@/utils/constellationSchemaAlgo";
import { getConstellationPositions } from "@/utils/getConsetllationPositions";
import {testModels} from "../../codeGenerator/test/TestModel"
import {testMetaData} from "../../codeGenerator/test/TestMetaData"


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
  "#2ecc71", // Emerald Green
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
  addNode: () => {
    const dummyNode: ModelNode = {
      id: "dummy",
      position: { x: 0, y: 0 },
      type: "custom",
      data: {
        id: "dummy",
        label: "Dummy",
        name: "",
        properties: [],
        addProperty: () => {},
        updateNodeName: () => {},
        addEdge: () => {},
        removeProperty: () => {},
        updateProperty: () => {},
      },
    };
    return dummyNode;
  },
  removeNode: () => "",
  addEdge: () => {},
  removeEdge: () => "",
  onEdgesChange: () => {},
  onConnect: () => {},
  addAuthentication: () => {},
  generateSchemaFromTemplate: () => {},
});

export const FlowContextProvider = ({ children }: { children: ReactNode }) => {
  const [nodes, setNodes] = useState<ModelNode[]>([]);
  const [metaData, setMetaData] = useState<MetaDataInterface>({
    fileStorage: false,
    storageType: "Google Cloud",
    databaseType: "postgresql",
    authentication: false,
    authenticationMethods: {
      emailPassword: false,
      googleAuth: false,
    },
    rateLimiterEnabled: false,
    corsEnabled: false,
    corsConfig: {
      allowCredentials: true,
      allowedHeaders: [],
      allowedMethods: [],
      allowedOrigins: [],
    },
    rateLimiterConfig: {
      windowMs: 15 * 60 * 1000,
      max: 100,
      standardHeaders: true,
      skipFailedRequests: false,
      maxRequests: 100,
      legacyHeaders: false,
      message: "Too many requests from this IP, please try again later",
    },
  });
  const [edges, setEdges] = useState<Edge[]>([]);
  const nodeFactory = new NodeFactory();

  const onNodesChange = useCallback((changes: NodeChange<ModelNode>[]) => {
    setNodes((prevNodes) => {
      let updatedNodes = applyNodeChanges<ModelNode>(changes, prevNodes);
      // Only apply repulsion if there are at least 2 nodes
      if (updatedNodes.length > 1) {
        updatedNodes = applyNodeRepulsion(updatedNodes);
      }
      return updatedNodes;
    });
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
    setEdges((eds) => [...eds, newEdge]);
  }, []);

  const addNode = () => {
    const newNodeId = `${nodes.length + 1}`;
    const newNode:ModelNode = nodeFactory.generateNode({
      newNodeId: newNodeId,
      prevNodes:nodes,
      theme:professionalBackgroundColors[
        (nodes.length + 1) % professionalBackgroundColors.length
      ],
      addEdge: addEdge,
      setNodes
    })
    
    setNodes((prevNodes: ModelNode[]) => {
      return [...prevNodes, newNode];
    });
  };

  // Utility to generate constellation positions

  const bulkAddNodes = (models: CGModel[]) => {
    // Generate constellation schema and positions
    const schema = generateConstellationSchema(models);
    const positions = getConstellationPositions(schema);
    const newNodes: ModelNode[] = [];
    models.forEach((model, index) => {
      const newNodeId = `${model.name}` || `${index}`;
      const pos = positions[model.name];
      const newNode: ModelNode = nodeFactory.generateNode(
        {
          newNodeId,
        prevNodes:[...nodes, ...newNodes],
        setNodes,
        addEdge,
        nodeName:model.name || `New Node ${index}`,
        theme:
        professionalBackgroundColors[
          (newNodes.length + 1) % professionalBackgroundColors.length
        ],
        position:pos // <-- pass position here
        }
      );
      newNodes.push(newNode);
    });
    setNodes((prevNodes: ModelNode[]) => {
      return [...prevNodes, ...newNodes];
    });
    return newNodes;
  };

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
        const newNode: ModelNode = nodeFactory.generateNode(
          {
            newNodeId,
          prevNodes:nodes,
          setNodes,
          addEdge,
          nodeName:"User",
          theme:professionalBackgroundColors[
            nodes.length % professionalBackgroundColors.length
          ]
          }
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

  const generateSchemaFromTemplate = async () => {
    const models = testModels as CGModel[];
    const metaData = testMetaData;
    setMetaData(metaData as MetaDataInterface);
    const newNodes = bulkAddNodes(models);
    newNodes.forEach((node, index) => {
      models[index].properties.forEach((property) => {
        node.data.addProperty(
          property.name,
          property.type,
          property.reference || ""
        );
      });
      node.data.updateProperty(node.data.id, models[index].properties);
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
        generateSchemaFromTemplate,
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

// Utility: Calculate distance between two points
function getDistance(a: XYPosition, b: XYPosition) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

// Utility: Repel nodes if they are too close
function applyNodeRepulsion(nodes: ModelNode[], minDistance = 250) {
  const newNodes = nodes.map((node) => ({ ...node }));
  for (let i = 0; i < newNodes.length; i++) {
    for (let j = i + 1; j < newNodes.length; j++) {
      const a = newNodes[i];
      const b = newNodes[j];
      if (!a.position || !b.position) continue;
      const dist = getDistance(a.position, b.position);
      if (dist < minDistance && dist > 0) {
        // Calculate repulsion vector
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const angle = Math.atan2(dy, dx);
        const move = (minDistance - dist) / 2;
        // Move each node away from the other
        a.position.x -= Math.cos(angle) * move;
        a.position.y -= Math.sin(angle) * move;
        b.position.x += Math.cos(angle) * move;
        b.position.y += Math.sin(angle) * move;
      }
    }
  }
  return newNodes;
}
