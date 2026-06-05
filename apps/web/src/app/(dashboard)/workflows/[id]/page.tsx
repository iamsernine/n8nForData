"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { WorkflowEditor } from "@/features/canvas/WorkflowEditor";
import { workflowsApi, type Workflow } from "@/lib/api";

export default function WorkflowEditorPage() {
  const params = useParams();
  const id = params.id as string;
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    workflowsApi
      .get(id)
      .then(setWorkflow)
      .catch((e) => setError(String(e)));
  }, [id]);

  if (error) return <p className="p-8 text-red-400">{error}</p>;
  if (!workflow) return <p className="p-8 text-neutral-500">Loading workflow…</p>;

  return <WorkflowEditor workflow={workflow} onWorkflowChange={setWorkflow} />;
}
