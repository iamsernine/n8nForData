import pandas as pd

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


def _build_profile(df: pd.DataFrame, target_column: str | None, sample_rows: int) -> dict:
    warnings: list[str] = []
    numeric_stats: dict = {}
    categorical_stats: dict = {}

    for col in df.columns:
        missing = float(df[col].isna().mean())
        if missing > 0.5:
            warnings.append(f"Column '{col}' is more than 50% missing.")
        series = df[col].dropna()
        if len(series) == 0:
            continue
        if pd.api.types.is_numeric_dtype(df[col]):
            numeric_stats[col] = {
                "min": float(series.min()),
                "max": float(series.max()),
                "mean": round(float(series.mean()), 4),
                "std": round(float(series.std()), 4) if len(series) > 1 else 0.0,
            }
        else:
            vc = series.astype(str).value_counts().head(5)
            categorical_stats[col] = {
                "unique": int(series.nunique()),
                "top_values": [[str(k), int(v)] for k, v in vc.items()],
            }

    suggested_target = None
    if target_column and target_column in df.columns:
        suggested_target = target_column
    else:
        for col, stats in categorical_stats.items():
            if 2 <= stats["unique"] <= 50:
                suggested_target = col
                break

    duplicates = int(df.duplicated().sum())
    if duplicates > 0:
        warnings.append(f"{duplicates} duplicate row(s) detected.")

    if len(df) < 30:
        warnings.append("Small dataset (<30 rows): metrics and splits may be unstable.")

    class_balance = None
    if suggested_target and suggested_target in df.columns:
        vc = df[suggested_target].astype(str).value_counts()
        class_balance = {str(k): int(v) for k, v in vc.items()}

    return {
        "kind": "data_profile",
        "shape": list(df.shape),
        "columns": list(df.columns),
        "dtypes": {c: str(df[c].dtype) for c in df.columns},
        "missing_pct": {c: float(df[c].isna().mean()) for c in df.columns},
        "duplicates": duplicates,
        "warnings": warnings,
        "suggested_target": suggested_target,
        "numeric_stats": numeric_stats,
        "categorical_stats": categorical_stats,
        "class_balance": class_balance,
        "sample": df.head(sample_rows).astype(str).to_dict(orient="records"),
    }


@register_node("viz.dataset_preview")
class DatasetPreviewNode(BaseNode):
    metadata = NodeMetadata(
        type="viz.dataset_preview",
        label="Data Profiler",
        category="viz",
        input_ports=[PortSpec("dataset", "dataset")],
        output_ports=[
            PortSpec("dataset", "dataset"),
            PortSpec("metrics", "metrics"),
        ],
        parameter_schema={
            "type": "object",
            "properties": {
                "rows": {"type": "integer", "default": 5, "title": "Sample rows"},
                "target_column": {
                    "type": "string",
                    "title": "Target column (optional)",
                    "description": "For class balance and validation hints.",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        df = artifacts.load_dataset(inputs["dataset"])
        n = int(params.get("rows", 5))
        target = (params.get("target_column") or "").strip() or None
        profile = _build_profile(df, target, n)
        metrics_path = artifacts.save_metrics(profile, ctx.execution_id, ctx.node_id)
        return NodeResult(
            outputs={"metrics": metrics_path, "dataset": inputs["dataset"]},
            metrics={"rows": len(df), "columns": len(df.columns)},
        )
