import { Property } from "@/interfaces/Property";
import { SetStateAction } from "react";
import { CustomNode } from "@/interfaces/CustomNode";

export const createNewNode = (
  newNodeId: string,
  prevNodes: CustomNode[],
  setNodes: React.Dispatch<SetStateAction<CustomNode[]>>,
  addEdge: (source: string, target: string, property?: string) => void
) => {
  const newNode: CustomNode = {
    id: newNodeId,
    type: "custom",
    position: {
      x: 500,
      y: 500,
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