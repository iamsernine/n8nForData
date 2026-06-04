from fastapi import APIRouter

router = APIRouter()


@router.get("/{execution_id}")
async def get_execution(execution_id: str) -> dict:
    return {"id": execution_id, "status": "not_implemented"}


@router.post("/{execution_id}/cancel")
async def cancel_execution(execution_id: str) -> dict:
    return {"id": execution_id, "status": "not_implemented"}


@router.get("/{execution_id}/logs")
async def get_logs(execution_id: str) -> list:
    return []
