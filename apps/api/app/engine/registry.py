"""Node registry — loads catalog and resolves node classes."""

import json
import os
from pathlib import Path

_REPO_ROOT = Path(__file__).resolve().parents[4]
_DEFAULT_CATALOG = _REPO_ROOT / "packages" / "shared" / "node-catalog.v1.json"
_DOCKER_CATALOG = Path("/packages/shared/node-catalog.v1.json")


def _catalog_path() -> Path:
    env_path = os.environ.get("DATAFLOW_NODE_CATALOG_PATH")
    if env_path:
        return Path(env_path)
    if _DOCKER_CATALOG.exists():
        return _DOCKER_CATALOG
    return _DEFAULT_CATALOG


def load_catalog_file() -> dict:
    path = _catalog_path()
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {"version": "1.0", "nodes": []}


def list_node_catalog() -> list[dict]:
    data = load_catalog_file()
    return data.get("nodes", [])


def get_node_class(node_type: str):
    """Resolve Python node implementation by type id."""
    # TODO: entry point or explicit registry dict
    raise NotImplementedError(f"Node class not registered: {node_type}")
