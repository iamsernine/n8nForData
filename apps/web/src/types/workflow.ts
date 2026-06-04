export interface WorkflowGraph {
  version: "1.0";
  nodes: GraphNode[];
  edges: GraphEdge[];
  viewport?: { x: number; y: number; zoom: number };
}

export interface GraphNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  parameters: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  source: { node: string; port: string };
  target: { node: string; port: string };
}
