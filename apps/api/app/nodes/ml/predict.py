import re

import pandas as pd

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


def _slug_label(label: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "_", label.strip().lower()).strip("_")
    return s or "model"


def _feature_frame(df: pd.DataFrame, model: object, target_column: str | None) -> pd.DataFrame:
    if hasattr(model, "feature_names_in_"):
        names = list(model.feature_names_in_)
        missing = [c for c in names if c not in df.columns]
        if missing:
            raise ValueError(f"Dataset missing feature columns: {missing}")
        return df[names]
    drop = [target_column] if target_column and target_column in df.columns else []
    X = df.drop(columns=drop, errors="ignore")
    if X.empty:
        raise ValueError("No feature columns left for prediction. Set target_column to exclude labels.")
    return X


@register_node("ml.predict")
class PredictNode(BaseNode):
    metadata = NodeMetadata(
        type="ml.predict",
        label="Predict",
        category="ml",
        input_ports=[
            PortSpec("model", "model"),
            PortSpec("dataset", "dataset"),
        ],
        output_ports=[PortSpec("dataset", "dataset")],
        parameter_schema={
            "type": "object",
            "properties": {
                "target_column": {
                    "type": "string",
                    "title": "Label column to exclude (e.g. species)",
                },
                "model_sources": {
                    "type": "object",
                    "title": "Connected model names (auto-filled)",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        model_sources: dict = params.get("model_sources") or {}
        target_column = (params.get("target_column") or "").strip() or None

        models = inputs.get("models") or []
        if not models and inputs.get("model"):
            models = [{"path": inputs["model"], "source_node": None}]

        if not models:
            raise ValueError("Connect at least one model to the model input.")

        df = artifacts.load_dataset(inputs["dataset"]).copy()
        prediction_columns: list[str] = []

        for entry in models:
            path = entry["path"] if isinstance(entry, dict) else entry
            src_id = entry.get("source_node") if isinstance(entry, dict) else None
            label = (model_sources.get(str(src_id)) if src_id else None) or "model"

            col = f"prediction_{_slug_label(str(label))}"
            suffix = 1
            while col in df.columns:
                col = f"prediction_{_slug_label(str(label))}_{suffix}"
                suffix += 1

            model = artifacts.load_model(path)
            X = _feature_frame(df, model, target_column)
            df[col] = model.predict(X)
            prediction_columns.append(col)

        out_path = artifacts.save_dataset(df, ctx.execution_id, ctx.node_id)
        preview = {
            "kind": "predictions",
            "prediction_columns": prediction_columns,
            "shape": list(df.shape),
            "columns": list(df.columns),
            "head": df.head(15).astype(str).to_dict(orient="records"),
        }
        metrics_path = artifacts.save_metrics(preview, ctx.execution_id, ctx.node_id)
        return NodeResult(
            outputs={"dataset": out_path, "metrics": metrics_path},
            metrics={"rows": len(df), "prediction_columns": prediction_columns},
        )
