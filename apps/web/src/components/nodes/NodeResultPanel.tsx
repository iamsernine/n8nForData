export type DataProfileResult = {
  kind: "data_profile";
  shape: [number, number];
  columns: string[];
  dtypes: Record<string, string>;
  missing_pct: Record<string, number>;
  duplicates: number;
  warnings: string[];
  suggested_target: string | null;
  numeric_stats: Record<string, { min: number; max: number; mean: number; std: number }>;
  categorical_stats: Record<string, { unique: number; top_values: [string, number][] }>;
  class_balance: Record<string, number> | null;
  sample: Record<string, string>[];
};

export type PredictionsResult = {
  kind: "predictions";
  prediction_column?: string;
  prediction_columns?: string[];
  shape: [number, number];
  columns: string[];
  head: Record<string, string>[];
};

export type MetricsTableResult = {
  kind: "metrics_table";
  metric_family: string;
  metric_name?: string;
  columns: string[];
  rows: Record<string, string | number>[];
};

function isDataProfile(r: Record<string, unknown>): r is DataProfileResult {
  return r.kind === "data_profile";
}

function isPredictions(r: Record<string, unknown>): r is PredictionsResult {
  return r.kind === "predictions";
}

function isMetricsTable(r: Record<string, unknown>): r is MetricsTableResult {
  return r.kind === "metrics_table";
}

function isSingleMetric(r: Record<string, unknown>): boolean {
  return r.kind === "metric" && typeof r.value === "number";
}

function LegacyTable({ result }: { result: DatasetPreviewResult }) {
  const [rows, cols] = result.shape;
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-neutral-500">
        {rows} rows × {cols} columns (legacy preview)
      </p>
      <div className="overflow-x-auto rounded border border-neutral-800">
        <table className="w-full min-w-max border-collapse text-left text-[11px]">
          <tbody>
            {result.head.map((row, i) => (
              <tr key={i} className="border-b border-neutral-800/80">
                {result.columns.map((col) => (
                  <td key={col} className="whitespace-nowrap px-2 py-1 text-neutral-300">
                    {row[col] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type DatasetPreviewResult = {
  columns: string[];
  shape: [number, number];
  head: Record<string, string>[];
};

function DataProfilerPanel({ result }: { result: DataProfileResult }) {
  const [rows, cols] = result.shape;
  return (
    <div className="mt-3 space-y-3">
      <div className="rounded border border-violet-900/50 bg-violet-950/20 px-2 py-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-300">Data Profiler</p>
        <p className="text-xs text-neutral-400">
          {rows} rows × {cols} columns · {result.duplicates} duplicates
        </p>
      </div>

      {result.suggested_target && (
        <div className="rounded border border-green-900/40 bg-green-950/20 px-2 py-1.5 text-xs">
          <span className="text-neutral-500">Suggested target: </span>
          <span className="font-medium text-green-300">{result.suggested_target}</span>
          <span className="text-neutral-600"> — use in Train/Test Split</span>
        </div>
      )}

      {result.warnings.length > 0 && (
        <ul className="space-y-1 text-[11px] text-amber-400">
          {result.warnings.map((w) => (
            <li key={w}>⚠ {w}</li>
          ))}
        </ul>
      )}

      {result.class_balance && (
        <div>
          <p className="mb-1 text-[10px] uppercase text-neutral-600">Class balance</p>
          <div className="flex flex-wrap gap-1">
            {Object.entries(result.class_balance).map(([label, count]) => (
              <span
                key={label}
                className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-300"
              >
                {label}: {count}
              </span>
            ))}
          </div>
        </div>
      )}

      {Object.keys(result.numeric_stats).length > 0 && (
        <div>
          <p className="mb-1 text-[10px] uppercase text-neutral-600">Numeric columns</p>
          <div className="max-h-32 space-y-1 overflow-y-auto text-[10px] text-neutral-400">
            {Object.entries(result.numeric_stats).map(([col, s]) => (
              <p key={col}>
                <span className="text-neutral-300">{col}</span>: {s.min}–{s.max}, μ={s.mean}
              </p>
            ))}
          </div>
        </div>
      )}

      {Object.keys(result.categorical_stats).length > 0 && (
        <div>
          <p className="mb-1 text-[10px] uppercase text-neutral-600">Categories</p>
          <div className="max-h-28 space-y-1 overflow-y-auto text-[10px] text-neutral-400">
            {Object.entries(result.categorical_stats).map(([col, s]) => (
              <p key={col}>
                <span className="text-neutral-300">{col}</span> ({s.unique} unique):{" "}
                {s.top_values.map(([v, n]) => `${v}(${n})`).join(", ")}
              </p>
            ))}
          </div>
        </div>
      )}

      <details className="text-[11px]">
        <summary className="cursor-pointer text-neutral-500">Sample rows</summary>
        <div className="mt-1 overflow-x-auto rounded border border-neutral-800">
          <table className="w-full border-collapse text-left text-[10px]">
            <tbody>
              {result.sample.map((row, i) => (
                <tr key={i} className="border-t border-neutral-800">
                  {result.columns.map((col) => (
                    <td key={col} className="whitespace-nowrap px-1.5 py-0.5 text-neutral-400">
                      {row[col] ?? ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function PredictionsPanel({ result }: { result: PredictionsResult }) {
  const highlight = new Set(
    result.prediction_columns ??
      (result.prediction_column ? [result.prediction_column] : []),
  );
  return (
    <div className="mt-3 space-y-2">
      <div className="rounded border border-emerald-900/50 bg-emerald-950/20 px-2 py-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">Predictions</p>
        <p className="text-xs text-neutral-400">
          {result.shape[0]} rows · {highlight.size} prediction column(s)
        </p>
      </div>
      <div className="overflow-x-auto rounded border border-neutral-800">
        <table className="w-full min-w-max border-collapse text-left text-[11px]">
          <thead>
            <tr className="border-b border-neutral-700 bg-neutral-900">
              {result.columns.map((col) => (
                <th
                  key={col}
                  className={`whitespace-nowrap px-2 py-1 font-medium ${
                    highlight.has(col) ? "text-emerald-300" : "text-neutral-500"
                  }`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.head.map((row, i) => (
              <tr key={i} className="border-b border-neutral-800/80">
                {result.columns.map((col) => (
                  <td
                    key={col}
                    className={`whitespace-nowrap px-2 py-1 ${
                      highlight.has(col) ? "font-medium text-emerald-300" : "text-neutral-400"
                    }`}
                  >
                    {row[col] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MetricsTablePanel({ result }: { result: MetricsTableResult }) {
  const metricCols =
    result.columns.length > 1
      ? result.columns.filter((c) => c !== "algorithm")
      : result.metric_name
        ? [result.metric_name]
        : ["value"];

  return (
    <div className="mt-3 space-y-2">
      <div className="rounded border border-violet-900/50 bg-violet-950/20 px-2 py-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-300">
          Metrics comparison
        </p>
        <p className="text-xs text-neutral-400">{result.metric_family}</p>
      </div>
      <table className="w-full border-collapse text-left text-[11px]">
        <thead>
          <tr className="border-b border-neutral-700 text-neutral-500">
            <th className="px-2 py-1">Algorithm</th>
            {metricCols.map((col) => (
              <th key={col} className="px-2 py-1 capitalize">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row, i) => (
            <tr key={i} className="border-b border-neutral-800">
              <td className="px-2 py-1 text-neutral-200">{row.algorithm}</td>
              {metricCols.map((col) => {
                const val = col === result.metric_name && row.value != null ? row.value : row[col];
                return (
                  <td key={col} className="px-2 py-1 font-medium text-violet-300">
                    {typeof val === "number" ? val.toFixed(4) : val != null ? String(val) : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SingleMetricPanel({ result }: { result: Record<string, unknown> }) {
  const name = String(result.metric_name ?? "metric");
  const algo = String(result.algorithm ?? "Model");
  const value = result.value as number;
  return (
    <div className="mt-3 rounded border border-neutral-800 bg-neutral-900 p-2">
      <p className="text-xs text-neutral-500">{algo}</p>
      <p className="text-lg font-medium text-green-400">
        {name}: {value.toFixed(4)}
      </p>
    </div>
  );
}

export function NodeResultPanel({ result }: { result: Record<string, unknown> }) {
  if (isMetricsTable(result)) return <MetricsTablePanel result={result} />;
  if (isSingleMetric(result)) return <SingleMetricPanel result={result} />;
  if (typeof result.accuracy === "number" && !result.kind) {
    return (
      <div className="mt-3 rounded border border-neutral-800 bg-neutral-900 p-2">
        <p className="text-xs text-neutral-500">Metric</p>
        <p className="text-lg font-medium text-green-400">
          Accuracy: {(result.accuracy as number).toFixed(4)}
        </p>
      </div>
    );
  }

  if (isDataProfile(result)) return <DataProfilerPanel result={result} />;
  if (isPredictions(result)) return <PredictionsPanel result={result} />;

  if (Array.isArray(result.columns) && Array.isArray(result.head)) {
    return (
      <LegacyTable
        result={result as unknown as DatasetPreviewResult & { head: Record<string, string>[] }}
      />
    );
  }

  return (
    <pre className="mt-3 max-h-48 overflow-auto rounded border border-neutral-800 bg-neutral-900 p-2 text-[10px] text-neutral-400">
      {JSON.stringify(result, null, 2)}
    </pre>
  );
}
