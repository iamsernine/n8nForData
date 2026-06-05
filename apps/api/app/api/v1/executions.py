from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_user, get_db
from app.engine import artifacts
from app.models.user import User
from app.schemas.execution import ExecutionResponse, NodeExecutionResponse
from app.services import execution_service

router = APIRouter()


def _load_node_result(parameters: dict | None, node_type: str | None = None) -> dict | None:
    return execution_service.load_node_result(parameters)


def _model_output_path(parameters: dict | None) -> str | None:
    return execution_service.model_output_path(parameters)


@router.get("/{execution_id}", response_model=ExecutionResponse)
async def get_execution(
    execution_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        execution = await execution_service.get_execution(db, execution_id, user)
        nodes = await execution_service.list_node_executions(db, execution_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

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
                result=_load_node_result(n.parameters, n.node_type) if n.status == "success" else None,
                has_model=bool(_model_output_path(n.parameters)) if n.status == "success" else False,
            )
            for n in nodes
        ],
    )


@router.get("/{execution_id}/nodes/{node_id}/result")
async def get_node_result(
    execution_id: UUID,
    node_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    try:
        await execution_service.get_execution(db, execution_id, user)
        nodes = await execution_service.list_node_executions(db, execution_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

    node_exec = next((n for n in nodes if n.node_id == node_id), None)
    if not node_exec:
        raise HTTPException(status_code=404, detail="Node execution not found")
    if node_exec.status != "success":
        raise HTTPException(status_code=400, detail="Node has not completed successfully")

    result = _load_node_result(node_exec.parameters, node_exec.node_type)
    if result is None:
        raise HTTPException(status_code=404, detail="No result artifact for this node")
    return result


@router.get("/{execution_id}/nodes/{node_id}/download/model")
async def download_node_model(
    execution_id: UUID,
    node_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        await execution_service.get_execution(db, execution_id, user)
        nodes = await execution_service.list_node_executions(db, execution_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e

    node_exec = next((n for n in nodes if n.node_id == node_id), None)
    if not node_exec:
        raise HTTPException(status_code=404, detail="Node execution not found")
    if node_exec.status != "success":
        raise HTTPException(status_code=400, detail="Node has not completed successfully")

    model_path = _model_output_path(node_exec.parameters)
    if not model_path:
        raise HTTPException(status_code=404, detail="No model artifact for this node")
    path = Path(model_path)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Model file not found on disk")

    safe_name = node_exec.node_type.replace(".", "_")
    return FileResponse(
        path,
        media_type="application/octet-stream",
        filename=f"{safe_name}_{node_id}.joblib",
    )
