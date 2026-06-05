from collections import defaultdict

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec


def _paths_on_port(raw: object) -> list[str]:
    if raw is None:
        return []
    if isinstance(raw, list):
        return [str(p) for p in raw]
    return [str(raw)]


@register_node("viz.metrics_table")
class MetricsTableNode(BaseNode):
    metadata = NodeMetadata(
        type="viz.metrics_table",
        label="Comparison Table",
        category="viz",
        input_ports=[PortSpec("metrics_1", "metrics"), PortSpec("metrics_2", "metrics")],
        output_ports=[PortSpec("metrics", "metrics")],
        parameter_schema={
            "type": "object",
            "properties": {
                "grouping_mode": {
                    "type": "string",
                    "enum": ["metric_type", "model"],
                    "default": "metric_type",
                    "description": "metric_type: one slot per metric, all models on same slot. model: one slot per model, all metrics on same slot.",
                },
                "metric_input_count": {
                    "type": "integer",
                    "default": 2,
                    "minimum": 1,
                    "maximum": 12,
                    "description": "Number of slots (metric types or models depending on grouping_mode).",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        grouping = params.get("grouping_mode", "metric_type")
        if grouping not in ("metric_type", "model"):
            grouping = "metric_type"

        count = int(params.get("metric_input_count", 2))
        port_names = [f"metrics_{i}" for i in range(1, count + 1)]

        by_algorithm: dict[str, dict[str, float]] = defaultdict(dict)
        metric_columns: set[str] = set()
        metric_families: set[str] = set()
        seen: set[tuple[str, str]] = set()

        for port in port_names:
            paths = _paths_on_port(inputs.get(port))
            if not paths:
                continue

            port_metric_name: str | None = None
            port_algorithm: str | None = None

            for path in paths:
                data = artifacts.load_metrics(path)
                if data.get("kind") != "metric":
                    raise ValueError(
                        f"Port {port}: connect eval nodes (Accuracy, F1, …). "
                        "Do not connect Data Profiler or Predict."
                    )

                family = str(data.get("metric_family") or "unknown")
                metric_families.add(family)
                if len(metric_families) > 1:
                    raise ValueError(
                        "Cannot mix classification and regression metrics in one table."
                    )

                name = str(data.get("metric_name") or "value")
                algo = str(data.get("algorithm") or "Unknown")

                if grouping == "metric_type":
                    if port_metric_name is None:
                        port_metric_name = name
                    elif name != port_metric_name:
                        raise ValueError(
                            f"Port {port}: grouping is by metric type — all wires must be "
                            f"the same metric. Got mixed '{port_metric_name}' and '{name}'."
                        )
                else:
                    if port_algorithm is None:
                        port_algorithm = algo
                    elif algo != port_algorithm:
                        raise ValueError(
                            f"Port {port}: grouping is by model — all wires must be "
                            f"the same algorithm. Got mixed '{port_algorithm}' and '{algo}'."
                        )

                value = data.get("value")
                if value is None:
                    value = data.get(name)
                if not isinstance(value, (int, float)):
                    raise ValueError(f"Port {port}: metric has no numeric value.")

                key = (algo, name)
                if key in seen:
                    raise ValueError(
                        f"Duplicate entry for {algo} / {name}. Each model+metric pair only once."
                    )
                seen.add(key)

                by_algorithm[algo][name] = float(value)
                metric_columns.add(name)

        if not by_algorithm:
            raise ValueError("Connect at least one metric input (metrics_1, metrics_2, …).")

        ordered_metrics = sorted(metric_columns)
        columns = ["algorithm", *ordered_metrics]
        rows = [
            {"algorithm": algo, **{m: by_algorithm[algo].get(m) for m in ordered_metrics}}
            for algo in sorted(by_algorithm)
        ]

        table = {
            "kind": "metrics_table",
            "metric_family": next(iter(metric_families)),
            "grouping_mode": grouping,
            "columns": columns,
            "rows": rows,
        }
        out_path = artifacts.save_metrics(table, ctx.execution_id, ctx.node_id)
        return NodeResult(
            outputs={"metrics": out_path},
            metrics={"algorithms": len(rows), "metrics": len(ordered_metrics)},
        )
