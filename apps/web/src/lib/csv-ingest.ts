/** CSV Upload ingest keys — must match API csv_ingest.py rules. */

export function normalizeIngestName(name: string, role: string): string {
  const raw = (name || role || "data")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return raw || role;
}

export function resolveIngestKey(parameters: Record<string, unknown> | undefined): string {
  const params = parameters ?? {};
  const explicit = String(params.ingest_name ?? params.ingest_key ?? "").trim();
  const role = String(params.role ?? "train");
  if (explicit) return normalizeIngestName(explicit, role);
  return normalizeIngestName(role, role);
}

export function suggestIngestName(
  role: string,
  existingKeys: string[],
): string {
  const base = role === "predict" ? "predict" : "train";
  if (!existingKeys.includes(base)) return base;
  let n = 2;
  while (existingKeys.includes(`${base}_${n}`)) n += 1;
  return `${base}_${n}`;
}

export function collectCsvIngestKeys(
  nodes: { data?: { nodeType?: string; parameters?: Record<string, unknown> } }[],
): string[] {
  return nodes
    .filter((n) => (n.data as { nodeType?: string })?.nodeType === "data.csv_upload")
    .map((n) =>
      resolveIngestKey((n.data as { parameters?: Record<string, unknown> }).parameters),
    );
}
