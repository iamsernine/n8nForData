import asyncio
import hashlib
import json
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.engine.compiler import ExecutionPlan, compile_workflow
from app.engine.context import ExecutionContext
from app.engine.dynamic_ports import METRICS_TABLE_TYPE
from app.engine.registry import get_node_class, import_nodes
from app.models.execution import Execution, NodeExecution
from app.models.workflow import WorkflowVersion
from app.schemas.workflow import WorkflowGraph


def _resolve_inputs(
    node_id: str,
    graph: WorkflowGraph,
    node_outputs: dict[str, dict[str, object]],
    node_type: str | None = None,
) -> dict[str, object]:
    inputs: dict[str, object] = {}
    model_entries: list[dict[str, object]] = []
    metric_port_lists: dict[str, list[object]] = {}

    for edge in graph.edges:
        if edge.target.node != node_id:
            continue
        src_out = node_outputs.get(edge.source.node, {})
        if edge.source.port not in src_out:
            raise KeyError(
                f"Missing output '{edge.source.port}' from node '{edge.source.node}'"
            )
        value = src_out[edge.source.port]
        if node_type == "ml.predict" and edge.target.port == "model":
            model_entries.append({"path": value, "source_node": edge.source.node})
            continue
        if node_type == METRICS_TABLE_TYPE and edge.target.port.startswith("metrics_"):
            metric_port_lists.setdefault(edge.target.port, []).append(value)
            continue
        inputs[edge.target.port] = value

    if model_entries:
        inputs["models"] = model_entries
    for port, paths in metric_port_lists.items():
        inputs[port] = paths
    return inputs


async def run_execution(db: AsyncSession, execution_id: UUID) -> None:
    import_nodes()

    result = await db.execute(select(Execution).where(Execution.id == execution_id))
    execution = result.scalar_one()
    version_result = await db.execute(
        select(WorkflowVersion).where(WorkflowVersion.id == execution.workflow_version_id)
    )
    version = version_result.scalar_one()
    graph = WorkflowGraph.model_validate(version.graph)

    execution.status = "running"
    execution.started_at = datetime.now(timezone.utc)
    await db.flush()

    try:
        plan = compile_workflow(graph)
    except Exception as exc:
        execution.status = "failed"
        execution.error_summary = str(exc)
        execution.finished_at = datetime.now(timezone.utc)
        await db.flush()
        return

    node_outputs: dict[str, dict[str, object]] = {}

    for layer_idx, layer in enumerate(plan.layers):
        for node_id in layer:
            ne_result = await db.execute(
                select(NodeExecution).where(
                    NodeExecution.execution_id == execution_id,
                    NodeExecution.node_id == node_id,
                )
            )
            node_exec = ne_result.scalar_one()
            node_exec.status = "running"
            node_exec.started_at = datetime.now(timezone.utc)
            await db.flush()

            try:
                inputs = _resolve_inputs(
                    node_id, graph, node_outputs, plan.node_types.get(node_id)
                )
                node_cls = get_node_class(plan.node_types[node_id])
                params = plan.node_params.get(node_id, {})
                ctx = ExecutionContext(execution_id=execution_id, node_id=node_id)

                def _run():
                    return node_cls().execute(ctx, params, inputs)

                result = await asyncio.to_thread(_run)
                node_outputs[node_id] = result.outputs

                node_exec.status = "success"
                node_exec.finished_at = datetime.now(timezone.utc)
                if node_exec.started_at:
                    delta = node_exec.finished_at - node_exec.started_at
                    node_exec.duration_ms = int(delta.total_seconds() * 1000)
                runtime: dict = {"outputs": result.outputs}
                if result.metrics:
                    runtime["metrics"] = result.metrics
                node_exec.parameters = {
                    **(node_exec.parameters or {}),
                    "_runtime": runtime,
                }
            except Exception as exc:
                node_exec.status = "failed"
                node_exec.error_detail = {"message": str(exc), "type": type(exc).__name__}
                node_exec.finished_at = datetime.now(timezone.utc)
                execution.status = "failed"
                execution.error_summary = f"Node {node_id} failed: {exc}"
                execution.finished_at = datetime.now(timezone.utc)
                await db.flush()
                return

            await db.flush()

    execution.status = "success"
    execution.finished_at = datetime.now(timezone.utc)
    await db.flush()


def graph_checksum(graph: dict) -> str:
    canonical = json.dumps(graph, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode()).hexdigest()
