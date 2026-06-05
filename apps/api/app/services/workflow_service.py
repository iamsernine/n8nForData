from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.engine.executor import graph_checksum
from app.models.project import Project
from app.models.user import User
from app.models.workflow import Workflow, WorkflowVersion
from app.schemas.workflow import SaveVersionRequest, WorkflowCreate, WorkflowGraph, WorkflowUpdate


async def list_workflows(db: AsyncSession, project_id: UUID, user: User) -> list[Workflow]:
    await _ensure_project(db, project_id, user)
    result = await db.execute(select(Workflow).where(Workflow.project_id == project_id))
    return list(result.scalars().all())


async def create_workflow(
    db: AsyncSession, project_id: UUID, user: User, data: WorkflowCreate
) -> Workflow:
    await _ensure_project(db, project_id, user)
    wf = Workflow(project_id=project_id, name=data.name, description=data.description)
    db.add(wf)
    await db.flush()

    empty_graph = WorkflowGraph().model_dump()
    version = WorkflowVersion(
        workflow_id=wf.id,
        version_number=1,
        graph=empty_graph,
        graph_checksum=graph_checksum(empty_graph),
        commit_message="Initial version",
        created_by=user.id,
    )
    db.add(version)
    await db.flush()
    wf.current_version_id = version.id
    return wf


async def get_workflow(db: AsyncSession, workflow_id: UUID, user: User) -> tuple[Workflow, WorkflowGraph | None]:
    wf = await _get_workflow_owned(db, workflow_id, user)
    graph = None
    if wf.current_version_id:
        vr = await db.execute(
            select(WorkflowVersion).where(WorkflowVersion.id == wf.current_version_id)
        )
        v = vr.scalar_one_or_none()
        if v:
            graph = WorkflowGraph.model_validate(v.graph)
    return wf, graph


async def save_version(
    db: AsyncSession, workflow_id: UUID, user: User, body: SaveVersionRequest
) -> WorkflowVersion:
    wf = await _get_workflow_owned(db, workflow_id, user)
    count_result = await db.execute(
        select(func.max(WorkflowVersion.version_number)).where(
            WorkflowVersion.workflow_id == workflow_id
        )
    )
    max_v = count_result.scalar() or 0
    gdict = body.graph.model_dump()
    version = WorkflowVersion(
        workflow_id=workflow_id,
        version_number=max_v + 1,
        graph=gdict,
        graph_checksum=graph_checksum(gdict),
        commit_message=body.commit_message,
        created_by=user.id,
    )
    db.add(version)
    await db.flush()
    wf.current_version_id = version.id
    return version


async def _ensure_project(db: AsyncSession, project_id: UUID, user: User) -> Project:
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise ValueError("Project not found")
    return project


async def _get_workflow_owned(db: AsyncSession, workflow_id: UUID, user: User) -> Workflow:
    result = await db.execute(
        select(Workflow)
        .join(Project)
        .where(Workflow.id == workflow_id, Project.owner_id == user.id)
    )
    wf = result.scalar_one_or_none()
    if not wf:
        raise ValueError("Workflow not found")
    return wf
