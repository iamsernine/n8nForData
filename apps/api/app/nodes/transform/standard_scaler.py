import pandas as pd
from sklearn.preprocessing import StandardScaler

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("transform.standard_scaler")
class StandardScalerNode(BaseNode):
    metadata = NodeMetadata(
        type="transform.standard_scaler",
        label="StandardScaler",
        category="transform",
        input_ports=[PortSpec("dataset", "dataset")],
        output_ports=[PortSpec("dataset", "dataset")],
        parameter_schema={"type": "object", "properties": {}},
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        df = artifacts.load_dataset(inputs["dataset"])
        num_cols = df.select_dtypes(include="number").columns.tolist()
        if not num_cols:
            raise ValueError("No numeric columns to scale")
        scaler = StandardScaler()
        df = df.copy()
        df[num_cols] = scaler.fit_transform(df[num_cols])
        out_path = artifacts.save_dataset(df, ctx.execution_id, ctx.node_id)
        return NodeResult(outputs={"dataset": out_path})
