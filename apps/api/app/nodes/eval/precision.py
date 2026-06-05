from sklearn.metrics import precision_score

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._eval_utils import run_classification_metric
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("eval.precision")
class PrecisionNode(BaseNode):
    metadata = NodeMetadata(
        type="eval.precision",
        label="Precision",
        category="eval",
        input_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        output_ports=[PortSpec("metrics", "metrics")],
        parameter_schema={
            "type": "object",
            "properties": {
                "algorithm_label": {"type": "string", "title": "Algorithm name"},
                "average": {"type": "string", "enum": ["binary", "macro", "weighted"], "default": "macro"},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        avg = params.get("average", "macro")

        def compute(y_true, preds):
            return precision_score(y_true, preds, average=avg, zero_division=0)

        return run_classification_metric(ctx, params, inputs, "precision", compute)
