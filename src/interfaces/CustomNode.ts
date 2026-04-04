import { Node } from "@xyflow/react";
import { NodeData } from "./NodeData";
export interface CustomNode extends Node {
  type: "custom"; // Custom node type
  data: NodeData;
}
