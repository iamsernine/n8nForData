"use client";

import type { Node } from "@xyflow/react";
import { downloadNodeModel, type Execution } from "@/lib/api";
import { NodeResultPanel } from "@/components/nodes/NodeResultPanel";
import { ActivityLog, type LogEntry } from "./ActivityLog";

const ML_TRAIN_TYPES = new Set([
  "ml.logistic_regression",
  "ml.random_forest_classifier",
  "ml.svm_classifier",
  "ml.knn_classifier",
  "ml.decision_tree_classifier",
]);

type Props = {
  selectedNode: Node | undefined;
  execution: Execution | null;
  nodeResult: Record<string, unknown> | null;
  logs: LogEntry[];
  onOpenSettings: (nodeId: string) => void;
  onLog: (level: LogEntry["level"], message: string) => void;
};

export function EditorRightPanel({
  selectedNode,
  execution,
  nodeResult,
  logs,
  onOpenSettings,
  onLog,
}: Props) {
  const label = selectedNode ? (selectedNode.data as { label: string }).label : null;
  const nodeType = selectedNode ? (selectedNode.data as { nodeType: string }).nodeType : null;
  const nodeExec = selectedNode && execution
    ? execution.node_executions.find((x) => x.node_id === selectedNode.id)
    : null;
  const canDownloadModel = Boolean(nodeExec?.has_model && execution?.id);
  const isMlTrain = nodeType ? ML_TRAIN_TYPES.has(nodeType) : false;

  const handleDownload = async () => {
    if (!execution || !selectedNode || !nodeType) return;
    try {
      const filename = `${nodeType.replace(/\./g, "_")}_${selectedNode.id}.joblib`;
      await downloadNodeModel(execution.id, selectedNode.id, filename);
      onLog("success", `Downloaded ${filename}`);
    } catch (e) {
      onLog("error", String(e));
    }
  };

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-neutral-800 bg-neutral-950 p-3">
      <p className="mb-2 text-xs font-semibold uppercase text-neutral-500">Inspector</p>

      {selectedNode ? (
        <div className="mb-3 shrink-0 space-y-2">
          <p className="text-sm font-medium text-neutral-200">{label}</p>
          <p className="text-[10px] text-neutral-500">
            <span className="text-neutral-400">Double-click</span> node for Settings
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenSettings(selectedNode.id)}
              className="rounded bg-neutral-800 px-2 py-1 text-xs text-neutral-200 hover:bg-neutral-700"
            >
              Settings
            </button>
            {isMlTrain && canDownloadModel && (
              <button
                type="button"
                onClick={handleDownload}
                className="rounded bg-blue-900/60 px-2 py-1 text-xs text-blue-200 hover:bg-blue-800/80"
              >
                Download model (.joblib)
              </button>
            )}
          </div>
          {nodeType === "viz.dataset_preview" && (
            <p className="text-[10px] text-violet-400/90">
              Explore raw data before training. Pass-through dataset → Split.
            </p>
          )}
          {nodeType === "ml.predict" && (
            <p className="text-[10px] text-emerald-600/90">
              Scoring output appears here after Run — no Data Profiler needed.
            </p>
          )}
          {nodeResult && <NodeResultPanel result={nodeResult} />}
          {execution && (
            <div className="rounded border border-neutral-800 bg-neutral-900/40 p-2 text-xs">
              <p className="text-neutral-500">
                Run: <span className="text-neutral-300">{execution.status}</span>
              </p>
              {nodeExec ? (
                <p className={`mt-1 ${nodeExec.status === "failed" ? "text-red-400" : "text-neutral-400"}`}>
                  Node: {nodeExec.status}
                  {nodeExec.error_detail?.message && (
                    <span className="mt-1 block">{nodeExec.error_detail.message}</span>
                  )}
                </p>
              ) : (
                <p className="mt-1 text-neutral-600">Not run yet</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mb-3 shrink-0 space-y-2 text-xs text-neutral-600">
          <p>Select a node to see results.</p>
          <p className="text-neutral-500">Telegram CSV → workflow:</p>
          <p className="font-mono text-[10px] leading-relaxed text-neutral-500">
            Bot: file + caption train_core → predict_extra → /status → /start
            <br />
            Trigger → CSV train → Split → models · Trigger → CSV predict → Predict
          </p>
          <p className="text-neutral-500">Telegram actions:</p>
          <p className="font-mono text-[10px] leading-relaxed text-neutral-500">
            Table → Telegram (Send table)
            <br />
            Predict → Telegram (Send CSV)
          </p>
        </div>
      )}

      <ActivityLog entries={logs} />
    </aside>
  );
}
