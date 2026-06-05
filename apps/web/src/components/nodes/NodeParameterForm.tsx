"use client";

import type { NodeCatalogEntry, TriggerInfo } from "@/lib/api";
import { uploadCsv } from "@/lib/api";
import { normalizeIngestName, resolveIngestKey } from "@/lib/csv-ingest";
import { comparisonSlotHint, getComparisonGroupingMode, getTelegramOperation, TELEGRAM_ACTION_TYPE, type ComparisonGroupingMode } from "@/lib/dynamic-ports";

type SchemaProperty = {
  type?: string | string[];
  title?: string;
  default?: unknown;
  enum?: string[];
};

type Props = {
  nodeType: string;
  catalogEntry?: NodeCatalogEntry;
  parameters: Record<string, unknown>;
  triggerInfo?: TriggerInfo | null;
  onChange: (key: string, value: unknown) => void;
  onUploadMessage?: (msg: string) => void;
};

function propType(prop: SchemaProperty): string {
  const t = prop.type;
  if (Array.isArray(t)) return t.find((x) => x !== "null") ?? "string";
  return t ?? "string";
}

export function NodeParameterForm({
  nodeType,
  catalogEntry,
  parameters,
  triggerInfo,
  onChange,
  onUploadMessage,
}: Props) {
  if (nodeType === "data.csv_upload") {
    return (
      <div className="space-y-2">
        <p className="text-[10px] text-neutral-500">
          Wire the same trigger to every CSV node. Send each file to Telegram with caption ={" "}
          <span className="text-neutral-300">Telegram name</span> below (or upload here for Manual Run).
        </p>
        <div>
          <label className="block text-xs text-neutral-500">Type</label>
          <select
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
            value={String(parameters.role ?? "train")}
            onChange={(e) => onChange("role", e.target.value)}
          >
            <option value="train">Train — Split / models</option>
            <option value="predict">Predict — scoring only</option>
            <option value="other">Other</option>
          </select>
        </div>
        {(parameters.role === "train" || parameters.role === "predict") && (
          <div>
            <label className="block text-xs text-neutral-500">Telegram name (caption)</label>
            <input
              type="text"
              className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 font-mono text-sm"
              value={String(parameters.ingest_name ?? parameters.role ?? "train")}
              onChange={(e) => onChange("ingest_name", normalizeIngestName(e.target.value, String(parameters.role)))}
              placeholder="e.g. train_core"
            />
            <p className="mt-1 font-mono text-[10px] text-sky-400/90">
              {resolveIngestKey(parameters)}
            </p>
          </div>
        )}
        <label className="block text-xs text-neutral-500">CSV file (optional if using Telegram)</label>
        <input
          type="file"
          accept=".csv"
          className="mt-1 w-full text-xs text-neutral-300"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const up = await uploadCsv(file);
            onChange("upload_path", up.path);
            onUploadMessage?.(`Uploaded ${file.name}`);
          }}
        />
        {parameters.upload_path ? (
          <p className="mt-1 truncate text-[10px] text-green-500/90">
            {String(parameters.upload_path).split(/[/\\]/).pop()}
          </p>
        ) : (
          <p className="mt-1 text-[10px] text-amber-500">No file uploaded</p>
        )}
      </div>
    );
  }

  if (nodeType === "trigger.manual") {
    return (
      <div className="space-y-2">
        <p className="text-[10px] text-neutral-500">
          Hover the node and click <span className="text-neutral-300">Run</span>, or use right-click → Run.
          Wire the trigger output to one or more CSV Upload nodes (train + predict).
        </p>
        <label className="block text-xs text-neutral-500">Label</label>
        <input
          type="text"
          className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
          value={String(parameters.label ?? "Manual")}
          onChange={(e) => onChange("label", e.target.value)}
        />
      </div>
    );
  }

  if (nodeType === "trigger.telegram" || nodeType === TELEGRAM_ACTION_TYPE) {
    const tg = triggerInfo?.telegram;
    const operation = nodeType === TELEGRAM_ACTION_TYPE ? getTelegramOperation(parameters) : "trigger";
    const isSendTable = operation === "send";
    const isSendCsv = operation === "send_csv";
    const isSend = isSendTable || isSendCsv;
    const startCmd = String(parameters.start_command ?? "/start");
    return (
      <div className="space-y-3">
        {nodeType === TELEGRAM_ACTION_TYPE && (
          <div>
            <label className="block text-xs text-neutral-500">Operation</label>
            <select
              className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
              value={operation}
              onChange={(e) => onChange("operation", e.target.value)}
            >
              <option value="trigger">Trigger — start workflow from Telegram command</option>
              <option value="send">Send table — Comparison Table as text</option>
              <option value="send_csv">Send CSV — dataset file (Predict or CSV Upload)</option>
            </select>
          </div>
        )}
        {isSendCsv ? (
          <>
            <p className="text-[10px] text-neutral-500">
              Wire <span className="text-neutral-300">Predict → dataset</span> (or CSV Upload dataset output).
              Exports rows as a <span className="text-neutral-300">.csv</span> file to Telegram.
            </p>
            <div>
              <label className="block text-xs text-neutral-500">Bot token</label>
              <input
                type="password"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.bot_token ?? "")}
                onChange={(e) => onChange("bot_token", e.target.value)}
                placeholder="From @BotFather"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500">Chat ID</label>
              <input
                type="text"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.chat_id ?? "")}
                onChange={(e) => onChange("chat_id", e.target.value)}
                placeholder="Numeric id from @userinfobot"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500">CSV filename</label>
              <input
                type="text"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.file_name ?? "predictions.csv")}
                onChange={(e) => onChange("file_name", e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500">Caption</label>
              <input
                type="text"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.file_caption ?? "Predictions export")}
                onChange={(e) => onChange("file_caption", e.target.value)}
              />
            </div>
          </>
        ) : null}
        {isSendTable ? (
          <>
            <p className="text-[10px] text-neutral-500">
              Wire <span className="text-neutral-300">Comparison Table → metrics</span>. Sends a formatted
              table message.
            </p>
            <div>
              <label className="block text-xs text-neutral-500">Bot token</label>
              <input
                type="password"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.bot_token ?? "")}
                onChange={(e) => onChange("bot_token", e.target.value)}
                placeholder="From @BotFather"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500">Chat ID</label>
              <input
                type="text"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.chat_id ?? "")}
                onChange={(e) => onChange("chat_id", e.target.value)}
                placeholder="Numeric id from @userinfobot (e.g. 123456789)"
              />
              <p className="mt-1 text-[10px] text-neutral-500">
                Must be your numeric Telegram user id — the same account that sends /start to the bot.
              </p>
            </div>
            <div>
              <label className="block text-xs text-neutral-500">Message title</label>
              <input
                type="text"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.message_title ?? "Comparison Table")}
                onChange={(e) => onChange("message_title", e.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <p className="text-[10px] text-neutral-500">
              <span className="text-neutral-300">1.</span> Save.{" "}
              <span className="text-neutral-300">2.</span> Send each .csv with caption = Telegram name on each CSV
              node (e.g. <span className="font-mono text-neutral-200">train_core</span>).{" "}
              <span className="text-neutral-300">3.</span> {startCmd} to run.{" "}
              <span className="font-mono text-neutral-200">/status</span> shows the inbox table.
            </p>
            <div>
              <label className="block text-xs text-neutral-500">Bot token</label>
              <input
                type="password"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(parameters.bot_token ?? "")}
                onChange={(e) => onChange("bot_token", e.target.value)}
                placeholder="From @BotFather"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500">Start command</label>
              <input
                type="text"
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={startCmd}
                onChange={(e) => onChange("start_command", e.target.value)}
                placeholder="/start"
              />
            </div>
            {tg?.active ? (
              <div className="rounded border border-green-900/50 bg-green-950/30 px-2 py-1.5 text-[10px] text-green-400/90">
                <p className="font-medium text-green-400">Telegram trigger active ({tg.mode})</p>
                {tg.mode === "webhook" && tg.webhook_url ? (
                  <p className="mt-1 break-all text-neutral-400">Webhook: {tg.webhook_url}</p>
                ) : null}
                {tg.polling ? (
                  <p className="mt-1 text-neutral-400">Dev polling — keep the API running.</p>
                ) : null}
                {tg.note ? <p className="mt-1 text-neutral-500">{tg.note}</p> : null}
                <p className="mt-1 text-neutral-400">
                  Send <span className="text-neutral-200">{startCmd}</span> to your bot to run.
                </p>
              </div>
            ) : (
              <p className="text-[10px] text-amber-500/90">
                Save the workflow after entering the bot token to activate the Telegram trigger.
              </p>
            )}
          </>
        )}
      </div>
    );
  }

  const schema = catalogEntry?.parameter_schema as
    | { properties?: Record<string, SchemaProperty>; required?: string[] }
    | undefined;
  const properties = schema?.properties ?? {};
  const required = new Set(schema?.required ?? []);

  if (nodeType === "viz.metrics_table") {
    const grouping = getComparisonGroupingMode(parameters);
    return (
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-neutral-500">Wire grouping</label>
          <select
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
            value={grouping}
            onChange={(e) => onChange("grouping_mode", e.target.value as ComparisonGroupingMode)}
          >
            <option value="metric_type">By metric type (F1 slot, Accuracy slot, …)</option>
            <option value="model">By model (LR slot, KNN slot, …)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500">Number of slots (use + on node)</label>
          <input
            type="number"
            min={1}
            max={12}
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
            value={Number(parameters.metric_input_count ?? 2)}
            onChange={(e) => onChange("metric_input_count", parseInt(e.target.value, 10) || 2)}
          />
        </div>
        <p className="text-[10px] text-neutral-500">{comparisonSlotHint(grouping)}</p>
      </div>
    );
  }

  if (nodeType === "ml.predict") {
    const sources = (parameters.model_sources as Record<string, string>) ?? {};
    return (
      <div className="space-y-3">
        <p className="text-[10px] text-neutral-500">
          Connect several models to the same <span className="text-sky-400">model</span> port (one wire per
          algorithm).
        </p>
        <div>
          <label className="block text-xs text-neutral-500">Label column to exclude</label>
          <input
            type="text"
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
            value={String(parameters.target_column ?? "")}
            onChange={(e) => onChange("target_column", e.target.value)}
          />
        </div>
        {Object.keys(sources).length > 0 && (
          <div className="text-[10px] text-neutral-500">
            <p className="mb-1">Prediction columns:</p>
            {Object.entries(sources).map(([id, label]) => (
              <p key={id} className="text-emerald-400/90">
                prediction_{label.replace(/\s+/g, "_").toLowerCase()}
              </p>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (nodeType.startsWith("eval.")) {
    return (
      <div>
        <label className="block text-xs text-neutral-500">Algorithm name (comparison table)</label>
        <input
          type="text"
          className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
          value={String(parameters.algorithm_label ?? "")}
          onChange={(e) => onChange("algorithm_label", e.target.value)}
          placeholder="Auto-filled when you connect model"
        />
        {nodeType === "eval.f1" || nodeType === "eval.precision" || nodeType === "eval.recall" ? (
          <div className="mt-3">
            <label className="block text-xs text-neutral-500">Average</label>
            <select
              className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
              value={String(parameters.average ?? "macro")}
              onChange={(e) => onChange("average", e.target.value)}
            >
              <option value="macro">macro</option>
              <option value="weighted">weighted</option>
              <option value="binary">binary</option>
            </select>
          </div>
        ) : null}
      </div>
    );
  }

  if (Object.keys(properties).length === 0) {
    return <p className="text-xs text-neutral-500">No configurable parameters.</p>;
  }

  return (
    <div className="space-y-3">
      {Object.entries(properties).map(([key, prop]) => {
        const label = prop.title ?? key.replace(/_/g, " ");
        const isRequired = required.has(key);
        const type = propType(prop);
        const value = parameters[key] ?? prop.default ?? "";

        if (prop.enum) {
          return (
            <div key={key}>
              <label className="block text-xs text-neutral-500">
                {label}
                {isRequired && <span className="text-red-400"> *</span>}
              </label>
              <select
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={String(value)}
                onChange={(e) => onChange(key, e.target.value)}
              >
                {prop.enum.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        if (type === "number" || type === "integer") {
          return (
            <div key={key}>
              <label className="block text-xs text-neutral-500">
                {label}
                {isRequired && <span className="text-red-400"> *</span>}
              </label>
              <input
                type="number"
                step={type === "number" ? "0.05" : "1"}
                className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
                value={value === null || value === undefined ? "" : Number(value)}
                onChange={(e) => {
                  const v = e.target.value;
                  onChange(key, v === "" ? null : type === "integer" ? parseInt(v, 10) : parseFloat(v));
                }}
              />
            </div>
          );
        }

        return (
          <div key={key}>
            <label className="block text-xs text-neutral-500">
              {label}
              {isRequired && <span className="text-red-400"> *</span>}
            </label>
            <input
              type="text"
              className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm"
              value={String(value ?? "")}
              onChange={(e) => onChange(key, e.target.value)}
            />
          </div>
        );
      })}
    </div>
  );
}
