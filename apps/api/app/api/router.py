from fastapi import APIRouter

from app.api.v1 import artifacts, auth, executions, nodes, projects, uploads, webhooks, workflows

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(projects.router, prefix="/projects", tags=["projects"])
api_router.include_router(workflows.router, prefix="/workflows", tags=["workflows"])
api_router.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])
api_router.include_router(executions.router, prefix="/executions", tags=["executions"])
api_router.include_router(artifacts.router, prefix="/artifacts", tags=["artifacts"])
api_router.include_router(nodes.router, prefix="/nodes", tags=["nodes"])
api_router.include_router(uploads.router, prefix="/uploads", tags=["uploads"])
