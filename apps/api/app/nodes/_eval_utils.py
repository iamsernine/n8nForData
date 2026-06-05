from collections.abc import Callable

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.nodes._utils import load_split
from app.nodes.base import NodeResult


def run_classification_metric(
    ctx: ExecutionContext,
    params: dict,
    inputs: dict,
    metric_name: str,
    compute: Callable,
) -> NodeResult:
    model = artifacts.load_model(inputs["model"])
    data = load_split(inputs["split"])
    preds = model.predict(data["X_test"])
    y_true = data["y_test"].squeeze()
    value = float(compute(y_true, preds))

    algorithm = (params.get("algorithm_label") or "").strip() or "Model"
    payload = {
        "kind": "metric",
        "metric_family": "classification",
        "metric_name": metric_name,
        "algorithm": algorithm,
        "value": value,
        metric_name: value,
    }
    metrics_path = artifacts.save_metrics(payload, ctx.execution_id, ctx.node_id)
    return NodeResult(outputs={"metrics": metrics_path}, metrics={metric_name: value})
