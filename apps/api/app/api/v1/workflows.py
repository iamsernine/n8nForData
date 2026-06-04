from fastapi import APIRouter

router = APIRouter()


@router.get("/{workflow_id}")
async def get_workflow(workflow_id: str) -> dict:
    return {"id": workflow_id, "status": "not_implemented"}


@router.post("/{workflow_id}/versions")
async def save_version(workflow_id: str) -> dict:
    return {"workflow_id": workflow_id, "status": "not_implemented"}


@router.post("/{workflow_id}/validate")
async def validate_workflow(workflow_id: str) -> dict:
    return {"workflow_id": workflow_id, "valid": False, "errors": []}


@router.post("/{workflow_id}/execute")
async def execute_workflow(workflow_id: str) -> dict:
    return {"workflow_id": workflow_id, "status": "not_implemented"}
