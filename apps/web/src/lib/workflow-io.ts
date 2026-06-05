import type { WorkflowGraph } from "@/lib/api";

export const WORKFLOW_EXPORT_FORMAT = "dataflow-workflow";
export const WORKFLOW_EXPORT_VERSION = "1.0";

export type WorkflowExportFile = {
  format: typeof WORKFLOW_EXPORT_FORMAT;
  format_version: typeof WORKFLOW_EXPORT_VERSION;
  exported_at: string;
  name: string;
  graph: WorkflowGraph;
};

export type WorkflowImportResult = {
  graph: WorkflowGraph;
  name: string | null;
  warnings: string[];
};

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function buildWorkflowExport(name: string, graph: WorkflowGraph): WorkflowExportFile {
  return {
    format: WORKFLOW_EXPORT_FORMAT,
    format_version: WORKFLOW_EXPORT_VERSION,
    exported_at: new Date().toISOString(),
    name,
    graph,
  };
}

export function downloadWorkflowExport(name: string, graph: WorkflowGraph): void {
  const payload = buildWorkflowExport(name, graph);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(name) || "workflow"}.dataflow.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function normalizeGraph(raw: unknown): WorkflowGraph | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) return null;
  return {
    version: typeof raw.version === "string" ? raw.version : "1.0",
    nodes: raw.nodes as WorkflowGraph["nodes"],
    edges: raw.edges as WorkflowGraph["edges"],
    viewport: isRecord(raw.viewport)
      ? {
          x: Number(raw.viewport.x) || 0,
          y: Number(raw.viewport.y) || 0,
          zoom: Number(raw.viewport.zoom) || 1,
        }
      : { x: 0, y: 0, zoom: 1 },
  };
}

export function parseWorkflowImport(text: string): WorkflowImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON file.");
  }

  if (!isRecord(parsed)) {
    throw new Error("Workflow file must be a JSON object.");
  }

  const warnings: string[] = [];
  let graph: WorkflowGraph | null = null;
  let name: string | null = null;

  if (parsed.format === WORKFLOW_EXPORT_FORMAT) {
    if (parsed.format_version !== WORKFLOW_EXPORT_VERSION) {
      warnings.push(`File format version is ${String(parsed.format_version)}; expected ${WORKFLOW_EXPORT_VERSION}.`);
    }
    if (typeof parsed.name === "string") name = parsed.name;
    graph = normalizeGraph(parsed.graph);
  } else {
    graph = normalizeGraph(parsed);
  }

  if (!graph) {
    throw new Error("Missing or invalid workflow graph (nodes + edges required).");
  }

  if (graph.nodes.length === 0) {
    throw new Error("Workflow has no nodes.");
  }

  for (const node of graph.nodes) {
    if (node.type === "data.csv_upload") {
      const path = node.parameters?.upload_path ?? node.parameters?.file_path;
      if (path) {
        warnings.push(
          "CSV Upload paths are included — re-upload CSV on this machine if the file is missing.",
        );
        break;
      }
    }
  }

  return { graph, name, warnings };
}
