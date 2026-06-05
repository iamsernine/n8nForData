"""Execution-scoped Telegram CSV paths for a single workflow run."""

from __future__ import annotations

from uuid import UUID

_files: dict[str, dict[str, str]] = {}


def set_files(execution_id: UUID, files: dict[str, str]) -> None:
    _files[str(execution_id)] = dict(files)


def get_files(execution_id: UUID) -> dict[str, str]:
    return dict(_files.get(str(execution_id), {}))


def clear(execution_id: UUID) -> None:
    _files.pop(str(execution_id), None)
