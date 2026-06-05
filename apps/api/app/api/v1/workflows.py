from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.dependencies import get_current_user, get_db
from app.engine.compiler import GraphCompileError, compile_workflow
from app.models.user import User
from app.schemas.execution import ExecuteRequest, ExecutionResponse, NodeExecutionResponse
from app.schemas.workflow import SaveVersionRequest, WorkflowGraph, WorkflowResponse, WorkflowUpdate
from app.services import execution_service, trigger_service, workflow_service

router = APIRouter()


def _execution_response(execution, nodes) -> ExecutionResponse:
    return ExecutionResponse(
        id=str(execution.id),
        workflow_id=str(execution.workflow_id),
        workflow_version_id=str(execution.workflow_version_id),
        status=execution.status,
        trigger=execution.trigger,
        error_summary=execution.error_summary,
        started_at=execution.started_at.isoformat() if execution.started_at else None,
        finished_at=execution.finished_at.isoformat() if execution.finished_at else None,
        node_executions=[
            NodeExecutionResponse(
                node_id=n.node_id,
                node_type=n.node_type,
                status=n.status,
                duration_ms=n.duration_ms,
                error_detail=n.error_detail,
                result=execution_service.load_node_result(n.parameters) if n.status == "success" else None,
                has_model=bool(execution_service.model_output_path(n.parameters))
                if n.status == "success"
                else False,
            )
            for n in nodes
        ],
    )


async def _run_in_background(execution_id: UUID) -> None:
    async with async_session_factory() as db:
        try:
            await execution_service.run_execution_job(db, execution_id)
            await db.commit()
        except Exception:
            await db.rollback()
            raise


@router.get("/{workflow_id}", response_model=WorkflowResponse)
async def get_workflow(
    workflow_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        wf, graph = await workflow_service.get_workflow(db, workflow_id, user)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    return WorkflowResponse(
        id=str(wf.id),
        project_id=str(wf.project_id),
        name=wf.name,
        description=wf.description,
        status=wf.status,
        graph=graph,
        current_version_id=str(wf.current_version_id) if wf.current_version_id else None,
    )


@router.patch("/{workflow_id}", response_model=WorkflowResponse)
async def update_workflow(
    workflow_id: UUID,
    body: WorkflowUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        wf, _ = await workflow_service.get_workflow(db, workflow_id, user)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    if body.name is not None:
        wf.name = body.name
    if body.description is not None:
        wf.description = body.description
    await db.flush()
    return WorkflowResponse(
        id=str(wf.id),
        project_id=str(wf.project_id),
        name=wf.name,
        description=wf.description,
        status=wf.status,
        current_version_id=str(wf.current_version_id) if wf.current_version_id else None,
    )


@router.post("/{workflow_id}/versions")
async def save_version(
    workflow_id: UUID,
    body: SaveVersionRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        version = await workflow_service.save_version(db, workflow_id, user, body)
        telegram_trigger = await trigger_service.sync_telegram_trigger(workflow_id, body.graph)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    return {
        "version_id": str(version.id),
        "version_number": version.version_number,
        "telegram_trigger": telegram_trigger,
    }


@router.get("/{workflow_id}/triggers")
async def get_workflow_triggers(
    workflow_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        return await trigger_service.get_trigger_status(db, workflow_id, user)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.get("/{workflow_id}/executions/latest", response_model=ExecutionResponse | None)
async def get_latest_execution(
    workflow_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        execution = await execution_service.get_latest_execution(db, workflow_id, user)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    if not execution:
        return None
    nodes = await execution_service.list_node_executions(db, execution.id)
    return _execution_response(execution, nodes)


@router.post("/{workflow_id}/validate")
async def validate_workflow(
    workflow_id: UUID,
    body: SaveVersionRequest | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        if body:
            graph = body.graph
        else:
            _, graph = await workflow_service.get_workflow(db, workflow_id, user)
            if not graph:
                raise ValueError("No graph to validate")
        compile_workflow(graph)
        return {"valid": True, "errors": []}
    except GraphCompileError as e:
        return {
            "valid": False,
            "errors": [{"code": e.code, "message": e.message, "node_id": e.node_id}],
        }
    except Exception as e:
        return {"valid": False, "errors": [{"code": "ERROR", "message": str(e)}]}


@router.post("/{workflow_id}/execute", response_model=ExecutionResponse)
async def execute_workflow(
    workflow_id: UUID,
    body: ExecuteRequest | None = None,
    background_tasks: BackgroundTasks = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    version_id = UUID(body.workflow_version_id) if body and body.workflow_version_id else None
    try:
        execution = await execution_service.start_execution(db, workflow_id, user, version_id)
        # Commit before response + polling so GET /executions/{id} sees the row immediately
        await db.commit()
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    if background_tasks is not None:
        background_tasks.add_task(_run_in_background, execution.id)

    return ExecutionResponse(
        id=str(execution.id),
        workflow_id=str(execution.workflow_id),
        workflow_version_id=str(execution.workflow_version_id),
        status=execution.status,
        trigger=execution.trigger,
    )
