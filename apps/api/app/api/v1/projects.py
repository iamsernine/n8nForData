from fastapi import APIRouter

router = APIRouter()


@router.get("")
async def list_projects() -> list:
    return []


@router.post("")
async def create_project() -> dict:
    return {"status": "not_implemented"}
