"use client";

import { useMemo, useState } from "react";
import type { NodeCatalogEntry } from "@/lib/api";
import { catalogToCategory } from "@/features/canvas/graph-adapter";
import { NodeIcon } from "@/lib/node-icons";
import { nodesForPaletteCategory, paletteCategoriesWithNodes } from "@/lib/node-palette";

type Props = {
  open: boolean;
  anchor: { x: number; y: number };
  catalog: NodeCatalogEntry[];
  onPick: (entry: NodeCatalogEntry) => void;
  onClose: () => void;
};

export function AddNodeMenu({ open, anchor, catalog, onPick, onClose }: Props) {
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const categories = useMemo(() => paletteCategoriesWithNodes(catalog), [catalog]);
  const items = useMemo(
    () => (categoryId ? nodesForPaletteCategory(catalog, categoryId) : []),
    [catalog, categoryId],
  );
  const activeCategory = categories.find((c) => c.id === categoryId);

  if (!open) return null;

  const resetClose = () => {
    setCategoryId(null);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={resetClose} />
      <div
        className="fixed z-50 max-h-[70vh] w-64 overflow-y-auto rounded-lg border border-neutral-700 bg-neutral-900 shadow-2xl"
        style={{ left: Math.min(anchor.x, window.innerWidth - 280), top: Math.min(anchor.y, window.innerHeight - 400) }}
      >
        {categoryId && activeCategory ? (
          <>
            <div className="flex items-center gap-1 border-b border-neutral-800 px-3 py-2">
              <button
                type="button"
                onClick={() => setCategoryId(null)}
                className="text-xs text-neutral-400 hover:text-white"
              >
                ←
              </button>
              <p className="text-xs font-semibold uppercase text-neutral-500">{activeCategory.label}</p>
            </div>
            <div className="p-2">
              {items.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-neutral-200 hover:bg-neutral-800"
                  onClick={() => {
                    onPick(item);
                    setCategoryId(null);
                    onClose();
                  }}
                >
                  <NodeIcon nodeType={item.type} category={catalogToCategory(item.type)} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="border-b border-neutral-800 px-3 py-2 text-xs font-semibold uppercase text-neutral-500">
              Add node
            </p>
            <div className="p-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm text-neutral-200 hover:bg-neutral-800"
                  onClick={() => setCategoryId(cat.id)}
                >
                  <span>{cat.label}</span>
                  <span className="text-neutral-600">→</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
