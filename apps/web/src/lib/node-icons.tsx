import type { ReactNode } from "react";

const CATEGORY_ICONS: Record<string, ReactNode> = {
  data: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 6h16v12H4z" />
      <path d="M8 10h8M8 14h5" />
    </svg>
  ),
  cleaning: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 3l8 4v6c0 4-3.5 7-8 8-4.5-1-8-4-8-8V7l8-4z" />
    </svg>
  ),
  transform: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 7h6v6H4zM14 11h6v6h-6z" />
      <path d="M10 10l4 4" />
    </svg>
  ),
  ml: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="6" cy="18" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 16l4-4 4-4" />
    </svg>
  ),
  eval: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 12h16M12 4v16" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
  viz: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 18V6l8 6 8-6v12" />
    </svg>
  ),
  trigger: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
    </svg>
  ),
  action: (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
};

const TYPE_ICONS: Record<string, ReactNode> = {
  "data.csv_upload": CATEGORY_ICONS.data,
  "action.telegram": (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M21 5L12 11 3 5" />
      <path d="M21 5v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5l10 6 10-6z" />
    </svg>
  ),
  "trigger.telegram": (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M21 5L12 11 3 5" />
      <path d="M21 5v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5l10 6 10-6z" />
    </svg>
  ),
  "ml.predict": CATEGORY_ICONS.ml,
  "viz.dataset_preview": (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 4h16v16H4z" />
      <path d="M8 8h8M8 12h5M8 16h6" />
      <circle cx="17" cy="7" r="2" fill="currentColor" stroke="none" />
    </svg>
  ),
  "eval.accuracy": CATEGORY_ICONS.eval,
};

export function NodeIcon({ nodeType, category }: { nodeType: string; category: string }) {
  const icon = TYPE_ICONS[nodeType] ?? CATEGORY_ICONS[category] ?? CATEGORY_ICONS.data;
  return <span className="text-neutral-300">{icon}</span>;
}
