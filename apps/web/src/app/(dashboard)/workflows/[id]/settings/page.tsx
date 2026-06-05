"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { workflowsApi, type Workflow } from "@/lib/api";

export default function WorkflowSettingsPage() {
  const params = useParams();
  const id = params.id as string;
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    workflowsApi
      .get(id)
      .then((w) => {
        setWorkflow(w);
        setName(w.name);
        setDescription(w.description ?? "");
      })
      .catch((e) => setError(String(e)));
  }, [id]);

  const save = async () => {
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await workflowsApi.update(id, {
        name: name.trim(),
        description: description.trim() || null,
      });
      setWorkflow(updated);
      setMessage("Saved");
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  };

  if (error && !workflow) {
    return <p className="p-8 text-red-400">{error}</p>;
  }
  if (!workflow) {
    return <p className="p-8 text-neutral-500">Loading…</p>;
  }

  return (
    <div className="mx-auto max-w-lg p-8">
      <Link href={`/workflows/${id}`} className="text-sm text-neutral-500 hover:text-white">
        ← Back to canvas
      </Link>
      <h1 className="mt-4 text-xl font-semibold text-white">Workflow settings</h1>

      <div className="mt-6 space-y-4">
        <div>
          <label className="block text-xs text-neutral-500">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm"
            maxLength={120}
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-500">Description (optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm"
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        {message && <p className="text-sm text-green-400">{message}</p>}
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
