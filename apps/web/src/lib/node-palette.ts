import type { NodeCatalogEntry } from "@/lib/api";

export type PaletteCategory = {
  id: string;
  label: string;
  match: (entry: NodeCatalogEntry) => boolean;
};

export const PALETTE_CATEGORIES: PaletteCategory[] = [
  {
    id: "trigger",
    label: "Triggers",
    match: (e) => e.type.startsWith("trigger."),
  },
  {
    id: "action",
    label: "Actions",
    match: (e) => e.type.startsWith("action."),
  },
  {
    id: "data",
    label: "Data",
    match: (e) => e.type.startsWith("data."),
  },
  {
    id: "cleaning",
    label: "Cleaning",
    match: (e) => e.type.startsWith("cleaning."),
  },
  {
    id: "transform",
    label: "Transform",
    match: (e) => e.type.startsWith("transform."),
  },
  {
    id: "models",
    label: "Models",
    match: (e) => e.type.startsWith("ml.") && e.type !== "ml.predict",
  },
  {
    id: "predict",
    label: "Predict",
    match: (e) => e.type === "ml.predict",
  },
  {
    id: "metrics",
    label: "Metrics",
    match: (e) => e.type.startsWith("eval."),
  },
  {
    id: "viz",
    label: "Visualization",
    match: (e) => e.type.startsWith("viz."),
  },
];

export function nodesForPaletteCategory(
  catalog: NodeCatalogEntry[],
  categoryId: string,
): NodeCatalogEntry[] {
  const cat = PALETTE_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return [];
  return catalog.filter((e) => e.implemented !== false && e.palette !== false && cat.match(e));
}

export function paletteCategoriesWithNodes(catalog: NodeCatalogEntry[]): PaletteCategory[] {
  return PALETTE_CATEGORIES.filter((cat) =>
    catalog.some((e) => e.implemented !== false && e.palette !== false && cat.match(e)),
  );
}
