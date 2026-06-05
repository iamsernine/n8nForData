"""CSV Upload ingest keys (Telegram captions ↔ canvas nodes)."""

from __future__ import annotations

import re
from typing import TypedDict

from app.schemas.workflow import WorkflowGraph


class CsvIngestSlot(TypedDict):
    node_id: str
    role: str
    ingest_key: str


def normalize_ingest_key(name: str, role: str = "train") -> str:
    raw = (name or role or "data").strip().lower()
    raw = re.sub(r"[^a-z0-9_]+", "_", raw).strip("_")
    return raw or role


def resolve_ingest_key(params: dict) -> str:
    """Stable Telegram caption / inbox key for one CSV Upload node."""
    explicit = (params.get("ingest_name") or params.get("ingest_key") or "").strip()
    if explicit:
        return normalize_ingest_key(explicit, str(params.get("role") or "train"))
    role = (params.get("role") or "train").strip().lower()
    return normalize_ingest_key(role, role)


def csv_ingest_slots_from_graph(graph: WorkflowGraph) -> list[CsvIngestSlot]:
    slots: list[CsvIngestSlot] = []
    for n in graph.nodes:
        if n.type != "data.csv_upload":
            continue
        params = n.parameters or {}
        role = str(params.get("role") or "train").strip().lower()
        if role not in ("train", "predict"):
            continue
        slots.append(
            {
                "node_id": n.id,
                "role": role,
                "ingest_key": resolve_ingest_key(params),
            }
        )
    return slots


def csv_ingest_keys_required(graph: WorkflowGraph) -> list[str]:
    return [s["ingest_key"] for s in csv_ingest_slots_from_graph(graph)]


def detect_ingest_key(text: str, valid_keys: set[str]) -> str | None:
    """Match Telegram caption to a configured ingest key."""
    if not text or not valid_keys:
        return None
    normalized = normalize_ingest_key(text, "")
    if normalized in valid_keys:
        return normalized
    t = text.strip().lower()
    if t in valid_keys:
        return t
    # Legacy: caption "train" / "predict" when exactly one slot has that key
    for key in valid_keys:
        if t == key or t.replace(" ", "_") == key:
            return key
    role = None
    if re.search(r"\btrain(ing)?\b", t) or t in ("/train", "train"):
        role = "train"
    elif re.search(r"\bpredict(ion)?\b", t) or t in ("/predict", "predict"):
        role = "predict"
    if role:
        matches = [k for k in valid_keys if k == role or k.startswith(f"{role}_")]
        if len(matches) == 1:
            return matches[0]
    return None
