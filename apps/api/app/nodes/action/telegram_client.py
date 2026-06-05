"""Telegram Bot API helpers for action nodes."""

from __future__ import annotations

from pathlib import Path

import httpx

MAX_MESSAGE_LEN = 4096
MAX_CAPTION_LEN = 1024


def normalize_chat_id(chat_id: str) -> str | int:
    raw = (chat_id or "").strip()
    if not raw:
        raise ValueError("Telegram Send: set Chat ID (message @userinfobot on Telegram).")
    numeric = raw.lstrip("-")
    if numeric.isdigit():
        return int(raw) if raw.startswith("-") else int(raw)
    return raw


def _api_error(resp: httpx.Response) -> str:
    try:
        data = resp.json()
        if isinstance(data, dict):
            return str(data.get("description") or data.get("error") or resp.text)
    except Exception:
        pass
    return resp.text or f"HTTP {resp.status_code}"


def _friendly_error(description: str) -> str:
    lower = description.lower()
    if "chat not found" in lower or "peer_id_invalid" in lower:
        return (
            f"Telegram Send: chat not found ({description}). "
            "Open @userinfobot in Telegram, copy your numeric Id, paste it in "
            "Telegram Send → Chat ID, then Save."
        )
    if "bot was blocked" in lower:
        return "Telegram Send: you blocked the bot — unblock it and send /start again."
    if "parse entities" in lower or "can't parse" in lower:
        return f"Telegram Send: message formatting rejected ({description})."
    if "message is too long" in lower:
        return f"Telegram Send: message too long ({description})."
    return f"Telegram Send: {description}"


def split_message(text: str, limit: int = MAX_MESSAGE_LEN) -> list[str]:
    if len(text) <= limit:
        return [text]
    chunks: list[str] = []
    remaining = text
    while remaining:
        if len(remaining) <= limit:
            chunks.append(remaining)
            break
        split_at = remaining.rfind("\n", 0, limit)
        if split_at < limit // 2:
            split_at = limit
        chunks.append(remaining[:split_at].rstrip())
        remaining = remaining[split_at:].lstrip("\n")
    return chunks


def send_telegram_message_sync(
    token: str,
    chat_id: str,
    text: str,
    *,
    parse_mode: str | None = "HTML",
    plain_fallback: str | None = None,
) -> None:
    """Send one or more Telegram messages; retries as plain text if HTML is rejected."""
    cid = normalize_chat_id(chat_id)
    url = f"https://api.telegram.org/bot{token}/sendMessage"

    def _post(body: str, mode: str | None) -> None:
        for chunk in split_message(body):
            payload: dict = {"chat_id": cid, "text": chunk}
            if mode:
                payload["parse_mode"] = mode
            with httpx.Client(timeout=20.0) as client:
                resp = client.post(url, json=payload)
                if resp.is_success:
                    data = resp.json()
                    if data.get("ok"):
                        continue
                    desc = _api_error(resp)
                else:
                    desc = _api_error(resp)
                raise ValueError(_friendly_error(desc))

    try:
        _post(text, parse_mode)
    except ValueError as exc:
        msg = str(exc)
        if parse_mode and plain_fallback and (
            "formatting rejected" in msg.lower() or "parse" in msg.lower()
        ):
            _post(plain_fallback, None)
            return
        if parse_mode and plain_fallback and "too long" in msg.lower():
            for chunk in split_message(plain_fallback):
                with httpx.Client(timeout=20.0) as client:
                    resp = client.post(url, json={"chat_id": cid, "text": chunk})
                    if not resp.is_success or not resp.json().get("ok"):
                        raise ValueError(_friendly_error(_api_error(resp))) from exc
            return
        raise


def send_telegram_document_sync(
    token: str,
    chat_id: str,
    file_path: str,
    *,
    caption: str | None = None,
    filename: str | None = None,
) -> None:
    """Send a file (e.g. CSV) via Telegram sendDocument."""
    path = Path(file_path)
    if not path.is_file():
        raise ValueError(f"Telegram Send CSV: file not found ({file_path}).")
    cid = normalize_chat_id(chat_id)
    url = f"https://api.telegram.org/bot{token}/sendDocument"
    send_name = filename or path.name
    if not send_name.lower().endswith(".csv"):
        send_name = f"{send_name}.csv" if "." not in send_name else send_name

    data: dict = {"chat_id": cid}
    if caption:
        data["caption"] = caption[:MAX_CAPTION_LEN]

    with path.open("rb") as fh:
        files = {"document": (send_name, fh, "text/csv")}
        with httpx.Client(timeout=60.0) as client:
            resp = client.post(url, data=data, files=files)
            if resp.is_success and resp.json().get("ok"):
                return
            raise ValueError(_friendly_error(_api_error(resp)))
