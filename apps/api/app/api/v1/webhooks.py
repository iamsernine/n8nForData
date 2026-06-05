from uuid import UUID

from fastapi import APIRouter, HTTPException, Request

from app.services import trigger_service

router = APIRouter()


@router.post("/telegram/{workflow_id}")
async def telegram_webhook(
    workflow_id: UUID,
    request: Request,
    secret: str = "",
):
    try:
        payload = await request.json()
        return await trigger_service.handle_telegram_webhook(workflow_id, secret, payload)
    except ValueError as exc:
        msg = str(exc)
        code = 403 if "secret" in msg.lower() else 404
        raise HTTPException(status_code=code, detail=msg) from exc
