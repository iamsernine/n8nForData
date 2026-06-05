import pandas as pd

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("cleaning.fill_missing")
class FillMissingNode(BaseNode):
    metadata = NodeMetadata(
        type="cleaning.fill_missing",
        label="Fill Missing Values",
        category="cleaning",
        input_ports=[PortSpec("dataset", "dataset")],
        output_ports=[PortSpec("dataset", "dataset")],
        parameter_schema={
            "type": "object",
            "properties": {
                "strategy": {"type": "string", "enum": ["mean", "median", "mode", "constant"], "default": "mean"},
                "fill_value": {"type": "string", "default": ""},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        df = artifacts.load_dataset(inputs["dataset"]).copy()
        strategy = params.get("strategy", "mean")
        for col in df.columns:
            if df[col].isna().any():
                if strategy == "mean" and pd.api.types.is_numeric_dtype(df[col]):
                    df[col] = df[col].fillna(df[col].mean())
                elif strategy == "median" and pd.api.types.is_numeric_dtype(df[col]):
                    df[col] = df[col].fillna(df[col].median())
                elif strategy == "mode":
                    df[col] = df[col].fillna(df[col].mode().iloc[0] if not df[col].mode().empty else 0)
                else:
                    df[col] = df[col].fillna(params.get("fill_value", ""))
        out_path = artifacts.save_dataset(df, ctx.execution_id, ctx.node_id)
        return NodeResult(outputs={"dataset": out_path})
