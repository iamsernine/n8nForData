from fastapi import APIRouter

router = APIRouter()


@router.get("/{artifact_id}")
async def get_artifact(artifact_id: str) -> dict:
    return {"id": artifact_id, "status": "not_implemented"}


@router.get("/{artifact_id}/preview")
async def preview_artifact(artifact_id: str) -> dict:
    return {"id": artifact_id, "rows": [], "status": "not_implemented"}
