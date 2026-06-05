import json
from pathlib import Path
from uuid import UUID

import joblib
import pandas as pd

from app.config import settings

DATA_ROOT = Path(settings.data_dir)


def execution_dir(execution_id: UUID) -> Path:
    path = DATA_ROOT / "executions" / str(execution_id)
    path.mkdir(parents=True, exist_ok=True)
    return path


def uploads_dir() -> Path:
    path = DATA_ROOT / "uploads"
    path.mkdir(parents=True, exist_ok=True)
    return path


def save_dataset(df: pd.DataFrame, execution_id: UUID, node_id: str, name: str = "dataset") -> str:
    path = execution_dir(execution_id) / f"{node_id}_{name}.parquet"
    df.to_parquet(path, index=False)
    return str(path)


def load_dataset(path: str) -> pd.DataFrame:
    return pd.read_parquet(path)


def save_model(model: object, execution_id: UUID, node_id: str) -> str:
    path = execution_dir(execution_id) / f"{node_id}_model.joblib"
    joblib.dump(model, path)
    return str(path)


def load_model(path: str) -> object:
    return joblib.load(path)


def save_metrics(metrics: dict, execution_id: UUID, node_id: str) -> str:
    path = execution_dir(execution_id) / f"{node_id}_metrics.json"
    path.write_text(json.dumps(metrics), encoding="utf-8")
    return str(path)


def load_metrics(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save_trigger(payload: dict, execution_id: UUID, node_id: str) -> str:
    path = execution_dir(execution_id) / f"{node_id}_trigger.json"
    path.write_text(json.dumps(payload), encoding="utf-8")
    return str(path)


def load_trigger(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save_split_meta(meta: dict, execution_id: UUID, node_id: str) -> str:
    path = execution_dir(execution_id) / f"{node_id}_split.json"
    path.write_text(json.dumps(meta), encoding="utf-8")
    return str(path)


def load_split_meta(path: str) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))
