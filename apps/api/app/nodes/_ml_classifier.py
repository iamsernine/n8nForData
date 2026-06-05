from collections.abc import Callable

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.nodes._utils import load_split
from app.nodes.base import BaseNode, NodeResult


def train_classifier(
    ctx: ExecutionContext,
    params: dict,
    inputs: dict,
    build_model: Callable[[dict], object],
) -> NodeResult:
    data = load_split(inputs["split"])
    model = build_model(params)
    model.fit(data["X_train"], data["y_train"].squeeze())
    model_path = artifacts.save_model(model, ctx.execution_id, ctx.node_id)
    return NodeResult(outputs={"model": model_path, "split": inputs["split"]})


CLASSIFIER_OUTPUT_PORTS = [
    {"name": "model", "type": "model"},
    {"name": "split", "type": "split"},
]
