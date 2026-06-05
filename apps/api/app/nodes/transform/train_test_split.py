from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._utils import make_split
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("transform.train_test_split")
class TrainTestSplitNode(BaseNode):
    metadata = NodeMetadata(
        type="transform.train_test_split",
        label="Train/Test Split",
        category="transform",
        input_ports=[PortSpec("dataset", "dataset")],
        output_ports=[PortSpec("split", "split")],
        parameter_schema={
            "type": "object",
            "required": ["target_column"],
            "properties": {
                "target_column": {"type": "string"},
                "test_size": {"type": "number", "default": 0.2},
                "random_state": {"type": "integer", "default": 42},
                "task_type": {"type": "string", "enum": ["classification", "regression"], "default": "classification"},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        df = artifacts.load_dataset(inputs["dataset"])
        split = make_split(
            df,
            target_column=params["target_column"],
            test_size=float(params.get("test_size", 0.2)),
            random_state=int(params.get("random_state", 42)),
            task_type=params.get("task_type", "classification"),
            execution_id=ctx.execution_id,
            node_id=ctx.node_id,
        )
        return NodeResult(outputs={"split": {"meta_path": split.meta_path}})
