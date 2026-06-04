from fastapi import APIRouter

router = APIRouter()


@router.post("")
async def upload_file() -> dict:
    return {"status": "not_implemented"}
