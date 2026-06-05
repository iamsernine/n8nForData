import type { Edge, Node } from "@xyflow/react";
import type { GraphEdge, GraphNode, WorkflowGraph } from "@/lib/api";
import { graphEdgeEndpoints } from "@/lib/edge-utils";
import { defaultParametersForType, TELEGRAM_ACTION_TYPE } from "@/lib/dynamic-ports";

const LEGACY_TELEGRAM_TRIGGER = "trigger.telegram";

/** Upgrade legacy trigger.telegram nodes on the live canvas (before validate/save). */
export function migrateFlowNodes(nodes: Node[]): Node[] {
  let changed = false;
  const next = nodes.map((node) => {
    const nodeType = (node.data as { nodeType?: string }).nodeType;
    if (nodeType !== LEGACY_TELEGRAM_TRIGGER) return node;
    changed = true;
    const parameters = (node.data as { parameters?: Record<string, unknown> }).parameters ?? {};
    return {
      ...node,
      data: {
        ...node.data,
        nodeType: TELEGRAM_ACTION_TYPE,
        category: "action",
        color: "#6366f1",
        label: "Telegram",
        parameters: {
          ...defaultParametersForType(TELEGRAM_ACTION_TYPE),
          ...parameters,
          operation: "trigger",
        },
      },
    };
  });
  return changed ? next : nodes;
}

export function migrateGraphNode(node: GraphNode): GraphNode {
  if (node.type !== LEGACY_TELEGRAM_TRIGGER) return node;
  return {
    ...node,
    type: TELEGRAM_ACTION_TYPE,
    parameters: {
      ...defaultParametersForType(TELEGRAM_ACTION_TYPE),
      ...node.parameters,
      operation: "trigger",
    },
  };
}

export function migrateGraph(graph: WorkflowGraph): WorkflowGraph {
  return { ...graph, nodes: graph.nodes.map(migrateGraphNode) };
}

const CATEGORY_COLORS: Record<string, string> = {
  trigger: "#f97316",
  action: "#6366f1",
  data: "#3b82f6",
  cleaning: "#06b6d4",
  transform: "#8b5cf6",
  ml: "#22c55e",
  eval: "#f59e0b",
  viz: "#ec4899",
};

export function catalogToCategory(type: string): string {
  return type.split(".")[0] ?? "data";
}

export function graphToFlow(graph: WorkflowGraph, catalog: Record<string, { label: string }>) {
  const migrated = migrateGraph(graph);
  const nodes: Node[] = migrated.nodes.map((n) => ({
    id: n.id,
    type: "workflowNode",
    position: n.position,
    data: {
      label: catalog[n.type]?.label ?? n.type,
      nodeType: n.type,
      category: catalogToCategory(n.type),
      parameters: n.parameters,
      color: CATEGORY_COLORS[catalogToCategory(n.type)] ?? "#64748b",
    },
  }));
  const edges: Edge[] = graph.edges.map((e) => ({
    id: e.id,
    source: e.source.node,
    target: e.target.node,
    sourceHandle: e.source.port,
    targetHandle: e.target.port,
    animated: true,
  }));
  return { nodes, edges };
}

export function flowToGraph(
  nodes: Node[],
  edges: Edge[],
  viewport = { x: 0, y: 0, zoom: 1 },
): WorkflowGraph {
  const graphNodes: GraphNode[] = nodes.map((n) => ({
    id: n.id,
    type: (n.data as { nodeType: string }).nodeType,
    position: n.position,
    parameters: (n.data as { parameters?: Record<string, unknown> }).parameters ?? {},
  }));
  const graphEdges: GraphEdge[] = edges.map((e) => {
    const end = graphEdgeEndpoints(e, nodes);
    return {
      id: e.id,
      source: { node: end.source, port: end.sourcePort },
      target: { node: end.target, port: end.targetPort },
    };
  });
  return migrateGraph({ version: "1.0", nodes: graphNodes, edges: graphEdges, viewport });
}

export function newNodeId(): string {
  return `node_${Math.random().toString(36).slice(2, 9)}`;
}
