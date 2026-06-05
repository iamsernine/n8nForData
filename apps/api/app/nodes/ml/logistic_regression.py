from sklearn.linear_model import LogisticRegression

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._ml_classifier import train_classifier
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("ml.logistic_regression")
class LogisticRegressionNode(BaseNode):
    metadata = NodeMetadata(
        type="ml.logistic_regression",
        label="Logistic Regression",
        category="ml",
        input_ports=[PortSpec("split", "split")],
        output_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        parameter_schema={
            "type": "object",
            "properties": {
                "C": {"type": "number", "default": 1.0},
                "max_iter": {"type": "integer", "default": 200},
                "random_state": {"type": "integer", "default": 42},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        def build(p):
            return LogisticRegression(
                C=float(p.get("C", 1.0)),
                max_iter=int(p.get("max_iter", 200)),
                random_state=int(p.get("random_state", 42)),
            )

        return train_classifier(ctx, params, inputs, build)
