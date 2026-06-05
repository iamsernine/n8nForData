import type { NodeCatalogEntry } from "@/lib/api";

export const METRICS_TABLE_TYPE = "viz.metrics_table";
export const TELEGRAM_ACTION_TYPE = "action.telegram";
export const MAX_COMPARISON_SLOTS = 12;

export type ComparisonGroupingMode = "metric_type" | "model";
export type TelegramOperation = "trigger" | "send" | "send_csv";

export function getComparisonGroupingMode(
  parameters: Record<string, unknown> | undefined,
): ComparisonGroupingMode {
  const mode = parameters?.grouping_mode;
  return mode === "model" ? "model" : "metric_type";
}

export function getTelegramOperation(
  parameters: Record<string, unknown> | undefined,
): TelegramOperation {
  const op = parameters?.operation;
  if (op === "send" || op === "send_csv") return op;
  return "trigger";
}

export function telegramIsTriggerMode(parameters: Record<string, unknown> | undefined): boolean {
  return getTelegramOperation(parameters) === "trigger";
}

export function metricPortNames(count: number): string[] {
  const n = Math.max(1, Math.min(Math.floor(count), 12));
  return Array.from({ length: n }, (_, i) => `metrics_${i + 1}`);
}

export function getEffectiveInputs(
  nodeType: string,
  parameters: Record<string, unknown> | undefined,
  catalogEntry?: NodeCatalogEntry,
): { name: string; type: string; required?: boolean }[] {
  const params = parameters ?? {};
  if (nodeType === METRICS_TABLE_TYPE) {
    const count = Number(params.metric_input_count ?? 2);
    return metricPortNames(count).map((name) => ({ name, type: "metrics" }));
  }
  if (nodeType === TELEGRAM_ACTION_TYPE) {
    const op = getTelegramOperation(params);
    if (op === "send") return [{ name: "metrics", type: "metrics", required: true }];
    if (op === "send_csv") return [{ name: "dataset", type: "dataset", required: true }];
  }
  if (nodeType === TELEGRAM_ACTION_TYPE) {
    return [];
  }
  return catalogEntry?.inputs ?? [];
}

export function getEffectiveOutputs(
  nodeType: string,
  parameters: Record<string, unknown> | undefined,
  catalogEntry?: NodeCatalogEntry,
): { name: string; type: string }[] {
  const params = parameters ?? {};
  if (nodeType === TELEGRAM_ACTION_TYPE) {
    const op = getTelegramOperation(params);
    if (op === "send" || op === "send_csv") return [];
  }
  if (nodeType === TELEGRAM_ACTION_TYPE) {
    return [{ name: "trigger", type: "trigger" }];
  }
  return catalogEntry?.outputs ?? [{ name: "dataset", type: "dataset" }];
}

export function usesDynamicInputs(nodeType: string): boolean {
  return nodeType === METRICS_TABLE_TYPE;
}

export function usesDynamicOutputs(nodeType: string): boolean {
  return nodeType === TELEGRAM_ACTION_TYPE;
}

export function defaultParametersForType(nodeType: string): Record<string, unknown> {
  if (nodeType === METRICS_TABLE_TYPE) {
    return { metric_input_count: 2, grouping_mode: "metric_type" as ComparisonGroupingMode };
  }
  if (nodeType === TELEGRAM_ACTION_TYPE) {
    return {
      operation: "trigger" as TelegramOperation,
      start_command: "/start",
      message_title: "Comparison Table",
      file_name: "predictions.csv",
      file_caption: "Predictions export",
    };
  }
  if (nodeType === "ml.predict") return { model_sources: {} };
  if (nodeType === "data.csv_upload") return { role: "train", ingest_name: "train" };
  return {};
}

export function comparisonSlotHint(mode: ComparisonGroupingMode): string {
  if (mode === "model") {
    return "One slot per model — connect every metric for that model to the same slot (LR Accuracy + LR F1 → slot M1). 3 models = 3 slots.";
  }
  return "One slot per metric type — connect every model for that metric to the same slot (LR F1 + KNN F1 → slot 1). 3 metrics = 3 slots.";
}
