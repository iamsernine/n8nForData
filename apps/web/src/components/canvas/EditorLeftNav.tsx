"use client";

import Link from "next/link";
import type { Node } from "@xyflow/react";
import type { NodeCatalogEntry } from "@/lib/api";
import { InlineRename } from "@/components/InlineRename";
import { NodePalette } from "@/components/canvas/NodePalette";

type Props = {
  workflowId: string;
  workflowName: string;
  nodes: Node[];
  selectedId: string | null;
  catalog: NodeCatalogEntry[];
  onSelectNode: (id: string) => void;
  onAddNode: (entry: NodeCatalogEntry) => void;
  onRenameWorkflow?: (name: string) => Promise<void>;
};

export function EditorLeftNav({
  workflowId,
  workflowName,
  nodes,
  selectedId,
  catalog,
  onSelectNode,
  onAddNode,
  onRenameWorkflow,
}: Props) {
  return (
    <aside className="flex w-52 shrink-0 flex-col border-r border-neutral-800 bg-neutral-950">
      <div className="border-b border-neutral-800 p-3">
        <Link href="/projects" className="text-xs text-neutral-500 hover:text-white">
          ← Projects
        </Link>
        <p className="mt-2 text-sm font-medium text-white" title={workflowName}>
          {onRenameWorkflow ? (
            <InlineRename
              value={workflowName}
              onSave={onRenameWorkflow}
              className="w-full font-medium text-white"
              inputClassName="text-white"
            />
          ) : (
            <span className="block truncate">{workflowName}</span>
          )}
        </p>
      </div>
      <nav className="flex flex-col gap-0.5 p-2 text-sm">
        <Link
          href={`/workflows/${workflowId}`}
          className="rounded bg-neutral-800 px-2 py-1.5 text-neutral-200"
        >
          Canvas
        </Link>
        <Link
          href={`/workflows/${workflowId}/runs`}
          className="rounded px-2 py-1.5 text-neutral-400 hover:bg-neutral-900 hover:text-white"
        >
          Runs
        </Link>
        <Link
          href={`/workflows/${workflowId}/settings`}
          className="rounded px-2 py-1.5 text-neutral-400 hover:bg-neutral-900 hover:text-white"
        >
          Workflow settings
        </Link>
        <Link href="/projects" className="rounded px-2 py-1.5 text-neutral-400 hover:bg-neutral-900 hover:text-white">
          Dashboard
        </Link>
      </nav>
      <NodePalette catalog={catalog} onPick={onAddNode} />
      <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-neutral-800 p-2">
        <p className="mb-2 text-[10px] font-semibold uppercase text-neutral-600">Nodes on canvas</p>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
          {nodes.length === 0 ? (
            <li className="text-xs text-neutral-600">Empty — use + to add</li>
          ) : (
            nodes.map((n) => {
              const d = n.data as { label: string; status?: string };
              const isSelected = n.selected || n.id === selectedId;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onSelectNode(n.id)}
                    className={`w-full truncate rounded px-2 py-1 text-left text-xs ${
                      isSelected
                        ? "bg-neutral-800 text-white"
                        : "text-neutral-400 hover:bg-neutral-900"
                    }`}
                  >
                    {d.status === "failed" && <span className="text-red-400">● </span>}
                    {d.status === "success" && <span className="text-green-400">● </span>}
                    {d.label}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </aside>
  );
}
