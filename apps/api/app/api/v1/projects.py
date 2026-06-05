from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_current_user, get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate
from app.schemas.workflow import WorkflowCreate, WorkflowResponse
from app.services import workflow_service

router = APIRouter()


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.owner_id == user.id))
    projects = result.scalars().all()
    return [
        ProjectResponse(
            id=str(p.id),
            name=p.name,
            description=p.description,
            created_at=p.created_at.isoformat(),
        )
        for p in projects
    ]


@router.post("", response_model=ProjectResponse)
async def create_project(
    body: ProjectCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = Project(owner_id=user.id, name=body.name, description=body.description)
    db.add(project)
    await db.flush()
    return ProjectResponse(
        id=str(project.id),
        name=project.name,
        description=project.description,
        created_at=project.created_at.isoformat(),
    )


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID,
    body: ProjectUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user.id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if body.name is not None:
        project.name = body.name
    if body.description is not None:
        project.description = body.description
    await db.flush()
    return ProjectResponse(
        id=str(project.id),
        name=project.name,
        description=project.description,
        created_at=project.created_at.isoformat(),
    )


@router.get("/{project_id}/workflows", response_model=list[WorkflowResponse])
async def list_project_workflows(
    project_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        workflows = await workflow_service.list_workflows(db, project_id, user)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    return [
        WorkflowResponse(
            id=str(w.id),
            project_id=str(w.project_id),
            name=w.name,
            description=w.description,
            status=w.status,
            current_version_id=str(w.current_version_id) if w.current_version_id else None,
        )
        for w in workflows
    ]


@router.post("/{project_id}/workflows", response_model=WorkflowResponse)
async def create_workflow(
    project_id: UUID,
    body: WorkflowCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        wf = await workflow_service.create_workflow(db, project_id, user, body)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e
    return WorkflowResponse(
        id=str(wf.id),
        project_id=str(wf.project_id),
        name=wf.name,
        description=wf.description,
        status=wf.status,
        current_version_id=str(wf.current_version_id) if wf.current_version_id else None,
    )
