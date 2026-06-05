from sklearn.svm import SVC

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._ml_classifier import train_classifier
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("ml.svm_classifier")
class SvmClassifierNode(BaseNode):
    metadata = NodeMetadata(
        type="ml.svm_classifier",
        label="SVM",
        category="ml",
        input_ports=[PortSpec("split", "split")],
        output_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        parameter_schema={
            "type": "object",
            "properties": {
                "C": {"type": "number", "default": 1.0},
                "kernel": {"type": "string", "enum": ["rbf", "linear", "poly"], "default": "rbf"},
                "random_state": {"type": "integer", "default": 42},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        def build(p):
            return SVC(
                C=float(p.get("C", 1.0)),
                kernel=p.get("kernel", "rbf"),
                random_state=int(p.get("random_state", 42)),
            )

        return train_classifier(ctx, params, inputs, build)
