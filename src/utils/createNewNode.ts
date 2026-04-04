import { Property } from "@/interfaces/Property";
import { SetStateAction } from "react";
import { ModelNode } from "@/interfaces/NodeInterfaces/ModelNode";

export const createNewNode = (
  newNodeId: string,
  prevNodes: ModelNode[],
  setNodes: React.Dispatch<SetStateAction<ModelNode[]>>,
  addEdge: (source: string, target: string, property?: string) => void,
  nodeName?: string,
  theme?: string,
  position?: { x: number, y: number },
) => {
  // Place nodes in a circle with increased spacing (radius grows with node count)
  const spacing = 400; // Distance between nodes
  const count = prevNodes.length;
  const angle = (2 * Math.PI * count) / Math.max(1, 8); // Spread up to 8 nodes in a circle, then overlap
  const radius = spacing + count * 20; // Radius increases with node count
  const centerX = 600;
  const centerY = 300;
  const x = position?.x ?? (centerX + radius * Math.cos(angle));
  const y = position?.y ?? (centerY + radius * Math.sin(angle));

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
      addEdge: () => {},
      addProperty: (name: string, type: string, reference: string) => {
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
                      },
                    ],
                  },
                }
              : node
          )
        );

        // Create edge if this is an ObjectId reference
        if (type === "ObjectId" && reference) {
          const targetNode = prevNodes.find(
            (node) => node.data.name === reference
          );
          if (targetNode?.id) {
            // Use the property ID as the source handle and the target node's center as the target
            addEdge(
              newNodeId, // source node
              targetNode.id, // target node
              name // source handle (the property)
            );
          }
        }
      },
      updateNodeName: (nodeId: string, name: string) => {
        setNodes((nodes) =>
          nodes.map((node) =>
            node.id === nodeId
              ? { ...node, data: { ...node.data, name } }
              : node
          )
        );
      },
      removeProperty: (propertyName: string) => {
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
      },
      updateProperty: (nodeId: string, newProperty: Property[]) => {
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
      },
    },
  };

  return newNode;
};
