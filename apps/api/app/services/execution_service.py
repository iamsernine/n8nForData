from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.engine.compiler import compile_workflow
from app.engine.executor import run_execution
from app.models.execution import Execution, NodeExecution
from app.models.user import User
from app.models.workflow import Workflow, WorkflowVersion
from app.schemas.workflow import WorkflowGraph
from app.services.workflow_service import _get_workflow_owned


async def start_execution(
    db: AsyncSession,
    workflow_id: UUID,
    user: User,
    version_id: UUID | None = None,
    trigger: str = "manual",
) -> Execution:
    wf = await _get_workflow_owned(db, workflow_id, user)
    vid = version_id or wf.current_version_id
    if not vid:
        raise ValueError("Workflow has no saved version")

    vr = await db.execute(select(WorkflowVersion).where(WorkflowVersion.id == vid))
    version = vr.scalar_one()
    graph = WorkflowGraph.model_validate(version.graph)
    plan = compile_workflow(graph)

    execution = Execution(
        workflow_id=workflow_id,
        workflow_version_id=vid,
        status="queued",
        trigger=trigger,
        created_by=user.id,
        environment={"engine": "v1"},
    )
    db.add(execution)
    await db.flush()

    node_type_map = {n.id: n.type for n in graph.nodes}
    params_map = {n.id: n.parameters for n in graph.nodes}

    for layer_idx, layer in enumerate(plan.layers):
        for node_id in layer:
            db.add(
                NodeExecution(
                    execution_id=execution.id,
                    node_id=node_id,
                    node_type=node_type_map[node_id],
                    status="pending",
                    layer_index=layer_idx,
                    parameters=params_map.get(node_id, {}),
                )
            )
    await db.flush()
    return execution


async def get_execution(db: AsyncSession, execution_id: UUID, user: User) -> Execution:
    result = await db.execute(
        select(Execution).where(
            Execution.id == execution_id,
            Execution.created_by == user.id,
        )
    )
    execution = result.scalar_one_or_none()
    if not execution:
        raise ValueError("Execution not found")
    return execution


async def get_latest_execution(
    db: AsyncSession, workflow_id: UUID, user: User
) -> Execution | None:
    await _get_workflow_owned(db, workflow_id, user)
    result = await db.execute(
        select(Execution)
        .where(
            Execution.workflow_id == workflow_id,
            Execution.created_by == user.id,
        )
        .order_by(Execution.created_at.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def list_node_executions(db: AsyncSession, execution_id: UUID) -> list[NodeExecution]:
    result = await db.execute(
        select(NodeExecution)
        .where(NodeExecution.execution_id == execution_id)
        .order_by(NodeExecution.layer_index, NodeExecution.node_id)
    )
    return list(result.scalars().all())


async def run_execution_job(db: AsyncSession, execution_id: UUID) -> None:
    await run_execution(db, execution_id)


def load_node_result(parameters: dict | None) -> dict | None:
    from app.engine import artifacts

    runtime = (parameters or {}).get("_runtime") or {}
    outputs = runtime.get("outputs") or {}
    metrics_path = outputs.get("metrics")
    if metrics_path:
        try:
            return artifacts.load_metrics(metrics_path)
        except (OSError, ValueError, TypeError):
            pass
    return None


def model_output_path(parameters: dict | None) -> str | None:
    runtime = (parameters or {}).get("_runtime") or {}
    return (runtime.get("outputs") or {}).get("model")
