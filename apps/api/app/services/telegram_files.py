"""Download documents from Telegram Bot API."""

from __future__ import annotations

import tempfile
from pathlib import Path

import httpx


async def download_telegram_document(token: str, file_id: str) -> Path:
    base = f"https://api.telegram.org/bot{token}"
    async with httpx.AsyncClient(timeout=60.0) as client:
        meta = await client.get(f"{base}/getFile", params={"file_id": file_id})
        meta.raise_for_status()
        data = meta.json()
        if not data.get("ok"):
            raise ValueError(data.get("description", "getFile failed"))
        file_path = data["result"]["file_path"]
        url = f"https://api.telegram.org/file/bot{token}/{file_path}"
        resp = await client.get(url)
        resp.raise_for_status()
        suffix = Path(file_path).suffix or ".csv"
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
        tmp.write(resp.content)
        tmp.close()
        return Path(tmp.name)
