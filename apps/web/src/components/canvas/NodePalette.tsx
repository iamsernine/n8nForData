"use client";

import { useMemo, useState } from "react";
import type { NodeCatalogEntry } from "@/lib/api";
import { catalogToCategory } from "@/features/canvas/graph-adapter";
import { NodeIcon } from "@/lib/node-icons";
import { nodesForPaletteCategory, paletteCategoriesWithNodes } from "@/lib/node-palette";

type Props = {
  catalog: NodeCatalogEntry[];
  onPick: (entry: NodeCatalogEntry) => void;
};

export function NodePalette({ catalog, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const categories = useMemo(() => paletteCategoriesWithNodes(catalog), [catalog]);
  const items = useMemo(
    () => (categoryId ? nodesForPaletteCategory(catalog, categoryId) : []),
    [catalog, categoryId],
  );
  const activeCategory = categories.find((c) => c.id === categoryId);

  if (!open) {
    return (
      <div className="border-b border-neutral-800 p-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded bg-blue-600 px-2 py-2 text-sm font-medium text-white hover:bg-blue-500"
        >
          <span className="text-lg leading-none">+</span>
          Add node
        </button>
      </div>
    );
  }

  if (categoryId && activeCategory) {
    return (
      <div className="flex min-h-0 flex-col border-b border-neutral-800">
        <div className="flex items-center gap-1 border-b border-neutral-800/80 p-2">
          <button
            type="button"
            onClick={() => setCategoryId(null)}
            className="rounded px-1.5 py-0.5 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            ←
          </button>
          <p className="text-xs font-semibold text-neutral-300">{activeCategory.label}</p>
        </div>
        <ul className="max-h-48 space-y-0.5 overflow-y-auto p-2">
          {items.map((item) => (
            <li key={item.type}>
              <button
                type="button"
                onClick={() => {
                  onPick(item);
                  setOpen(false);
                  setCategoryId(null);
                }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-neutral-200 hover:bg-neutral-800"
              >
                <NodeIcon nodeType={item.type} category={catalogToCategory(item.type)} />
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-col border-b border-neutral-800">
      <div className="flex items-center justify-between border-b border-neutral-800/80 px-2 py-1.5">
        <p className="text-[10px] font-semibold uppercase text-neutral-500">Add node</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-neutral-500 hover:text-white"
        >
          ✕
        </button>
      </div>
      <ul className="space-y-0.5 p-2">
        {categories.map((cat) => (
          <li key={cat.id}>
            <button
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-neutral-200 hover:bg-neutral-800"
            >
              <span>{cat.label}</span>
              <span className="text-neutral-600">→</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
