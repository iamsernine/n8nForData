from sklearn.metrics import f1_score

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._eval_utils import run_classification_metric
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("eval.f1")
class F1Node(BaseNode):
    metadata = NodeMetadata(
        type="eval.f1",
        label="F1 Score",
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
            return f1_score(y_true, preds, average=avg)

        return run_classification_metric(ctx, params, inputs, "f1", compute)
