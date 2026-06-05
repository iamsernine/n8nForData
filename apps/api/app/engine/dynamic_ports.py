"""Dynamic input/output ports driven by node parameters."""

from __future__ import annotations

METRICS_TABLE_TYPE = "viz.metrics_table"
TELEGRAM_ACTION_TYPE = "action.telegram"


def metric_port_names(count: int) -> list[str]:
    n = max(1, min(int(count), 12))
    return [f"metrics_{i}" for i in range(1, n + 1)]


def telegram_operation(parameters: dict | None) -> str:
    op = (parameters or {}).get("operation", "trigger")
    if op == "send_csv":
        return "send_csv"
    if op == "send":
        return "send"
    return "trigger"


def telegram_is_trigger_mode(parameters: dict | None) -> bool:
    return telegram_operation(parameters) == "trigger"


def effective_input_ports(node_type: str, parameters: dict | None) -> dict[str, str]:
    """Return port name -> port type for compile-time validation."""
    params = parameters or {}
    if node_type == METRICS_TABLE_TYPE:
        return {name: "metrics" for name in metric_port_names(params.get("metric_input_count", 2))}
    if node_type == TELEGRAM_ACTION_TYPE:
        op = telegram_operation(params)
        if op == "send":
            return {"metrics": "metrics"}
        if op == "send_csv":
            return {"dataset": "dataset"}
    return {}


def effective_output_ports(node_type: str, parameters: dict | None) -> dict[str, str]:
    params = parameters or {}
    if node_type == TELEGRAM_ACTION_TYPE and telegram_operation(params) in ("send", "send_csv"):
        return {}
    if node_type == TELEGRAM_ACTION_TYPE:
        return {"trigger": "trigger"}
    return {}


def uses_dynamic_inputs(node_type: str) -> bool:
    return node_type in (METRICS_TABLE_TYPE, TELEGRAM_ACTION_TYPE)


def uses_dynamic_outputs(node_type: str) -> bool:
    return node_type == TELEGRAM_ACTION_TYPE