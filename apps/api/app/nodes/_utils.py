from dataclasses import dataclass

import pandas as pd
from sklearn.model_selection import train_test_split as sk_split

from app.engine import artifacts


@dataclass
class SplitData:
    meta_path: str


def load_split(split_input: SplitData | dict) -> dict:
    if isinstance(split_input, SplitData):
        meta = artifacts.load_split_meta(split_input.meta_path)
    else:
        meta = artifacts.load_split_meta(split_input["meta_path"])
    return {
        "X_train": artifacts.load_dataset(meta["X_train"]),
        "X_test": artifacts.load_dataset(meta["X_test"]),
        "y_train": artifacts.load_dataset(meta["y_train"]),
        "y_test": artifacts.load_dataset(meta["y_test"]),
        "target_column": meta["target_column"],
        "task_type": meta.get("task_type", "classification"),
    }


def make_split(
    df: pd.DataFrame,
    target_column: str,
    test_size: float,
    random_state: int,
    task_type: str,
    execution_id,
    node_id: str,
) -> SplitData:
    if target_column not in df.columns:
        raise ValueError(f"Target column '{target_column}' not found")
    X = df.drop(columns=[target_column])
    y = df[target_column]
    stratify = None
    if task_type == "classification" and y.nunique() > 1:
        n_test = max(1, int(round(len(y) * test_size)))
        min_class = int(y.value_counts().min())
        if n_test >= y.nunique() and min_class >= 2 and len(y) >= 15:
            stratify = y
    X_train, X_test, y_train, y_test = sk_split(
        X, y, test_size=test_size, random_state=random_state, stratify=stratify
    )
    if task_type == "classification":
        unseen = set(y_test.unique()) - set(y_train.unique())
        if unseen:
            raise ValueError(
                f"Test set contains labels {sorted(unseen)} that never appear in training. "
                "Use more data rows, lower test_size, or change random_state."
            )
    meta = {
        "X_train": artifacts.save_dataset(X_train, execution_id, node_id, "X_train"),
        "X_test": artifacts.save_dataset(X_test, execution_id, node_id, "X_test"),
        "y_train": artifacts.save_dataset(
            y_train.to_frame(name=target_column), execution_id, node_id, "y_train"
        ),
        "y_test": artifacts.save_dataset(
            y_test.to_frame(name=target_column), execution_id, node_id, "y_test"
        ),
        "target_column": target_column,
        "task_type": task_type,
    }
    meta_path = artifacts.save_split_meta(meta, execution_id, node_id)
    return SplitData(meta_path=meta_path)
