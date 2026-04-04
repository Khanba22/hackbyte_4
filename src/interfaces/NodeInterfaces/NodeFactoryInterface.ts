import { ModelNode } from "./ModelNode";
import React, { SetStateAction } from "react";


export interface NodeFactoryInterface {
    generateNode: ({
        id,
        newNodeId,
        prevNodes,
        setNodes,
        addEdge,
        nodeName,
        theme,
        position,
    }: {
        id: string;
        newNodeId: string;
        prevNodes: ModelNode[];
        setNodes: React.Dispatch<SetStateAction<ModelNode[]>>;
        addEdge: (source: string, target: string, property?: string) => void;
        nodeName?: string;
        theme?: string;
        position?: { x: number; y: number };
    }) => ModelNode;
}