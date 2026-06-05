from sklearn.neighbors import KNeighborsClassifier

from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes._ml_classifier import train_classifier
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


@register_node("ml.knn_classifier")
class KnnClassifierNode(BaseNode):
    metadata = NodeMetadata(
        type="ml.knn_classifier",
        label="KNN",
        category="ml",
        input_ports=[PortSpec("split", "split")],
        output_ports=[PortSpec("model", "model"), PortSpec("split", "split")],
        parameter_schema={
            "type": "object",
            "properties": {
                "n_neighbors": {"type": "integer", "default": 5},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        def build(p):
            return KNeighborsClassifier(n_neighbors=int(p.get("n_neighbors", 5)))

        return train_classifier(ctx, params, inputs, build)
