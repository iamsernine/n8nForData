export interface ExecutionSummary {
  id: string;
  status: "queued" | "running" | "success" | "failed" | "cancelled";
  workflow_id: string;
  created_at: string;
}
