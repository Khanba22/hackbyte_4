import { Property } from "@/interfaces/Property";
import { SetStateAction } from "react";
import { ModelNode } from "@/interfaces/NodeInterfaces/ModelNode";

export const createNewNode = (
  newNodeId: string,
  prevNodes: ModelNode[],
  setNodes: React.Dispatch<SetStateAction<ModelNode[]>>,
  addEdge: (source: string, target: string, property?: string) => void,
  nodeName?:string,
  theme?:string
) => {
  // Generate random position within rectangular range of 200-400 width and height
  const x = 200 + Math.random() * 1000; // Random x from 200 to 400
  const y = 0 + Math.random() * 500; // Random y from 200 to 400

  const newNode: ModelNode = {
    id: newNodeId,
    type: "custom",
    position: {
      x,
      y,
    },
    data: {
      id: newNodeId,
      name: nodeName || `New Node ${prevNodes.length + 1}`,
      label: nodeName || `New Node ${prevNodes.length + 1} Schema`,
      properties: [],
      theme,
      addProperty: () => {},
      updateNodeName: () => {},
      removeProperty: () => {},
      updateProperty: () => {},
    },
  };

  newNode.data.addProperty = (name: string, type: string, reference: string) => {
    // Create a unique property ID to use as a source handle
    
    // Add the property to the node
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === newNodeId
          ? {
              ...node,
              data: {
                ...node.data,
                properties: [
                  ...node.data.properties, 
                  { 
                    name, 
                    type,
                    reference,
                  }
                ],
              },
            }
          : node
      )
    );
    
    // Create edge if this is an ObjectId reference
    if (type === 'ObjectId' && reference) {
      const targetNode = prevNodes.find((node) => node.data.name === reference);
      if (targetNode?.id) {
        // Use the property ID as the source handle and the target node's center as the target
        console.log(`Object Id Adding Property ${name}`)
        addEdge(
          newNodeId,       // source node
          targetNode.id,   // target node
          name,      // source handle (the property)
        );
      }
    }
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
  };
  
  newNode.data.updateProperty = (nodeId: string, newProperty: Property[]) => {
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                properties: newProperty,
              },
            }
          : node
      )
    );
  };

  return newNode;
};