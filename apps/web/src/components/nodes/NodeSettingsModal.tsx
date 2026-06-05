"use client";

import type { Node } from "@xyflow/react";
import type { NodeCatalogEntry, TriggerInfo } from "@/lib/api";
import { NodeParameterForm } from "./NodeParameterForm";

type Props = {
  node: Node | null;
  catalogEntry?: NodeCatalogEntry;
  triggerInfo?: TriggerInfo | null;
  open: boolean;
  onClose: () => void;
  onChangeParam: (nodeId: string, key: string, value: unknown) => void;
  onLog?: (message: string) => void;
};

export function NodeSettingsModal({
  node,
  catalogEntry,
  triggerInfo,
  open,
  onClose,
  onChangeParam,
  onLog,
}: Props) {
  if (!open || !node) return null;

  const data = node.data as {
    label: string;
    nodeType: string;
    parameters: Record<string, unknown>;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-950 p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-medium text-white">{data.label}</h2>
            <p className="text-xs text-neutral-500">{data.nodeType}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            ✕
          </button>
        </div>
        <NodeParameterForm
          nodeType={data.nodeType}
          catalogEntry={catalogEntry}
          parameters={data.parameters ?? {}}
          triggerInfo={triggerInfo}
          onChange={(key, value) => onChangeParam(node.id, key, value)}
          onUploadMessage={onLog}
        />
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-500"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
