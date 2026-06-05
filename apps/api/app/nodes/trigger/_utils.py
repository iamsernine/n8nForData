from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.nodes.base import NodeResult


def emit_trigger(
    ctx: ExecutionContext,
    source: str,
    params: dict | None = None,
    *,
    extra: dict | None = None,
) -> NodeResult:
    payload = {
        "kind": "trigger",
        "source": source,
        "label": (params or {}).get("label") or source,
        **(extra or {}),
    }
    path = artifacts.save_trigger(payload, ctx.execution_id, ctx.node_id)
    return NodeResult(outputs={"trigger": path})
