import type { Connection, Edge, Node } from "@xyflow/react";
import type { NodeCatalogEntry, WorkflowGraph } from "@/lib/api";
import {
  csvHasTriggerWire,
  graphEdgeEndpoints,
  normalizeConnectionHandles,
  normalizeEdgeHandles,
} from "@/lib/edge-utils";
import {
  getComparisonGroupingMode,
  getEffectiveInputs,
  getEffectiveOutputs,
  getTelegramOperation,
  telegramIsTriggerMode,
  METRICS_TABLE_TYPE,
  TELEGRAM_ACTION_TYPE,
  type ComparisonGroupingMode,
} from "@/lib/dynamic-ports";
import { resolveIngestKey } from "@/lib/csv-ingest";
import { isTriggerSourceNode } from "@/lib/edge-utils";

const COMPATIBLE: Record<string, string[]> = {
  trigger: ["trigger"],
  dataset: ["dataset"],
  split: ["split"],
  model: ["model"],
  predictions: ["predictions"],
  metrics: ["metrics"],
  plot: [],
};

export type ValidationIssue = {
  code: string;
  message: string;
  nodeId?: string;
};

function canConnect(outputType: string, inputType: string): boolean {
  return (COMPATIBLE[outputType] ?? []).includes(inputType);
}

function getNode(
  nodes: Node[],
  id: string | null | undefined,
): (Node & { data: { nodeType: string; label: string } }) | undefined {
  if (!id) return undefined;
  return nodes.find((n) => n.id === id) as (Node & { data: { nodeType: string; label: string } }) | undefined;
}

/** Resolve the input port an edge wires to (xyflow sometimes omits targetHandle). */
function edgeTargetPort(edge: Edge, nodes: Node[]): string | null {
  const { sourceHandle, targetHandle } = normalizeEdgeHandles(edge);
  if (targetHandle) return targetHandle;
  if (sourceHandle) return sourceHandle;
  const src = nodes.find((n) => n.id === edge.source);
  if (src && (src.data as { nodeType?: string }).nodeType?.startsWith("trigger.")) {
    return "trigger";
  }
  if (src?.data && (src.data as { nodeType?: string }).nodeType === "action.telegram") {
    const op = (src.data as { parameters?: Record<string, unknown> }).parameters?.operation;
    if (op !== "send" && op !== "send_csv") return "trigger";
  }
  return null;
}

function connectedInputPorts(nodeId: string, nodes: Node[], edges: Edge[]): Set<string> {
  const ports = new Set<string>();
  const nodeType = (nodes.find((n) => n.id === nodeId)?.data as { nodeType?: string } | undefined)
    ?.nodeType;

  if (nodeType === "data.csv_upload" && csvHasTriggerWire(nodeId, nodes, edges)) {
    ports.add("trigger");
  }

  for (const e of edges) {
    if (e.target !== nodeId) continue;
    const port = edgeTargetPort(e, nodes);
    if (port) ports.add(port);
  }
  return ports;
}

export function validateConnection(
  conn: Connection,
  nodes: Node[],
  catalog: Record<string, NodeCatalogEntry>,
): ValidationIssue | null {
  let source = getNode(nodes, conn.source);
  let target = getNode(nodes, conn.target);
  if (!source || !target) {
    return { code: "INVALID_EDGE", message: "Connection must link two nodes on the canvas." };
  }
  const srcParams = (source.data as { parameters?: Record<string, unknown> }).parameters;
  const tgtParams = (target.data as { parameters?: Record<string, unknown> }).parameters;
  const tgtIsTrigger =
    target.data.nodeType.startsWith("trigger.") ||
    (target.data.nodeType === TELEGRAM_ACTION_TYPE && telegramIsTriggerMode(tgtParams));
  if (source.data.nodeType === "data.csv_upload" && tgtIsTrigger) {
    [source, target] = [target, source];
  }
  const srcEntry = catalog[source.data.nodeType];
  const tgtEntry = catalog[target.data.nodeType];
  if (!srcEntry || !tgtEntry) {
    return { code: "UNKNOWN_NODE", message: "Unknown node type in connection." };
  }
  const handles = normalizeConnectionHandles(conn);
  const srcIsTriggerSource = isTriggerSourceNode(source);
  const outPortName =
    handles.sourceHandle ?? (srcIsTriggerSource ? "trigger" : null);
  const inPortName =
    handles.targetHandle ??
    (target.data.nodeType === "data.csv_upload" && srcIsTriggerSource ? "trigger" : null);
  const outPort = getEffectiveOutputs(source.data.nodeType, srcParams, srcEntry).find(
    (p) => p.name === outPortName,
  );
  const inPort = getEffectiveInputs(target.data.nodeType, tgtParams, tgtEntry).find(
    (p) => p.name === inPortName,
  );
  if (!outPort) {
    return {
      code: "INVALID_PORT",
      message: `Output port "${outPortName ?? "?"}" does not exist on ${source.data.label}.`,
      nodeId: source.id,
    };
  }
  if (!inPort) {
    return {
      code: "INVALID_PORT",
      message: `Input port "${inPortName ?? "?"}" does not exist on ${target.data.label}.`,
      nodeId: target.id,
    };
  }
  if (!canConnect(outPort.type, inPort.type)) {
    return {
      code: "PORT_TYPE_MISMATCH",
      message: `Cannot connect ${outPort.type} (${source.data.label}) → ${inPort.type} (${target.data.label}).`,
      nodeId: target.id,
    };
  }
  return null;
}

export function validateGraph(
  nodes: Node[],
  edges: Edge[],
  catalog: Record<string, NodeCatalogEntry>,
): { valid: boolean; errors: ValidationIssue[] } {
  const errors: ValidationIssue[] = [];

  if (nodes.length === 0) {
    errors.push({ code: "EMPTY_GRAPH", message: "Add at least one node to the workflow." });
    return { valid: false, errors };
  }

  for (const n of nodes) {
    const entry = catalog[(n.data as { nodeType: string }).nodeType];
    if (!entry) {
      errors.push({
        code: "UNKNOWN_NODE",
        message: `Unknown node type: ${(n.data as { nodeType: string }).nodeType}`,
        nodeId: n.id,
      });
    } else if (entry.implemented === false) {
      errors.push({
        code: "NOT_IMPLEMENTED",
        message: `"${entry.label}" is not implemented yet.`,
        nodeId: n.id,
      });
    }
  }

  for (const e of edges) {
    const issue = validateConnection(
      {
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
      },
      nodes,
      catalog,
    );
    if (issue) errors.push(issue);
  }

  for (const n of nodes) {
    const entry = catalog[(n.data as { nodeType: string }).nodeType];
    if (!entry) continue;
    const connectedInputs = connectedInputPorts(n.id, nodes, edges);
    const nodeType = (n.data as { nodeType: string }).nodeType;
    const effectiveInputs = getEffectiveInputs(
      nodeType,
      (n.data as { parameters?: Record<string, unknown> }).parameters,
      entry,
    );
    for (const inp of effectiveInputs) {
      if (inp.required && !connectedInputs.has(inp.name)) {
        errors.push({
          code: "MISSING_INPUT",
          message: `${entry.label}: required input "${inp.name}" (${inp.type}) is not connected.`,
          nodeId: n.id,
        });
      }
    }
    if (nodeType === METRICS_TABLE_TYPE && !connectedInputs.has("metrics_1")) {
      errors.push({
        code: "MISSING_INPUT",
        message: "Metrics Table: connect at least metrics_1.",
        nodeId: n.id,
      });
    }
    if (nodeType === "ml.predict") {
      const modelEdges = edges.filter((e) => e.target === n.id && e.targetHandle === "model");
      if (modelEdges.length === 0) {
        errors.push({
          code: "MISSING_INPUT",
          message: "Predict: connect at least one model to the model port.",
          nodeId: n.id,
        });
      }
    }
    const params = (n.data as { parameters?: Record<string, unknown> }).parameters ?? {};
    if (nodeType === TELEGRAM_ACTION_TYPE) {
      const op = getTelegramOperation(params);
      if (op === "send" || op === "send_csv") {
        if (!String(params.bot_token ?? "").trim()) {
          errors.push({
            code: "MISSING_PARAM",
            message: "Telegram: set bot token in Settings, then Save.",
            nodeId: n.id,
          });
        }
        if (!String(params.chat_id ?? "").trim()) {
          errors.push({
            code: "MISSING_PARAM",
            message: "Telegram: set Chat ID in Settings (message @userinfobot on Telegram).",
            nodeId: n.id,
          });
        } else if (!/^-?\d+$/.test(String(params.chat_id).trim())) {
          errors.push({
            code: "MISSING_PARAM",
            message:
              "Telegram: Chat ID must be numeric (from @userinfobot), not @username.",
            nodeId: n.id,
          });
        }
      }
    }
    if (n.data && (n.data as { nodeType: string }).nodeType === "data.csv_upload") {
      const role = String(params.role ?? "train");
      const hasFile = Boolean(params.upload_path || params.file_path);
      const telegramIngest = nodes.some((nn) => {
        const t = (nn.data as { nodeType: string }).nodeType;
        if (t === "trigger.telegram") return true;
        if (t === TELEGRAM_ACTION_TYPE) {
          return getTelegramOperation(
            (nn.data as { parameters?: Record<string, unknown> }).parameters,
          ) === "trigger";
        }
        return false;
      });
      if (role === "train" || role === "predict") {
        const key = resolveIngestKey(params);
        if (!String(params.ingest_name ?? "").trim()) {
          errors.push({
            code: "MISSING_PARAM",
            message: `CSV Upload: set Telegram name (e.g. ${role}_core) for bot caption.`,
            nodeId: n.id,
          });
        }
        const dupes = nodes.filter(
          (nn) =>
            (nn.data as { nodeType: string }).nodeType === "data.csv_upload" &&
            resolveIngestKey((nn.data as { parameters?: Record<string, unknown> }).parameters) === key,
        );
        if (dupes.length > 1) {
          errors.push({
            code: "DUPLICATE_PARAM",
            message: `Duplicate Telegram name "${key}" — each CSV node needs a unique name.`,
            nodeId: n.id,
          });
        }
      }
      if (!hasFile && !(telegramIngest && (role === "train" || role === "predict"))) {
        errors.push({
          code: "MISSING_PARAM",
          message: `CSV Upload: upload a file or send to Telegram (caption: ${resolveIngestKey(params)}).`,
          nodeId: n.id,
        });
      }
    }
    if (n.data && (n.data as { nodeType: string }).nodeType === "transform.train_test_split") {
      if (!params.target_column) {
        errors.push({
          code: "MISSING_PARAM",
          message: "Train/Test Split: set the target column (double-click → Settings).",
          nodeId: n.id,
        });
      }
    }
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  const inDegree = new Map<string, number>([...nodeIds].map((id) => [id, 0]));
  const adj = new Map<string, string[]>();
  for (const id of nodeIds) adj.set(id, []);
  for (const e of edges) {
    if (!nodeIds.has(e.source) || !nodeIds.has(e.target)) continue;
    adj.get(e.source)!.push(e.target);
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
  }
  const queue = [...nodeIds].filter((id) => inDegree.get(id) === 0);
  const order: string[] = [];
  const deg = new Map(inDegree);
  while (queue.length) {
    const n = queue.shift()!;
    order.push(n);
    for (const m of adj.get(n) ?? []) {
      deg.set(m, (deg.get(m) ?? 1) - 1);
      if (deg.get(m) === 0) queue.push(m);
    }
  }
  if (order.length !== nodeIds.size) {
    errors.push({ code: "CYCLE_DETECTED", message: "Workflow contains a cycle. Remove circular connections." });
  }

  return { valid: errors.length === 0, errors };
}

export function graphFromFlow(nodes: Node[], edges: Edge[]): WorkflowGraph {
  return {
    version: "1.0",
    nodes: nodes.map((n) => ({
      id: n.id,
      type: (n.data as { nodeType: string }).nodeType,
      position: n.position,
      parameters: (n.data as { parameters?: Record<string, unknown> }).parameters ?? {},
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: { node: e.source, port: (e.sourceHandle as string) ?? "dataset" },
      target: { node: e.target, port: (e.targetHandle as string) ?? "dataset" },
    })),
  };
}
