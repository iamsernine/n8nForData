import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile

from app.dependencies import get_current_user
from app.engine.artifacts import uploads_dir
from app.models.user import User

router = APIRouter()

ALLOWED = {".csv", ".xlsx", ".xls"}


@router.post("")
async def upload_file(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
):
    suffix = Path(file.filename or "data.csv").suffix.lower()
    if suffix not in ALLOWED:
        return {"error": f"Unsupported file type: {suffix}"}

    upload_id = str(uuid.uuid4())
    dest = uploads_dir() / f"{upload_id}{suffix}"
    content = await file.read()
    dest.write_bytes(content)

    return {
        "upload_id": upload_id,
        "filename": file.filename,
        "path": str(dest.resolve()),
        "size_bytes": len(content),
    }
