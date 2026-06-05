"""Per-workflow Telegram CSV inbox keyed by ingest_name."""

from __future__ import annotations

import re
from pathlib import Path
from uuid import UUID

from app.engine import artifacts
from app.schemas.workflow import WorkflowGraph
from app.services.csv_ingest import (
    CsvIngestSlot,
    csv_ingest_slots_from_graph,
    detect_ingest_key,
    normalize_ingest_key,
)

# workflow_id -> chat_id -> ingest_key -> {path, filename, role}
_inbox: dict[str, dict[str, dict[str, dict[str, str]]]] = {}


def _wf_key(workflow_id: UUID) -> str:
    return str(workflow_id)


def telegram_upload_path(
    workflow_id: UUID, chat_id: str, ingest_key: str, filename: str
) -> Path:
    safe_name = re.sub(r"[^\w.\-]", "_", filename)[:80] or "data.csv"
    folder = artifacts.uploads_dir() / "telegram" / _wf_key(workflow_id) / str(chat_id)
    folder.mkdir(parents=True, exist_ok=True)
    return folder / f"{ingest_key}_{safe_name}"


def store_file(
    workflow_id: UUID,
    chat_id: str,
    ingest_key: str,
    role: str,
    source_path: Path,
    *,
    original_filename: str | None = None,
) -> str:
    fname = original_filename or source_path.name
    dest = telegram_upload_path(workflow_id, chat_id, ingest_key, fname)
    dest.write_bytes(source_path.read_bytes())
    entry = {
        "path": str(dest),
        "filename": fname,
        "role": role,
    }
    _inbox.setdefault(_wf_key(workflow_id), {}).setdefault(str(chat_id), {})[ingest_key] = entry
    return str(dest)


def get_inbox_entries(workflow_id: UUID, chat_id: str) -> dict[str, dict[str, str]]:
    return dict(_inbox.get(_wf_key(workflow_id), {}).get(str(chat_id), {}))


def get_files(workflow_id: UUID, chat_id: str) -> dict[str, str]:
    """ingest_key -> path (for execution)."""
    return {k: v["path"] for k, v in get_inbox_entries(workflow_id, chat_id).items()}


def clear(workflow_id: UUID, chat_id: str) -> None:
    _inbox.get(_wf_key(workflow_id), {}).pop(str(chat_id), None)


def format_inbox_table(
    workflow_id: UUID,
    chat_id: str,
    slots: list[CsvIngestSlot],
) -> str:
    have = get_inbox_entries(workflow_id, chat_id)
    lines = ["Telegram CSV inbox", "```", f"{'key':<18} {'type':<8} {'file':<28}", "-" * 56]
    for slot in sorted(slots, key=lambda s: (s["role"], s["ingest_key"])):
        key = slot["ingest_key"]
        role = slot["role"]
        if key in have:
            fname = have[key].get("filename", "—")
        else:
            fname = "—"
        display_file = fname if len(fname) <= 28 else fname[:25] + "..."
        lines.append(f"{key:<18} {role:<8} {display_file:<28}")
    lines.append("```")
    missing = [s["ingest_key"] for s in slots if s["ingest_key"] not in have]
    if missing:
        lines.append("")
        lines.append("Send each .csv as a document; caption = key (e.g. train_core).")
        lines.append(f"Missing: {', '.join(missing)}")
    else:
        lines.append("")
        lines.append("All files received. Send /start to run.")
    return "\n".join(lines)


def status_message(workflow_id: UUID, chat_id: str, graph: WorkflowGraph) -> str:
    slots = csv_ingest_slots_from_graph(graph)
    if not slots:
        return "No train/predict CSV Upload nodes in this workflow."
    return format_inbox_table(workflow_id, chat_id, slots)


def resolve_caption_to_key(caption: str, graph: WorkflowGraph) -> tuple[str | None, str | None]:
    """Return (ingest_key, role) or (None, None)."""
    slots = csv_ingest_slots_from_graph(graph)
    valid = {s["ingest_key"] for s in slots}
    key = detect_ingest_key(caption, valid)
    if not key:
        return None, None
    role = next((s["role"] for s in slots if s["ingest_key"] == key), "train")
    return key, role
