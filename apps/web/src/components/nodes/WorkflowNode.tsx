"use client";

import { useEffect, useState } from "react";
import { Handle, Position, useUpdateNodeInternals, type NodeProps } from "@xyflow/react";
import type { NodeCatalogEntry } from "@/lib/api";
import { catalogToCategory } from "@/features/canvas/graph-adapter";
import {
  getComparisonGroupingMode,
  getEffectiveInputs,
  getEffectiveOutputs,
  getTelegramOperation,
  MAX_COMPARISON_SLOTS,
  METRICS_TABLE_TYPE,
  TELEGRAM_ACTION_TYPE,
  type ComparisonGroupingMode,
  usesDynamicInputs,
} from "@/lib/dynamic-ports";
import { resolveIngestKey } from "@/lib/csv-ingest";
import { NodeIcon } from "@/lib/node-icons";
import { useWorkflowRun } from "@/features/canvas/WorkflowRunContext";

type WorkflowNodeData = {
  label: string;
  nodeType: string;
  category: string;
  color: string;
  parameters: Record<string, unknown>;
  status?: string;
  catalogEntry?: NodeCatalogEntry;
  onIncrementInputs?: () => void;
};

const MIN_NODE_HEIGHT = 88;
const PORT_PADDING = 14;
const PORT_STEP = 24;
const COMPARISON_ROW_HEIGHT = 32;
const COMPARISON_WIDTH = 112;
const COMPARISON_TOP_PAD = 10;

function comparisonBodyHeight(slotCount: number, showAddRow: boolean): number {
  const rows = slotCount + (showAddRow ? 1 : 0);
  return COMPARISON_TOP_PAD * 2 + rows * COMPARISON_ROW_HEIGHT;
}

function comparisonRowCenterY(rowIndex: number): number {
  return COMPARISON_TOP_PAD + rowIndex * COMPARISON_ROW_HEIGHT + COMPARISON_ROW_HEIGHT / 2;
}

function nodeHeightForPorts(portCount: number): number {
  if (portCount <= 2) return MIN_NODE_HEIGHT;
  return Math.max(MIN_NODE_HEIGHT, PORT_PADDING * 2 + (portCount - 1) * PORT_STEP);
}

function handleTopPx(index: number, total: number, nodeHeight: number): number {
  if (total <= 1) return nodeHeight / 2;
  const span = nodeHeight - PORT_PADDING * 2;
  return PORT_PADDING + (index / (total - 1)) * span;
}

function comparisonPortTitle(portName: string, mode: ComparisonGroupingMode): string {
  if (mode === "model") {
    return `${portName} — wire all metrics for one model here (Accuracy, F1, …)`;
  }
  return `${portName} — wire the same metric from every model here (e.g. all F1 evals)`;
}

const COMPARISON_HANDLE =
  "!h-3.5 !w-3.5 !border-2 !border-neutral-900 !bg-sky-400";

const TRIGGER_OUT = "!h-3 !w-3 !border-2 !border-neutral-900 !bg-orange-400";

function ManualTriggerNodeBody({
  data,
  selected,
}: {
  data: WorkflowNodeData;
  selected: boolean;
}) {
  const [hover, setHover] = useState(false);
  const { running: workflowRunning, run } = useWorkflowRun();
  const statusRing =
    data.status === "running" || workflowRunning
      ? "ring-2 ring-yellow-400"
      : data.status === "success"
        ? "ring-2 ring-green-500"
        : data.status === "failed"
          ? "ring-2 ring-red-500"
          : selected
            ? "ring-2 ring-blue-400"
            : "ring-1 ring-neutral-700";

  return (
    <div
      className={`relative flex h-[88px] w-[88px] flex-col items-center justify-center rounded-lg border border-neutral-700 bg-neutral-900 shadow-lg ${statusRing}`}
      style={{ borderTopColor: data.color, borderTopWidth: 3 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <Handle
        type="source"
        position={Position.Right}
        id="trigger"
        title="trigger"
        isConnectable
        style={{ top: "50%" }}
        className={`!z-30 ${TRIGGER_OUT}`}
      />
      <div className="pointer-events-none flex flex-col items-center gap-0.5 px-1">
        <NodeIcon nodeType={data.nodeType} category={catalogToCategory(data.nodeType)} />
        <div className="max-w-[76px] truncate text-center text-[10px] font-medium text-neutral-200">
          {data.label}
        </div>
      </div>
      {(hover || workflowRunning) && (
        <button
          type="button"
          title="Run workflow"
          disabled={workflowRunning}
          onClick={(e) => {
            e.stopPropagation();
            run();
          }}
          className="absolute -bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-green-600 px-2.5 py-0.5 text-[10px] font-medium text-white shadow hover:bg-green-500 disabled:opacity-60"
        >
          ▶ {workflowRunning ? "Running…" : "Run"}
        </button>
      )}
    </div>
  );
}

function TelegramActionNodeBody({
  id,
  data,
  selected,
}: {
  id: string;
  data: WorkflowNodeData;
  selected: boolean;
}) {
  const updateNodeInternals = useUpdateNodeInternals();
  const operation = getTelegramOperation(data.parameters);
  const isSendTable = operation === "send";
  const isSendCsv = operation === "send_csv";
  const isSend = isSendTable || isSendCsv;

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, operation, updateNodeInternals]);
  const statusRing =
    data.status === "running"
      ? "ring-2 ring-yellow-400"
      : data.status === "success"
        ? "ring-2 ring-green-500"
        : data.status === "failed"
          ? "ring-2 ring-red-500"
          : selected
            ? "ring-2 ring-blue-400"
            : "ring-1 ring-neutral-700";

  return (
    <div
      className={`relative flex h-[88px] w-[88px] flex-col items-center justify-center rounded-lg border border-neutral-700 bg-neutral-900 shadow-lg ${statusRing}`}
      style={{ borderTopColor: data.color, borderTopWidth: 3 }}
    >
      {isSendTable && (
        <Handle
          type="target"
          position={Position.Left}
          id="metrics"
          title="metrics — wire Comparison Table here"
          isConnectable
          style={{ top: "50%" }}
          className="!z-30 !h-3 !w-3 !border-2 !border-neutral-900 !bg-sky-400"
        />
      )}
      {isSendCsv && (
        <Handle
          type="target"
          position={Position.Left}
          id="dataset"
          title="dataset — wire Predict or CSV Upload here"
          isConnectable
          style={{ top: "50%" }}
          className="!z-30 !h-3 !w-3 !border-2 !border-neutral-900 !bg-sky-400"
        />
      )}
      {!isSend && (
        <Handle
          type="source"
          position={Position.Right}
          id="trigger"
          title="trigger"
          isConnectable
          style={{ top: "50%" }}
          className={`!z-30 ${TRIGGER_OUT}`}
        />
      )}
      <div className="pointer-events-none flex flex-col items-center gap-0.5 px-1">
        <NodeIcon nodeType={data.nodeType} category={catalogToCategory(data.nodeType)} />
        <div className="max-w-[76px] truncate text-center text-[10px] font-medium text-neutral-200">
          {data.label}
        </div>
        <div className={`text-[7px] font-semibold uppercase ${isSend ? "text-indigo-400/90" : "text-orange-400/90"}`}>
          {isSendTable ? "Table" : isSendCsv ? "CSV" : "Trigger"}
        </div>
      </div>
    </div>
  );
}

function TelegramTriggerNodeBody({
  data,
  selected,
}: {
  data: WorkflowNodeData;
  selected: boolean;
}) {
  const statusRing =
    data.status === "running"
      ? "ring-2 ring-yellow-400"
      : data.status === "success"
        ? "ring-2 ring-green-500"
        : data.status === "failed"
          ? "ring-2 ring-red-500"
          : selected
            ? "ring-2 ring-blue-400"
            : "ring-1 ring-neutral-700";

  return (
    <div
      className={`relative flex h-[88px] w-[88px] flex-col items-center justify-center rounded-lg border border-neutral-700 bg-neutral-900 shadow-lg ${statusRing}`}
      style={{ borderTopColor: data.color, borderTopWidth: 3 }}
    >
      <Handle
        type="source"
        position={Position.Right}
        id="trigger"
        title="trigger"
        isConnectable
        style={{ top: "50%" }}
        className={`!z-30 ${TRIGGER_OUT}`}
      />
      <div className="pointer-events-none flex flex-col items-center gap-0.5 px-1">
        <NodeIcon nodeType={data.nodeType} category={catalogToCategory(data.nodeType)} />
        <div className="max-w-[76px] truncate text-center text-[10px] font-medium text-neutral-200">
          {data.label}
        </div>
        <div className="text-[7px] text-sky-400/90">Telegram → Run</div>
      </div>
    </div>
  );
}

function ComparisonTableNodeBody({
  id,
  data,
  selected,
}: {
  id: string;
  data: WorkflowNodeData;
  selected: boolean;
}) {
  const updateNodeInternals = useUpdateNodeInternals();
  const inputs = getEffectiveInputs(data.nodeType, data.parameters, data.catalogEntry);
  const outputs = data.catalogEntry?.outputs ?? [{ name: "metrics", type: "metrics" }];
  const grouping = getComparisonGroupingMode(data.parameters);
  const slotCount = inputs.length;
  const canAddSlot = slotCount < MAX_COMPARISON_SLOTS;
  const bodyHeight = comparisonBodyHeight(slotCount, canAddSlot);

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, slotCount, bodyHeight, grouping, canAddSlot, updateNodeInternals]);

  const statusRing =
    data.status === "running"
      ? "ring-2 ring-yellow-400"
      : data.status === "success"
        ? "ring-2 ring-green-500"
        : data.status === "failed"
          ? "ring-2 ring-red-500"
          : selected
            ? "ring-2 ring-blue-400"
            : "ring-1 ring-neutral-700";

  return (
    <div
      className={`relative flex rounded-lg border border-neutral-700 bg-neutral-900 shadow-lg ${statusRing}`}
      style={{ width: COMPARISON_WIDTH, height: bodyHeight, borderTopColor: data.color, borderTopWidth: 3 }}
    >
      <div className="relative w-10 shrink-0" style={{ height: bodyHeight }}>
        {inputs.map((p, i) => {
          const top = comparisonRowCenterY(i);
          const slotLabel = grouping === "model" ? `M${i + 1}` : `${i + 1}`;
          return (
            <div key={`in-${p.name}`}>
              <span
                className="pointer-events-none absolute z-10 -translate-y-1/2 select-none text-[7px] font-semibold uppercase tracking-tight text-sky-200/80"
                style={{ top, left: 10 }}
                title={comparisonPortTitle(p.name, grouping)}
              >
                {slotLabel}
              </span>
              <Handle
                type="target"
                position={Position.Left}
                id={p.name}
                title={comparisonPortTitle(p.name, grouping)}
                isConnectable
                style={{ top, left: -1 }}
                className={`!z-30 ${COMPARISON_HANDLE}`}
              />
            </div>
          );
        })}
        {canAddSlot && (
          <button
            type="button"
            title="Add slot"
            onClick={(e) => {
              e.stopPropagation();
              data.onIncrementInputs?.();
            }}
            style={{ top: comparisonRowCenterY(slotCount), left: -1 }}
            className={`absolute z-40 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full ${COMPARISON_HANDLE} flex items-center justify-center text-[7px] font-bold leading-none text-neutral-900 hover:!bg-sky-300`}
          >
            +
          </button>
        )}
      </div>
      <div className="pointer-events-none flex flex-1 flex-col items-center gap-0.5 px-1 pt-3">
        <NodeIcon nodeType={data.nodeType} category={catalogToCategory(data.nodeType)} />
        <div className="max-w-[68px] truncate text-center text-[9px] font-medium leading-tight text-neutral-200">
          {data.label}
        </div>
        <div className="text-[7px] text-neutral-500">
          {grouping === "model" ? "by model" : "by metric"}
        </div>
      </div>
      {outputs.map((p, i) => (
        <Handle
          key={`out-${p.name}`}
          type="source"
          position={Position.Right}
          id={p.name}
          title={p.name}
          isConnectable
          style={{ top: comparisonRowCenterY(0) + i * 12 }}
          className="!z-30 !h-3 !w-3 !border-2 !border-neutral-900 !bg-emerald-400"
        />
      ))}
    </div>
  );
}

export function WorkflowNode({ id, data, selected }: NodeProps) {
  const d = data as WorkflowNodeData;
  if (d.nodeType === "trigger.manual") {
    return <ManualTriggerNodeBody data={d} selected={!!selected} />;
  }
  if (d.nodeType === "trigger.telegram") {
    return <TelegramTriggerNodeBody data={d} selected={!!selected} />;
  }
  if (d.nodeType === TELEGRAM_ACTION_TYPE) {
    return <TelegramActionNodeBody id={id} data={d} selected={!!selected} />;
  }
  if (d.nodeType === METRICS_TABLE_TYPE) {
    return <ComparisonTableNodeBody id={id} data={d} selected={!!selected} />;
  }

  const updateNodeInternals = useUpdateNodeInternals();
  const entry = d.catalogEntry;
  const inputs = getEffectiveInputs(d.nodeType, d.parameters, entry);
  const outputs = getEffectiveOutputs(d.nodeType, d.parameters, entry);
  const dynamic = usesDynamicInputs(d.nodeType);

  const portCount = Math.max(inputs.length, outputs.length, 1);
  const nodeHeight = nodeHeightForPorts(portCount);

  useEffect(() => {
    updateNodeInternals(id);
  }, [id, portCount, nodeHeight, d.parameters?.operation, updateNodeInternals]);

  const statusRing =
    d.status === "running"
      ? "ring-2 ring-yellow-400"
      : d.status === "success"
        ? "ring-2 ring-green-500"
        : d.status === "failed"
          ? "ring-2 ring-red-500"
          : selected
            ? "ring-2 ring-blue-400"
            : "ring-1 ring-neutral-700";

  return (
    <div
      className={`relative flex w-[88px] flex-col items-center justify-center rounded-lg border border-neutral-700 bg-neutral-900 shadow-lg ${statusRing}`}
      style={{ height: nodeHeight, borderTopColor: d.color, borderTopWidth: 3 }}
    >
      {inputs.map((p, i) => (
        <Handle
          key={`in-${p.name}`}
          type="target"
          position={Position.Left}
          id={p.name}
          title={p.name}
          isConnectable
          style={{ top: handleTopPx(i, inputs.length, nodeHeight) }}
          className="!z-20 !h-3 !w-3 !border-2 !border-neutral-900 !bg-sky-400"
        />
      ))}
      <div className="pointer-events-none flex flex-col items-center gap-0.5 px-1">
        <NodeIcon nodeType={d.nodeType} category={catalogToCategory(d.nodeType)} />
        <div className="max-w-[76px] truncate text-center text-[10px] font-medium leading-tight text-neutral-200">
          {d.label}
        </div>
        {d.nodeType === "data.csv_upload" &&
          (d.parameters?.role === "train" || d.parameters?.role === "predict") && (
            <div className="max-w-[76px] truncate text-center font-mono text-[7px] text-sky-400/90">
              {resolveIngestKey(d.parameters)}
            </div>
          )}
      </div>
      {outputs.map((p, i) => (
        <Handle
          key={`out-${p.name}`}
          type="source"
          position={Position.Right}
          id={p.name}
          title={p.name}
          isConnectable
          style={{ top: handleTopPx(i, outputs.length, nodeHeight) }}
          className="!z-20 !h-3 !w-3 !border-2 !border-neutral-900 !bg-emerald-400"
        />
      ))}
      {dynamic && (
        <button
          type="button"
          title="Add input"
          onClick={(e) => {
            e.stopPropagation();
            d.onIncrementInputs?.();
          }}
          className="absolute -bottom-2.5 left-1/2 z-30 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-blue-600 text-xs leading-none text-white hover:bg-blue-500"
        >
          +
        </button>
      )}
    </div>
  );
}
