from sklearn.tree import DecisionTreeClassifier

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._ml_classifier import train_classifier
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("ml.decision_tree_classifier")
class DecisionTreeClassifierNode(BaseNode):
    metadata = NodeMetadata(
        type="ml.decision_tree_classifier",
        label="Decision Tree",
        category="ml",
        input_ports=[PortSpec("split", "split")],
        output_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        parameter_schema={
            "type": "object",
            "properties": {
                "max_depth": {"type": ["integer", "null"], "default": None},
                "random_state": {"type": "integer", "default": 42},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        def build(p):
            return DecisionTreeClassifier(
                max_depth=p.get("max_depth"),
                random_state=int(p.get("random_state", 42)),
            )

        return train_classifier(ctx, params, inputs, build)
