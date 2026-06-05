"use client";

export type LogEntry = {
  id: string;
  level: "info" | "warn" | "error" | "success";
  message: string;
  at: string;
};

const LEVEL_STYLES = {
  info: "text-neutral-400",
  warn: "text-amber-400",
  error: "text-red-400",
  success: "text-green-400",
};

export function ActivityLog({ entries }: { entries: LogEntry[] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Activity</p>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto rounded border border-neutral-800 bg-neutral-900/50 p-2">
        {entries.length === 0 ? (
          <p className="text-xs text-neutral-600">Connections, saves, and runs are logged here.</p>
        ) : (
          entries.map((e) => (
            <div key={e.id} className="text-[11px] leading-snug">
              <span className="text-neutral-600">{e.at}</span>{" "}
              <span className={LEVEL_STYLES[e.level]}>{e.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function newLogEntry(level: LogEntry["level"], message: string): LogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level,
    message,
    at: new Date().toLocaleTimeString(),
  };
}
