from sklearn.ensemble import RandomForestClassifier

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._ml_classifier import train_classifier
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("ml.random_forest_classifier")
class RandomForestClassifierNode(BaseNode):
    metadata = NodeMetadata(
        type="ml.random_forest_classifier",
        label="Random Forest",
        category="ml",
        input_ports=[PortSpec("split", "split")],
        output_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        parameter_schema={
            "type": "object",
            "properties": {
                "n_estimators": {"type": "integer", "default": 100},
                "max_depth": {"type": ["integer", "null"], "default": None},
                "random_state": {"type": "integer", "default": 42},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        def build(p):
            return RandomForestClassifier(
                n_estimators=int(p.get("n_estimators", 100)),
                max_depth=p.get("max_depth"),
                random_state=int(p.get("random_state", 42)),
            )

        return train_classifier(ctx, params, inputs, build)
