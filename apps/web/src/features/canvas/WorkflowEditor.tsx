"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  SelectionMode,
  addEdge,
  ConnectionMode,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeTypes,
  type OnSelectionChangeParams,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { ActivityLog, newLogEntry, type LogEntry } from "@/components/canvas/ActivityLog";
import { AddNodeMenu } from "@/components/canvas/AddNodeMenu";
import { ContextMenu } from "@/components/canvas/ContextMenu";
import { EditorLeftNav } from "@/components/canvas/EditorLeftNav";
import { EditorRightPanel } from "@/components/canvas/EditorRightPanel";
import { NodeSettingsModal } from "@/components/nodes/NodeSettingsModal";
import { WorkflowNode } from "@/components/nodes/WorkflowNode";
import {
  executionsApi,
  nodesApi,
  workflowsApi,
  type Execution,
  type NodeCatalogEntry,
  type Workflow,
  type WorkflowGraph,
  type TriggerInfo,
} from "@/lib/api";
import { collectCsvIngestKeys, suggestIngestName } from "@/lib/csv-ingest";
import { defaultParametersForType, MAX_COMPARISON_SLOTS, METRICS_TABLE_TYPE } from "@/lib/dynamic-ports";
import { validateConnection, validateGraph } from "@/lib/validate-graph";
import { downloadWorkflowExport, parseWorkflowImport } from "@/lib/workflow-io";
import { catalogToCategory, flowToGraph, graphToFlow, migrateFlowNodes, newNodeId } from "./graph-adapter";
import { WorkflowRunContext } from "./WorkflowRunContext";

const nodeTypes: NodeTypes = { workflowNode: WorkflowNode };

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

type Props = { workflow: Workflow; onWorkflowChange?: (workflow: Workflow) => void };

type MenuState =
  | { kind: "canvas"; x: number; y: number; flowX: number; flowY: number }
  | { kind: "node"; x: number; y: number; nodeId: string }
  | { kind: "selection"; x: number; y: number; nodeIds: string[] }
  | null;

function EditorInner({ workflow, onWorkflowChange }: Props) {
  const { screenToFlowPosition, fitView, getViewport, setViewport, getNodes, getEdges } =
    useReactFlow();
  const [catalog, setCatalog] = useState<NodeCatalogEntry[]>([]);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectionCount, setSelectionCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [execution, setExecution] = useState<Execution | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [menu, setMenu] = useState<MenuState>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [addMenuAnchor, setAddMenuAnchor] = useState({ x: 0, y: 0 });
  const [settingsNodeId, setSettingsNodeId] = useState<string | null>(null);
  const [triggerInfo, setTriggerInfo] = useState<TriggerInfo | null>(null);
  const addFlowPosition = useRef({ x: 120, y: 120 });
  const importInputRef = useRef<HTMLInputElement>(null);
  const nodesRef = useRef<Node[]>(nodes);
  const edgesRef = useRef(edges);
  const telegramPollBusy = useRef(false);
  const lastTelegramRunId = useRef<string | null>(null);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  const catalogMap = useMemo(
    () => Object.fromEntries(catalog.map((c) => [c.type, c])),
    [catalog],
  );

  const pushLog = useCallback((level: LogEntry["level"], message: string) => {
    setLogs((prev) => [newLogEntry(level, message), ...prev].slice(0, 80));
  }, []);

  useEffect(() => {
    nodesApi.list().then(setCatalog).catch(console.error);
    workflowsApi.getTriggers(workflow.id).then(setTriggerInfo).catch(console.error);
  }, [workflow.id]);

  const selectedNode = nodes.find((n) => n.id === selectedId);
  const settingsNode = nodes.find((n) => n.id === settingsNodeId);
  const selectedNodeExecution = execution?.node_executions.find((ne) => ne.node_id === selectedId);
  const nodeResult = selectedNodeExecution?.result ?? null;

  const updateParam = useCallback(
    (nodeId: string, key: string, value: unknown) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  parameters: {
                    ...(n.data as { parameters?: Record<string, unknown> }).parameters,
                    [key]: value,
                  },
                },
              }
            : n,
        ),
      );
    },
    [setNodes],
  );

  const incrementDynamicInputs = useCallback(
    (nodeId: string) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== nodeId) return n;
          const t = (n.data as { nodeType: string }).nodeType;
          const p = (n.data as { parameters?: Record<string, unknown> }).parameters ?? {};
          if (t === METRICS_TABLE_TYPE) {
            const c = Math.min(MAX_COMPARISON_SLOTS, Number(p.metric_input_count ?? 2) + 1);
            pushLog("info", `Comparison Table: slot ${c} added`);
            return { ...n, data: { ...n.data, parameters: { ...p, metric_input_count: c } } };
          }
          return n;
        }),
      );
    },
    [setNodes, pushLog],
  );

  const attachNodeCallbacks = useCallback(
    (node: Node): Node => ({
      ...node,
      data: {
        ...node.data,
        catalogEntry:
          catalogMap[(node.data as { nodeType: string }).nodeType] ??
          (node.data as { catalogEntry?: NodeCatalogEntry }).catalogEntry,
        onIncrementInputs: () => incrementDynamicInputs(node.id),
      },
    }),
    [catalogMap, incrementDynamicInputs],
  );

  const graphLoadedFor = useRef<string | null>(null);

  const attachNodeCallbacksRef = useRef(attachNodeCallbacks);
  attachNodeCallbacksRef.current = attachNodeCallbacks;

  useEffect(() => {
    graphLoadedFor.current = null;
  }, [workflow.id]);

  useEffect(() => {
    if (!catalog.length) return;
    if (graphLoadedFor.current === workflow.id) return;
    if (!workflow.graph) {
      graphLoadedFor.current = workflow.id;
      return;
    }
    graphLoadedFor.current = workflow.id;
    const { nodes: n, edges: e } = graphToFlow(workflow.graph, catalogMap);
    setNodes(
      n.map((node) =>
        attachNodeCallbacksRef.current({
          ...node,
          data: {
            ...node.data,
            catalogEntry: catalogMap[(node.data as { nodeType: string }).nodeType],
            parameters: {
              ...defaultParametersForType((node.data as { nodeType: string }).nodeType),
              ...(node.data as { parameters?: Record<string, unknown> }).parameters,
            },
          },
        }),
      ),
    );
    setEdges(e);
    pushLog("info", "Workflow loaded");
    // Hydrate canvas once per workflow — do not re-apply workflow.graph after edits/save refetch.
  }, [workflow.id, catalog.length, workflow.graph, catalogMap, setNodes, setEdges, pushLog]);

  const addNodeAt = useCallback(
    (entry: NodeCatalogEntry, position?: { x: number; y: number }) => {
      const id = newNodeId();
      const pos = position ?? { x: 120 + nodes.length * 48, y: 80 + nodes.length * 48 };
      let parameters = defaultParametersForType(entry.type);
      if (entry.type === "data.csv_upload") {
        const role = String(parameters.role ?? "train");
        const existing = collectCsvIngestKeys(nodesRef.current);
        parameters = {
          ...parameters,
          ingest_name: suggestIngestName(role, existing),
        };
      }
      const base = {
        id,
        type: "workflowNode",
        position: pos,
        data: {
          label: entry.label,
          nodeType: entry.type,
          category: catalogToCategory(entry.type),
          color: CATEGORY_COLORS[catalogToCategory(entry.type)] ?? "#64748b",
          parameters,
          catalogEntry: entry,
        },
      };
      setNodes((nds) => [...nds, attachNodeCallbacks(base as Node)]);
      const csvKey =
        entry.type === "data.csv_upload"
          ? ` (${(parameters as { ingest_name?: string }).ingest_name})`
          : "";
      pushLog("success", `Added ${entry.label}${csvKey}`);
    },
    [nodes.length, setNodes, pushLog, attachNodeCallbacks],
  );

  const onConnect = useCallback(
    (conn: Connection) => {
      const currentNodes = nodesRef.current;
      const issue = validateConnection(conn, currentNodes, catalogMap);
      if (issue) {
        pushLog("error", issue.message);
        return;
      }
      const src = currentNodes.find((n) => n.id === conn.source);
      const tgt = currentNodes.find((n) => n.id === conn.target);
      const srcLabel = (src?.data as { label?: string } | undefined)?.label ?? conn.source;
      const tgtLabel = (tgt?.data as { label?: string } | undefined)?.label ?? conn.target;
      const targetPort = conn.targetHandle ?? conn.sourceHandle ?? "port";
      setEdges((eds) =>
        addEdge(
          {
            ...conn,
            sourceHandle: conn.sourceHandle ?? (conn.targetHandle === "trigger" ? "trigger" : undefined),
            targetHandle: conn.targetHandle ?? conn.sourceHandle ?? undefined,
            animated: true,
            id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          },
          eds,
        ),
      );
      pushLog("success", `Connected ${srcLabel} → ${tgtLabel} (${targetPort})`);
      if (tgt && src) {
        const tgtType = (tgt.data as { nodeType: string }).nodeType;
        const srcLabelText = (src.data as { label: string }).label;
        if (conn.targetHandle === "model" && tgtType.startsWith("eval.")) {
          updateParam(tgt.id, "algorithm_label", srcLabelText);
          pushLog("info", `Metric tagged: ${srcLabelText}`);
        }
        if (conn.targetHandle === "model" && tgtType === "ml.predict" && conn.sourceHandle === "model") {
          const p = (tgt.data as { parameters?: Record<string, unknown> }).parameters ?? {};
          const sources = { ...(p.model_sources as Record<string, string>), [src.id]: srcLabelText };
          updateParam(tgt.id, "model_sources", sources);
          pushLog("info", `Predict column: ${srcLabelText}`);
        }
      }
    },
    [catalogMap, setEdges, pushLog, updateParam],
  );

  const deleteNodes = useCallback(
    (nodeIds: string[]) => {
      const drop = new Set(nodeIds);
      if (drop.size === 0) return;
      setNodes((nds) => nds.filter((n) => !drop.has(n.id)));
      setEdges((eds) => eds.filter((e) => !drop.has(e.source) && !drop.has(e.target)));
      if (selectedId && drop.has(selectedId)) setSelectedId(null);
      if (settingsNodeId && drop.has(settingsNodeId)) setSettingsNodeId(null);
      setSelectionCount(0);
      pushLog("info", drop.size === 1 ? "Node deleted" : `Deleted ${drop.size} nodes`);
    },
    [setNodes, setEdges, selectedId, settingsNodeId, pushLog],
  );

  const deleteNode = useCallback((nodeId: string) => deleteNodes([nodeId]), [deleteNodes]);

  const duplicateNodes = useCallback(
    (nodeIds: string[]) => {
      const idSet = new Set(nodeIds);
      const sources = nodes.filter((n) => idSet.has(n.id));
      if (sources.length === 0) return;

      const idMap = new Map<string, string>();
      const offset = 48;
      const existingIngest = collectCsvIngestKeys(nodes);
      const newNodes: Node[] = sources.map((src, i) => {
        const id = newNodeId();
        idMap.set(src.id, id);
        const data = src.data as {
          nodeType: string;
          label: string;
          category: string;
          color: string;
          parameters: Record<string, unknown>;
          catalogEntry?: NodeCatalogEntry;
        };
        let parameters = { ...data.parameters };
        if (data.nodeType === "data.csv_upload") {
          const role = String(parameters.role ?? "train");
          const ingest_name = suggestIngestName(role, existingIngest);
          existingIngest.push(ingest_name);
          parameters = { ...parameters, ingest_name };
        }
        return attachNodeCallbacks({
          ...src,
          id,
          position: { x: src.position.x + offset, y: src.position.y + offset + i * 8 },
          selected: true,
          data: { ...data, parameters },
        });
      });

      const newEdges: Edge[] = edges
        .filter((e) => idSet.has(e.source) && idSet.has(e.target))
        .map((e) => ({
          ...e,
          id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          source: idMap.get(e.source)!,
          target: idMap.get(e.target)!,
          selected: false,
        }));

      setNodes((nds) => [
        ...nds.map((n) => ({ ...n, selected: idSet.has(n.id) ? false : n.selected })),
        ...newNodes,
      ]);
      if (newEdges.length) setEdges((eds) => [...eds, ...newEdges]);
      setSelectedId(newNodes[0]?.id ?? null);
      setSelectionCount(newNodes.length);
      pushLog(
        "info",
        sources.length === 1
          ? `Duplicated ${(sources[0].data as { label: string }).label}`
          : `Duplicated ${sources.length} nodes`,
      );
    },
    [nodes, edges, setNodes, setEdges, pushLog, attachNodeCallbacks],
  );

  const duplicateNode = useCallback(
    (nodeId: string) => duplicateNodes([nodeId]),
    [duplicateNodes],
  );

  const onSelectionChange = useCallback(({ nodes: selected }: OnSelectionChangeParams) => {
    setSelectionCount(selected.length);
    setSelectedId(selected.length > 0 ? selected[0].id : null);
  }, []);

  const getSelectedNodeIds = useCallback(() => {
    return nodesRef.current.filter((n) => n.selected).map((n) => n.id);
  }, []);

  const canvasSnapshot = useCallback(() => {
    const nds = migrateFlowNodes(getNodes() as Node[]);
    const eds = getEdges() as Edge[];
    nodesRef.current = nds;
    edgesRef.current = eds;
    return { nds, eds };
  }, [getNodes, getEdges]);

  const runValidation = useCallback(async () => {
    const { nds, eds } = canvasSnapshot();
    const local = validateGraph(nds, eds, catalogMap);
    if (!local.valid) {
      for (const err of local.errors) pushLog("error", err.message);
      return local;
    }
    const graph = flowToGraph(nds, eds);
    const remote = await workflowsApi.validate(workflow.id, graph);
    if (!remote.valid) {
      for (const err of remote.errors) pushLog("error", err.message);
    }
    return { valid: local.valid && remote.valid, errors: [...local.errors, ...remote.errors] };
  }, [catalogMap, workflow.id, pushLog, canvasSnapshot]);

  const loadGraphOntoCanvas = useCallback(
    (graph: WorkflowGraph) => {
      const { nodes: n, edges: e } = graphToFlow(graph, catalogMap);
      setNodes(
        n.map((node) =>
          attachNodeCallbacks({
            ...node,
            data: {
              ...node.data,
              catalogEntry: catalogMap[(node.data as { nodeType: string }).nodeType],
              parameters: {
                ...defaultParametersForType((node.data as { nodeType: string }).nodeType),
                ...(node.data as { parameters?: Record<string, unknown> }).parameters,
              },
            },
          }),
        ),
      );
      setEdges(e);
      setSelectedId(null);
      setSettingsNodeId(null);
      setExecution(null);
      if (graph.viewport) {
        setViewport(graph.viewport);
      } else {
        setTimeout(() => fitView({ padding: 0.2 }), 0);
      }
    },
    [catalogMap, setNodes, setEdges, attachNodeCallbacks, setViewport, fitView],
  );

  const exportWorkflow = useCallback(() => {
    const { nds, eds } = canvasSnapshot();
    const graph = flowToGraph(nds, eds, getViewport());
    downloadWorkflowExport(workflow.name, graph);
    pushLog("success", `Exported ${workflow.name}.dataflow.json (${graph.nodes.length} nodes)`);
  }, [canvasSnapshot, getViewport, workflow.name, pushLog]);

  const importWorkflowFile = useCallback(
    async (file: File) => {
      if (nodes.length > 0) {
        const ok = window.confirm(
          "Replace the current canvas with the imported workflow? Unsaved changes will be lost.",
        );
        if (!ok) return;
      }
      try {
        const text = await file.text();
        const { graph, name, warnings } = parseWorkflowImport(text);
        const { nodes: previewNodes, edges: previewEdges } = graphToFlow(graph, catalogMap);
        const validation = validateGraph(previewNodes, previewEdges, catalogMap);
        if (!validation.valid) {
          for (const err of validation.errors) pushLog("error", err.message);
          pushLog("error", "Import blocked — fix errors in the file or catalog");
          return;
        }
        loadGraphOntoCanvas(graph);
        for (const w of warnings) pushLog("warn", w);
        pushLog(
          "success",
          `Imported ${name ?? file.name} (${graph.nodes.length} nodes) — click Save to persist`,
        );
      } catch (e) {
        pushLog("error", String(e));
      }
    },
    [nodes.length, catalogMap, loadGraphOntoCanvas, pushLog],
  );

  const save = async () => {
    setSaving(true);
    try {
      let { nds, eds } = canvasSnapshot();
      const migrated = migrateFlowNodes(nds);
      if (migrated !== nds) {
        nds = migrated;
        setNodes(nds.map((node) => attachNodeCallbacksRef.current(node)));
      }
      const local = validateGraph(nds, eds, catalogMap);
      if (!local.valid) {
        for (const err of local.errors) pushLog("error", err.message);
        pushLog("warn", "Save blocked — fix validation errors first");
        return;
      }
      const graph = flowToGraph(nds, eds, getViewport());
      const res = await workflowsApi.saveVersion(workflow.id, graph);
      const refreshed = await workflowsApi.get(workflow.id);
      onWorkflowChange?.({ ...workflow, ...refreshed, graph });
      if (res.telegram_trigger?.active) {
        const mode = res.telegram_trigger.mode === "webhook" ? "webhook" : "polling";
        pushLog(
          "success",
          `Workflow saved (${graph.nodes.length} nodes) — Telegram ${mode} active`,
        );
        setTriggerInfo((prev) =>
          prev
            ? { ...prev, telegram: { ...prev.telegram, ...res.telegram_trigger, active: true } }
            : prev,
        );
      } else {
        pushLog("success", `Workflow saved (${graph.nodes.length} nodes)`);
      }
      workflowsApi.getTriggers(workflow.id).then(setTriggerInfo).catch(console.error);
    } catch (e) {
      pushLog("error", String(e));
    } finally {
      setSaving(false);
    }
  };

  const pollExecution = useCallback(
    async (id: string) => {
      let attempts = 0;
      const poll = async () => {
        try {
          const ex = await executionsApi.get(id);
          setExecution(ex);
          setNodes((nds) =>
            nds.map((n) => {
              const ne = ex.node_executions.find((x) => x.node_id === n.id);
              return ne ? { ...n, data: { ...n.data, status: ne.status } } : n;
            }),
          );
          if (ex.status === "queued" || ex.status === "running") {
            attempts += 1;
            if (attempts > 180) {
              setRunning(false);
              pushLog("error", "Execution timed out — check API logs or Save again.");
              return;
            }
            setTimeout(poll, 800);
          } else {
            setRunning(false);
            if (ex.status === "success") {
              pushLog("success", ex.trigger === "telegram" ? "Telegram run completed" : "Run completed successfully");
            } else {
              pushLog("error", ex.error_summary ?? (ex.trigger === "telegram" ? "Telegram run failed" : "Run failed"));
              for (const ne of ex.node_executions) {
                if (ne.error_detail?.message) {
                  pushLog("error", `${ne.node_id.slice(0, 8)}…: ${ne.error_detail.message}`);
                }
              }
            }
          }
        } catch (e) {
          attempts += 1;
          if (attempts < 8 && String(e).includes("not found")) {
            setTimeout(poll, 500);
            return;
          }
          setRunning(false);
          pushLog("error", String(e));
        }
      };
      await poll();
    },
    [setNodes, pushLog],
  );

  const run = useCallback(async () => {
    setRunning(true);
    try {
      const v = await runValidation();
      if (!v.valid) {
        pushLog("warn", "Run blocked — fix connections and parameters");
        setRunning(false);
        return;
      }
      const { nds, eds } = canvasSnapshot();
      const graph = flowToGraph(nds, eds, getViewport());
      await workflowsApi.saveVersion(workflow.id, graph);
      const ex = await workflowsApi.execute(workflow.id);
      setExecution(ex);
      pushLog("info", "Execution started");
      void pollExecution(ex.id);
    } catch (e) {
      pushLog("error", String(e));
      setRunning(false);
    }
  }, [runValidation, canvasSnapshot, getViewport, workflow.id, pushLog, pollExecution]);

  useEffect(() => {
    if (!triggerInfo?.telegram?.active) return;

    const watchTelegramRuns = async () => {
      if (telegramPollBusy.current || running) return;
      try {
        const ex = await workflowsApi.getLatestExecution(workflow.id);
        if (!ex) return;
        if (lastTelegramRunId.current === ex.id) return;

        lastTelegramRunId.current = ex.id;
        telegramPollBusy.current = true;
        pushLog("info", "Telegram run detected — updating canvas");
        setRunning(true);
        setExecution(ex);
        await pollExecution(ex.id);
      } catch {
        /* ignore poll errors */
      } finally {
        telegramPollBusy.current = false;
      }
    };

    void watchTelegramRuns();
    const interval = setInterval(() => void watchTelegramRuns(), 2500);
    return () => clearInterval(interval);
  }, [workflow.id, triggerInfo?.telegram?.active, running, pollExecution, pushLog]);

  const openAddMenu = (clientX: number, clientY: number, flowPos?: { x: number; y: number }) => {
    setAddMenuAnchor({ x: clientX, y: clientY });
    if (flowPos) addFlowPosition.current = flowPos;
    setAddMenuOpen(true);
  };

  const onPaneContextMenu = useCallback(
    (e: React.MouseEvent | MouseEvent) => {
      e.preventDefault();
      const selected = getSelectedNodeIds();
      if (selected.length > 0) {
        setMenu({ kind: "selection", x: e.clientX, y: e.clientY, nodeIds: selected });
        return;
      }
      const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      setMenu({ kind: "canvas", x: e.clientX, y: e.clientY, flowX: flowPos.x, flowY: flowPos.y });
      addFlowPosition.current = flowPos;
    },
    [screenToFlowPosition, getSelectedNodeIds],
  );

  const onNodeContextMenu = useCallback(
    (e: React.MouseEvent | MouseEvent, node: Node) => {
      e.preventDefault();
      const selected = getSelectedNodeIds();
      const nodeIds =
        selected.length > 1 && selected.includes(node.id) ? selected : [node.id];
      if (nodeIds.length > 1) {
        setMenu({ kind: "selection", x: e.clientX, y: e.clientY, nodeIds });
      } else {
        setSelectedId(node.id);
        setMenu({ kind: "node", x: e.clientX, y: e.clientY, nodeId: node.id });
      }
    },
    [getSelectedNodeIds],
  );

  const onSelectionContextMenu = useCallback(
    (e: React.MouseEvent | MouseEvent, selectedNodes: Node[]) => {
      e.preventDefault();
      const nodeIds = selectedNodes.map((n) => n.id);
      if (nodeIds.length === 0) return;
      setMenu({ kind: "selection", x: e.clientX, y: e.clientY, nodeIds });
    },
    [],
  );

  const handleMenuAction = (action: string) => {
    if (!menu) return;
    if (menu.kind === "canvas") {
      if (action === "add") openAddMenu(menu.x, menu.y, { x: menu.flowX, y: menu.flowY });
      if (action === "fit") fitView({ padding: 0.2 });
      if (action === "export") exportWorkflow();
      if (action === "import") importInputRef.current?.click();
    }
    if (menu.kind === "node") {
      const node = nodes.find((n) => n.id === menu.nodeId);
      if (action === "settings") setSettingsNodeId(menu.nodeId);
      if (action === "run" && node?.data && (node.data as { nodeType: string }).nodeType === "trigger.manual") {
        void run();
      }
      if (action === "delete") deleteNode(menu.nodeId);
      if (action === "duplicate") duplicateNode(menu.nodeId);
    }
    if (menu.kind === "selection") {
      if (action === "settings" && menu.nodeIds.length === 1) {
        setSettingsNodeId(menu.nodeIds[0]);
      }
      if (action === "duplicate") duplicateNodes(menu.nodeIds);
      if (action === "delete") deleteNodes(menu.nodeIds);
      if (action === "deselect") {
        setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
        setSelectedId(null);
        setSelectionCount(0);
      }
    }
  };

  const implementedCatalog = catalog.filter((c) => c.implemented !== false);

  const renameWorkflow = useCallback(
    async (name: string) => {
      const updated = await workflowsApi.update(workflow.id, { name });
      onWorkflowChange?.({ ...workflow, ...updated, graph: workflow.graph });
      pushLog("success", `Renamed to "${updated.name}"`);
    },
    [workflow.id, onWorkflowChange, pushLog],
  );

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <EditorLeftNav
        workflowId={workflow.id}
        workflowName={workflow.name}
        nodes={nodes}
        selectedId={selectedId}
        catalog={implementedCatalog}
        onSelectNode={(id) => {
          setSelectedId(id);
          setSelectionCount(1);
          setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === id })));
        }}
        onAddNode={(entry) => addNodeAt(entry)}
        onRenameWorkflow={renameWorkflow}
      />

      <div className="relative min-w-0 flex-1">
        <WorkflowRunContext.Provider value={{ running, run }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          connectionMode={ConnectionMode.Strict}
          connectionRadius={4}
          nodesDraggable
          nodesConnectable
          elementsSelectable
          selectionOnDrag={false}
          selectionMode={SelectionMode.Partial}
          panOnDrag
          panOnScroll
          selectionKeyCode="Shift"
          multiSelectionKeyCode="Shift"
          panActivationKeyCode="Space"
          onSelectionChange={onSelectionChange}
          onNodeClick={(_, n) => setSelectedId(n.id)}
          onNodeDoubleClick={(_, n) => {
            setSelectedId(n.id);
            setSettingsNodeId(n.id);
          }}
          onPaneClick={() => {
            setMenu(null);
            setAddMenuOpen(false);
          }}
          onPaneContextMenu={onPaneContextMenu}
          onNodeContextMenu={onNodeContextMenu}
          onSelectionContextMenu={onSelectionContextMenu}
          nodeTypes={nodeTypes}
          fitView
          deleteKeyCode={["Backspace", "Delete"]}
        >
          <Background gap={16} color="#334155" />
          <Controls />
          <MiniMap nodeStrokeWidth={2} pannable zoomable className="!bg-neutral-900" />
        </ReactFlow>
        </WorkflowRunContext.Provider>

        <div className="pointer-events-none absolute left-3 top-14 z-10 max-w-md rounded border border-neutral-800/80 bg-neutral-950/90 px-2 py-1 text-[10px] text-neutral-500">
          Drag empty canvas to pan · Shift+drag to select area · Shift+click to add nodes ·
          Two-finger scroll to move · Pinch to zoom · Space+drag to pan · Del to remove
          {selectionCount > 1 ? (
            <span className="ml-1 text-sky-400/90">({selectionCount} selected)</span>
          ) : null}
        </div>

        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded bg-neutral-700 px-3 py-1.5 text-sm text-white hover:bg-neutral-600 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={exportWorkflow}
            className="rounded border border-neutral-600 bg-neutral-900/90 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-800"
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="rounded border border-neutral-600 bg-neutral-900/90 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-800"
          >
            Import
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importWorkflowFile(file);
              e.target.value = "";
            }}
          />
        </div>

      </div>

      <EditorRightPanel
        selectedNode={selectedNode}
        execution={execution}
        nodeResult={nodeResult}
        logs={logs}
        onOpenSettings={setSettingsNodeId}
        onLog={pushLog}
      />

      <AddNodeMenu
        open={addMenuOpen}
        anchor={addMenuAnchor}
        catalog={implementedCatalog}
        onPick={(entry) => addNodeAt(entry, addFlowPosition.current)}
        onClose={() => setAddMenuOpen(false)}
      />

      {menu?.kind === "canvas" && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={[
            { type: "action", id: "add", label: "Add node…" },
            { type: "separator" },
            { type: "action", id: "export", label: "Export workflow…" },
            { type: "action", id: "import", label: "Import workflow…" },
            { type: "separator" },
            { type: "action", id: "fit", label: "Fit view" },
          ]}
          onSelect={handleMenuAction}
          onClose={() => setMenu(null)}
        />
      )}
      {menu?.kind === "node" && (() => {
        const menuNode = nodes.find((n) => n.id === menu.nodeId);
        const isManualTrigger =
          (menuNode?.data as { nodeType?: string } | undefined)?.nodeType === "trigger.manual";
        return (
          <ContextMenu
            x={menu.x}
            y={menu.y}
            items={[
              ...(isManualTrigger
                ? [{ type: "action" as const, id: "run", label: "Run workflow" }]
                : []),
              ...(isManualTrigger ? [{ type: "separator" as const }] : []),
              { type: "action", id: "settings", label: "Settings…" },
              { type: "action", id: "duplicate", label: "Duplicate" },
              { type: "separator" },
              { type: "action", id: "delete", label: "Delete", danger: true },
            ]}
            onSelect={handleMenuAction}
            onClose={() => setMenu(null)}
          />
        );
      })()}
      {menu?.kind === "selection" && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={[
            {
              type: "action",
              id: "settings",
              label: menu.nodeIds.length === 1 ? "Settings…" : "Settings (one node only)",
              disabled: menu.nodeIds.length !== 1,
            },
            {
              type: "action",
              id: "duplicate",
              label:
                menu.nodeIds.length === 1
                  ? "Duplicate"
                  : `Duplicate ${menu.nodeIds.length} nodes`,
            },
            { type: "action", id: "deselect", label: "Clear selection" },
            { type: "separator" },
            {
              type: "action",
              id: "delete",
              label:
                menu.nodeIds.length === 1
                  ? "Delete"
                  : `Delete ${menu.nodeIds.length} nodes`,
              danger: true,
            },
          ]}
          onSelect={handleMenuAction}
          onClose={() => setMenu(null)}
        />
      )}

      <NodeSettingsModal
        node={settingsNode ?? null}
        catalogEntry={
          settingsNode
            ? catalogMap[(settingsNode.data as { nodeType: string }).nodeType]
            : undefined
        }
        triggerInfo={triggerInfo}
        open={!!settingsNodeId}
        onClose={() => setSettingsNodeId(null)}
        onChangeParam={updateParam}
        onLog={(msg) => pushLog("info", msg)}
      />
    </div>
  );
}

export function WorkflowEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <EditorInner {...props} />
    </ReactFlowProvider>
  );
}
