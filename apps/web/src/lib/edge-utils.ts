import type { Connection, Edge, Node } from "@xyflow/react";

type EdgeWithAltHandles = Edge & {
  sourceHandleId?: string | null;
  targetHandleId?: string | null;
};

export function normalizeEdgeHandles(edge: Edge): {
  sourceHandle: string | null;
  targetHandle: string | null;
} {
  const e = edge as EdgeWithAltHandles;
  return {
    sourceHandle: e.sourceHandle ?? e.sourceHandleId ?? null,
    targetHandle: e.targetHandle ?? e.targetHandleId ?? null,
  };
}

export function normalizeConnectionHandles(conn: Connection): {
  sourceHandle: string | null;
  targetHandle: string | null;
} {
  const c = conn as Connection & {
    sourceHandleId?: string | null;
    targetHandleId?: string | null;
  };
  return {
    sourceHandle: c.sourceHandle ?? c.sourceHandleId ?? null,
    targetHandle: c.targetHandle ?? c.targetHandleId ?? null,
  };
}

export function nodeTypeOf(node: Node | undefined): string {
  return (node?.data as { nodeType?: string } | undefined)?.nodeType ?? "";
}

export function isTriggerSourceNode(node: Node | undefined): boolean {
  const nodeType = nodeTypeOf(node);
  if (nodeType === "trigger.manual" || nodeType === "trigger.telegram") return true;
  if (nodeType === "action.telegram") {
    const params = (node?.data as { parameters?: Record<string, unknown> } | undefined)?.parameters;
    return params?.operation !== "send" && params?.operation !== "send_csv";
  }
  return nodeType.startsWith("trigger.");
}

/** @deprecated use isTriggerSourceNode */
export function isTriggerNodeType(nodeType: string): boolean {
  return nodeType.startsWith("trigger.");
}

/** True when a trigger node is wired to this CSV Upload node (any direction / handle quirks). */
export function csvHasTriggerWire(csvNodeId: string, nodes: Node[], edges: Edge[]): boolean {
  for (const e of edges) {
    const src = nodes.find((n) => n.id === e.source);
    const tgt = nodes.find((n) => n.id === e.target);
    const srcType = nodeTypeOf(src);
    const tgtType = nodeTypeOf(tgt);
    const involvesCsv = e.source === csvNodeId || e.target === csvNodeId;
    if (!involvesCsv) continue;

    if (isTriggerSourceNode(src) || isTriggerSourceNode(tgt)) {
      return true;
    }

    const { sourceHandle, targetHandle } = normalizeEdgeHandles(e);
    if (e.target === csvNodeId && (targetHandle === "trigger" || sourceHandle === "trigger")) {
      return true;
    }
  }
  return false;
}

/** Canonical graph edge endpoints (trigger always sources CSV trigger input). */
export function graphEdgeEndpoints(
  edge: Edge,
  nodes: Node[],
): { source: string; sourcePort: string; target: string; targetPort: string } {
  const src = nodes.find((n) => n.id === edge.source);
  const tgt = nodes.find((n) => n.id === edge.target);
  const srcType = nodeTypeOf(src);
  const tgtType = nodeTypeOf(tgt);
  const { sourceHandle, targetHandle } = normalizeEdgeHandles(edge);

  if (isTriggerSourceNode(src) && tgtType === "data.csv_upload") {
    return {
      source: edge.source,
      sourcePort: sourceHandle ?? "trigger",
      target: edge.target,
      targetPort: targetHandle ?? "trigger",
    };
  }
  if (srcType === "data.csv_upload" && isTriggerSourceNode(tgt)) {
    return {
      source: edge.target,
      sourcePort: targetHandle ?? sourceHandle ?? "trigger",
      target: edge.source,
      targetPort: sourceHandle ?? targetHandle ?? "trigger",
    };
  }

  return {
    source: edge.source,
    sourcePort: sourceHandle ?? "dataset",
    target: edge.target,
    targetPort: targetHandle ?? sourceHandle ?? "dataset",
  };
}
