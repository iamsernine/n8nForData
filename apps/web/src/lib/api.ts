import {
  clearSession,
  getRefreshToken,
  getToken,
  redirectToLogin,
  refreshSession,
  setTokens,
} from "@/lib/session";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

export { clearSession, getToken } from "@/lib/session";

/** Store access + refresh tokens after login/register. */
export function setAuthTokens(access: string, refresh: string) {
  setTokens(access, refresh);
}

export function setToken(access: string | null) {
  if (access) setTokens(access, getRefreshToken());
  else clearSession();
}

async function parseError(res: Response): Promise<string> {
  const err = await res.json().catch(() => ({ detail: res.statusText }));
  const detail = err.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d: { msg?: string }) => d.msg).join(", ");
  return JSON.stringify(err);
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  auth = true,
): Promise<T> {
  const doFetch = async (accessToken: string | null) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string>),
    };
    if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(`${API_BASE}${path}`, { ...init, headers });
  };

  let res = await doFetch(auth ? getToken() : null);

  if (res.status === 401 && auth) {
    const refreshed = await refreshSession(API_BASE);
    if (refreshed) {
      res = await doFetch(getToken());
    }
  }

  if (res.status === 401 && auth) {
    clearSession();
    redirectToLogin();
    throw new Error("Session expired. Please sign in again.");
  }

  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export type User = { id: string; email: string; display_name: string };
export type Project = { id: string; name: string; description: string | null; created_at: string };
export type Workflow = {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  status: string;
  graph?: WorkflowGraph | null;
  current_version_id: string | null;
};
export type WorkflowGraph = {
  version: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  viewport?: { x: number; y: number; zoom: number };
};
export type GraphNode = {
  id: string;
  type: string;
  position: { x: number; y: number };
  parameters: Record<string, unknown>;
};
export type GraphEdge = {
  id: string;
  source: { node: string; port: string };
  target: { node: string; port: string };
};
export type NodeCatalogEntry = {
  type: string;
  label: string;
  category: string;
  implemented?: boolean;
  palette?: boolean;
  parameter_schema?: Record<string, unknown>;
  inputs: { name: string; type: string; required?: boolean }[];
  outputs: { name: string; type: string }[];
};
export type Execution = {
  id: string;
  workflow_id: string;
  status: string;
  trigger?: string;
  error_summary?: string | null;
  node_executions: {
    node_id: string;
    node_type: string;
    status: string;
    duration_ms?: number | null;
    error_detail?: { message?: string } | null;
    result?: Record<string, unknown> | null;
    has_model?: boolean;
  }[];
};

export const authApi = {
  register: (email: string, password: string, display_name: string) =>
    api<{ access_token: string; refresh_token: string }>(
      "/auth/register",
      { method: "POST", body: JSON.stringify({ email, password, display_name }) },
      false,
    ),
  login: (email: string, password: string) =>
    api<{ access_token: string; refresh_token: string }>(
      "/auth/login-json",
      { method: "POST", body: JSON.stringify({ email, password }) },
      false,
    ),
  me: () => api<User>("/auth/me"),
  refresh: () => refreshSession(API_BASE),
};

export const projectsApi = {
  list: () => api<Project[]>("/projects"),
  create: (name: string, description?: string) =>
    api<Project>("/projects", { method: "POST", body: JSON.stringify({ name, description }) }),
  update: (id: string, data: { name?: string; description?: string | null }) =>
    api<Project>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  listWorkflows: (projectId: string) => api<Workflow[]>(`/projects/${projectId}/workflows`),
  createWorkflow: (projectId: string, name: string) =>
    api<Workflow>(`/projects/${projectId}/workflows`, {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
};

export type ValidateResponse = {
  valid: boolean;
  errors: { code?: string; message: string; node_id?: string | null }[];
};

export type TriggerInfo = {
  has_manual: boolean;
  telegram: {
    mode: string;
    active: boolean;
    webhook_url?: string | null;
    start_command?: string;
    polling?: boolean;
    note?: string;
  };
};

export const workflowsApi = {
  get: (id: string) => api<Workflow>(`/workflows/${id}`),
  getTriggers: (id: string) => api<TriggerInfo>(`/workflows/${id}/triggers`),
  getLatestExecution: (id: string) =>
    api<Execution | null>(`/workflows/${id}/executions/latest`),
  update: (id: string, data: { name?: string; description?: string | null }) =>
    api<Workflow>(`/workflows/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  validate: (id: string, graph: WorkflowGraph) =>
    api<ValidateResponse>(`/workflows/${id}/validate`, {
      method: "POST",
      body: JSON.stringify({ graph, commit_message: "" }),
    }),
  saveVersion: (id: string, graph: WorkflowGraph) =>
    api<{ version_id: string; telegram_trigger?: TriggerInfo["telegram"] & { note?: string } }>(
      `/workflows/${id}/versions`,
      {
        method: "POST",
        body: JSON.stringify({ graph, commit_message: "Canvas save" }),
      },
    ),
  execute: (id: string) =>
    api<Execution>(`/workflows/${id}/execute`, { method: "POST", body: "{}" }),
};

export const executionsApi = {
  get: (id: string) => api<Execution>(`/executions/${id}`),
};

export async function downloadNodeModel(
  executionId: string,
  nodeId: string,
  filename: string,
): Promise<void> {
  const { getToken, refreshSession, clearSession, redirectToLogin } = await import("@/lib/session");
  const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

  const doFetch = (token: string | null) =>
    fetch(`${API}/executions/${executionId}/nodes/${nodeId}/download/model`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

  let res = await doFetch(getToken());
  if (res.status === 401) {
    const ok = await refreshSession(API);
    if (ok) res = await doFetch(getToken());
  }
  if (res.status === 401) {
    clearSession();
    redirectToLogin();
    throw new Error("Session expired");
  }
  if (!res.ok) throw new Error("Model download failed");

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const nodesApi = {
  list: () => api<NodeCatalogEntry[]>("/nodes"),
};

export async function uploadCsv(file: File): Promise<{ path: string; upload_id: string }> {
  const form = new FormData();
  form.append("file", file);

  const doUpload = (token: string | null) =>
    fetch(`${API_BASE}/uploads`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });

  let res = await doUpload(getToken());
  if (res.status === 401) {
    const refreshed = await refreshSession(API_BASE);
    if (refreshed) res = await doUpload(getToken());
  }
  if (res.status === 401) {
    clearSession();
    redirectToLogin();
    throw new Error("Session expired. Please sign in again.");
  }
  if (!res.ok) throw new Error("Upload failed");
  return res.json();
}
