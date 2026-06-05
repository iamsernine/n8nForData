"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InlineRename } from "@/components/InlineRename";
import { projectsApi, workflowsApi, type Project, type Workflow } from "@/lib/api";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [workflows, setWorkflows] = useState<Record<string, Workflow[]>>({});
  const [name, setName] = useState("");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const ps = await projectsApi.list();
    setProjects(ps);
    if (ps.length && !selectedProject) setSelectedProject(ps[0].id);
  };

  useEffect(() => {
    load().catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    projectsApi
      .listWorkflows(selectedProject)
      .then((w) => setWorkflows((prev) => ({ ...prev, [selectedProject]: w })))
      .catch((e) => setError(String(e)));
  }, [selectedProject]);

  const createProject = async () => {
    if (!name.trim()) return;
    await projectsApi.create(name.trim());
    setName("");
    await load();
  };

  const createWorkflow = async () => {
    if (!selectedProject) return;
    const wf = await projectsApi.createWorkflow(selectedProject, "New workflow");
    window.location.href = `/workflows/${wf.id}`;
  };

  const renameProject = async (projectId: string, newName: string) => {
    const updated = await projectsApi.update(projectId, { name: newName });
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
  };

  const renameWorkflow = async (projectId: string, workflowId: string, newName: string) => {
    const updated = await workflowsApi.update(workflowId, { name: newName });
    setWorkflows((prev) => ({
      ...prev,
      [projectId]: (prev[projectId] ?? []).map((w) => (w.id === workflowId ? { ...w, ...updated } : w)),
    }));
  };

  const currentWorkflows = selectedProject ? (workflows[selectedProject] ?? []) : [];
  const selectedProjectData = projects.find((p) => p.id === selectedProject);

  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="mb-6 text-2xl font-bold">Projects</h1>
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
      <div className="mb-8 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New project name"
          className="flex-1 rounded border border-neutral-700 bg-neutral-900 px-3 py-2"
          onKeyDown={(e) => e.key === "Enter" && void createProject()}
        />
        <button type="button" onClick={() => void createProject()} className="rounded bg-blue-600 px-4 py-2 hover:bg-blue-500">
          Add project
        </button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">Your projects</h2>
          <p className="mb-2 text-[10px] text-neutral-600">Click a name to rename</p>
          <ul className="space-y-2">
            {projects.map((p) => (
              <li key={p.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedProject(p.id)}
                  onKeyDown={(e) => e.key === "Enter" && setSelectedProject(p.id)}
                  className={`rounded px-3 py-2 ${
                    selectedProject === p.id
                      ? "bg-neutral-800 text-white"
                      : "bg-neutral-900 text-neutral-300 hover:bg-neutral-800"
                  }`}
                >
                  {selectedProject === p.id ? (
                    <InlineRename
                      value={p.name}
                      onSave={(n) => renameProject(p.id, n)}
                      className="font-medium text-white"
                      inputClassName="text-white"
                    />
                  ) : (
                    <InlineRename
                      value={p.name}
                      onSave={(n) => renameProject(p.id, n)}
                      className="text-neutral-300"
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase text-neutral-500">Workflows</h2>
              {selectedProjectData && (
                <p className="text-xs text-neutral-600">{selectedProjectData.name}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void createWorkflow()}
              disabled={!selectedProject}
              className="text-sm text-blue-400 hover:underline disabled:opacity-40"
            >
              + New workflow
            </button>
          </div>
          <p className="mb-2 text-[10px] text-neutral-600">Click a workflow name to rename</p>
          <ul className="space-y-2">
            {currentWorkflows.map((w) => (
              <li key={w.id} className="flex items-center gap-2 rounded bg-neutral-900 px-3 py-2 hover:bg-neutral-800">
                <Link href={`/workflows/${w.id}`} className="shrink-0 text-xs text-blue-400 hover:underline">
                  Open
                </Link>
                <InlineRename
                  value={w.name}
                  onSave={(n) => renameWorkflow(w.project_id, w.id, n)}
                  className="min-w-0 flex-1 text-neutral-200"
                />
              </li>
            ))}
            {!currentWorkflows.length && (
              <p className="text-sm text-neutral-600">No workflows yet.</p>
            )}
          </ul>
        </div>
      </div>
    </main>
  );
}
