"""Node registry."""

import json
import os
from pathlib import Path

NODE_CLASSES: dict[str, type] = {}

_DOCKER_CATALOG = Path("/packages/shared/node-catalog.v1.json")


def _catalog_path() -> Path:
    env_path = os.environ.get("DATAFLOW_NODE_CATALOG_PATH")
    if env_path:
        return Path(env_path)
    if _DOCKER_CATALOG.exists():
        return _DOCKER_CATALOG
    here = Path(__file__).resolve()
    for parent in here.parents:
        candidate = parent / "packages" / "shared" / "node-catalog.v1.json"
        if candidate.exists():
            return candidate
    return _DOCKER_CATALOG


def load_catalog_file() -> dict:
    path = _catalog_path()
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {"version": "1.0", "nodes": []}


def list_node_catalog() -> list[dict]:
    return load_catalog_file().get("nodes", [])


def get_catalog_map() -> dict[str, dict]:
    return {n["type"]: n for n in list_node_catalog()}


def register_node(node_type: str):
    def decorator(cls):
        NODE_CLASSES[node_type] = cls
        return cls

    return decorator


def get_node_class(node_type: str):
    import_nodes()
    if node_type not in NODE_CLASSES:
        raise KeyError(f"Node not implemented: {node_type}")
    return NODE_CLASSES[node_type]


def import_nodes() -> None:
    """Import node modules so @register_node decorators run."""
    if NODE_CLASSES:
        return

    from app.nodes.data import csv_upload  # noqa: F401
    from app.nodes.trigger import manual, telegram  # noqa: F401
    from app.nodes.action import telegram as action_telegram  # noqa: F401
    from app.nodes.cleaning import drop_missing, fill_missing  # noqa: F401
    from app.nodes.transform import standard_scaler, train_test_split  # noqa: F401
    from app.nodes.ml import (  # noqa: F401
        decision_tree_classifier,
        knn_classifier,
        logistic_regression,
        predict,
        random_forest_classifier,
        svm_classifier,
    )
    from app.nodes.eval import accuracy, f1, precision, recall  # noqa: F401
    from app.nodes.viz import dataset_preview, metrics_table  # noqa: F401

    _ = (
        csv_upload,
        manual,
        telegram,
        action_telegram,
        drop_missing,
        fill_missing,
        standard_scaler,
        train_test_split,
        logistic_regression,
        random_forest_classifier,
        svm_classifier,
        knn_classifier,
        decision_tree_classifier,
        predict,
        accuracy,
        f1,
        precision,
        recall,
        dataset_preview,
        metrics_table,
    )


def list_implemented_node_types() -> list[str]:
    import_nodes()
    return sorted(NODE_CLASSES.keys())
