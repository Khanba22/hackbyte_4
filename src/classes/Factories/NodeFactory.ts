import { NodeFactoryInterface } from "@/interfaces/NodeInterfaces/NodeFactoryInterface";
import { ModelNode } from "@/interfaces/NodeInterfaces/ModelNode"; 
import React, { SetStateAction } from "react";
import { Property } from "@/interfaces/Property";

const createNewNode = (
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
  
          // Create edge if this is an Reference reference
          if (type === "Reference" && reference) {
            console.log(reference);
            const targetNode = prevNodes.find(
              (node) => {
                console.log(node.data.name)
                return node.data.name.toLowerCase() === reference.toLowerCase();
              }
            );
            // console.log("Adding BackRelation Property to ", targetNode);  
  
            if (targetNode?.id) {
              // targetNode.data.addProperty(newNode.data.name,"BackRelation","")
              addEdge(
                newNodeId, // source node
                targetNode.id, // target node
                name // source handle (the property)
              );
            }
          }
        },
        updateNodeName: (nodeId: string, name: string) => {
          // Sanitize the name to CamelCase: remove non-alphanumeric, split on non-word, capitalize, join
          const sanitizedName = name
            .replace(/[^a-zA-Z0-9_ ]/g, " ") // replace non-alphanumeric with space
            .split(/\s+/) // split on whitespace
            .filter(Boolean) // remove empty strings
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // capitalize
            .join(""); // join to CamelCase
  
          setNodes((nodes) =>
          {
            console.log(nodes)
            return nodes.map((node) =>
              node.id === nodeId
                ? { ...node, data: { ...node.data, name: sanitizedName } }
                : node
            )
          }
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
  
export class NodeFactory implements NodeFactoryInterface {
    generateNode({
        newNodeId,
        prevNodes,
        setNodes,
        addEdge,
        nodeName,
        theme,
        position,
    }: {
        newNodeId: string;
        prevNodes: ModelNode[];
        setNodes: React.Dispatch<SetStateAction<ModelNode[]>>;
        addEdge: (source: string, target: string, property?: string) => void;
        nodeName?: string;
        theme?: string;
        position?: { x: number; y: number };
    }): ModelNode {
        return createNewNode(
            newNodeId,
            prevNodes,
            setNodes,
            addEdge,
            nodeName,
            theme,
            position
        );
    }
}