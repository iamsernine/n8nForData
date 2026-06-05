from sklearn.metrics import accuracy_score

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._eval_utils import run_classification_metric
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("eval.accuracy")
class AccuracyNode(BaseNode):
    metadata = NodeMetadata(
        type="eval.accuracy",
        label="Accuracy",
        category="eval",
        input_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        output_ports=[PortSpec("metrics", "metrics")],
        parameter_schema={
            "type": "object",
            "properties": {
                "algorithm_label": {
                    "type": "string",
                    "title": "Algorithm name (for comparison table)",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        return run_classification_metric(
            ctx, params, inputs, "accuracy", accuracy_score
        )
