import pandas as pd

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("cleaning.drop_missing")
class DropMissingNode(BaseNode):
    metadata = NodeMetadata(
        type="cleaning.drop_missing",
        label="Drop Missing Values",
        category="cleaning",
        input_ports=[PortSpec("dataset", "dataset")],
        output_ports=[PortSpec("dataset", "dataset")],
        parameter_schema={
            "type": "object",
            "properties": {
                "axis": {"type": "string", "enum": ["rows", "columns"], "default": "rows"},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        df = artifacts.load_dataset(inputs["dataset"])
        axis = 0 if params.get("axis", "rows") == "rows" else 1
        df = df.dropna(axis=axis)
        out_path = artifacts.save_dataset(df, ctx.execution_id, ctx.node_id)
        return NodeResult(outputs={"dataset": out_path})
