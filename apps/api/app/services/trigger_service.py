"""Telegram workflow triggers (webhook + dev polling)."""

from __future__ import annotations

import asyncio
import hashlib
import logging
from uuid import UUID

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db.session import async_session_factory
from app.models.execution import Execution
from app.models.project import Project
from app.models.user import User
from app.models.workflow import Workflow, WorkflowVersion
from app.schemas.workflow import WorkflowGraph
from app.services import telegram_inbox, telegram_run_context
from app.services.csv_ingest import resolve_ingest_key
from app.services.execution_service import run_execution_job, start_execution
from app.services.telegram_files import download_telegram_document

logger = logging.getLogger(__name__)

_poll_tasks: dict[str, asyncio.Task] = {}
_poll_offsets: dict[str, int] = {}


def webhook_secret(workflow_id: UUID) -> str:
    raw = f"{workflow_id}:{settings.jwt_secret}".encode()
    return hashlib.sha256(raw).hexdigest()[:32]


def webhook_url(workflow_id: UUID) -> str | None:
    base = (settings.public_api_url or "").rstrip("/")
    if not base:
        return None
    secret = webhook_secret(workflow_id)
    return f"{base}/api/v1/webhooks/telegram/{workflow_id}?secret={secret}"


def find_telegram_trigger(graph: WorkflowGraph) -> tuple[str, dict] | None:
    for node in graph.nodes:
        if node.type == "trigger.telegram":
            return node.id, node.parameters or {}
        if node.type == "action.telegram":
            op = (node.parameters or {}).get("operation", "trigger")
            if op not in ("send", "send_csv"):
                return node.id, node.parameters or {}
    return None


def csv_node_has_source(
    params: dict,
    telegram_files: dict[str, str] | None,
) -> bool:
    if params.get("upload_path") or params.get("file_path"):
        return True
    if telegram_files:
        key = resolve_ingest_key(params)
        return key in telegram_files
    return False


def workflow_run_readiness(
    graph: WorkflowGraph,
    telegram_files: dict[str, str] | None = None,
) -> str | None:
    """Return a user-facing error when the saved graph cannot run from a trigger."""
    csv_ids = [n.id for n in graph.nodes if n.type == "data.csv_upload"]
    if not csv_ids:
        return None
    trigger_ids = {
        n.id
        for n in graph.nodes
        if n.type == "trigger.manual"
        or n.type == "trigger.telegram"
        or (
            n.type == "action.telegram"
            and (n.parameters or {}).get("operation", "trigger") not in ("send", "send_csv")
        )
    }
    for csv_id in csv_ids:
        wired = any(
            e.target.node == csv_id
            and e.target.port == "trigger"
            and (e.source.node in trigger_ids or e.source.port == "trigger")
            for e in graph.edges
        ) or any(e.source.node in trigger_ids and e.target.node == csv_id for e in graph.edges)
        if not wired:
            return (
                "Workflow not ready: wire Manual Start or Telegram (Trigger) → CSV Upload (trigger port), "
                "then Save."
            )
        node = next(n for n in graph.nodes if n.id == csv_id)
        params = node.parameters or {}
        if not csv_node_has_source(params, telegram_files):
            role = (params.get("role") or "train").strip().lower()
            key = resolve_ingest_key(params)
            if role in ("train", "predict"):
                return (
                    f"Missing CSV '{key}' ({role}): send file to Telegram with caption "
                    f"\"{key}\" (or upload in that CSV node settings), then /start."
                )
            return (
                "Workflow not ready: upload a CSV in CSV Upload settings, then Save."
            )
    return None


async def load_current_graph(workflow_id: UUID) -> WorkflowGraph:
    async with async_session_factory() as db:
        wf = await db.get(Workflow, workflow_id)
        if not wf or not wf.current_version_id:
            raise ValueError("Workflow has no saved version")
        vr = await db.get(WorkflowVersion, wf.current_version_id)
        if not vr:
            raise ValueError("Workflow has no saved version")
        return WorkflowGraph.model_validate(vr.graph)


async def load_workflow_context(workflow_id: UUID) -> tuple[str, str]:
    async with async_session_factory() as db:
        wf = await db.get(Workflow, workflow_id)
        if not wf:
            raise ValueError("Workflow not found")
        project = await db.get(Project, wf.project_id)
        if not project:
            raise ValueError("Project not found")
        return project.name, wf.name


def format_telegram_started(project_name: str, workflow_name: str, execution_id: UUID) -> str:
    short_id = str(execution_id).split("-")[0]
    return (
        f"▶ Workflow started\n"
        f"Project: {project_name}\n"
        f"Workflow: {workflow_name}\n"
        f"Run: {short_id}"
    )


def format_telegram_finished(
    project_name: str,
    workflow_name: str,
    execution_id: UUID,
    status: str,
    error_summary: str | None,
) -> str:
    short_id = str(execution_id).split("-")[0]
    if status == "success":
        icon = "✅"
        detail = "Completed successfully."
    else:
        icon = "❌"
        detail = error_summary or "Run failed."
    return (
        f"{icon} Workflow finished\n"
        f"Project: {project_name}\n"
        f"Workflow: {workflow_name}\n"
        f"Run: {short_id}\n"
        f"Status: {status}\n"
        f"{detail}"
    )


async def start_workflow_from_telegram(workflow_id: UUID, token: str, chat_id: str) -> bool:
    try:
        graph = await load_current_graph(workflow_id)
        project_name, workflow_name = await load_workflow_context(workflow_id)
    except ValueError:
        if token and chat_id:
            await send_telegram(token, chat_id, "Workflow not found or never saved.")
        return False

    inbox_files = telegram_inbox.get_files(workflow_id, chat_id)
    err = workflow_run_readiness(graph, telegram_files=inbox_files or None)
    if err:
        if token and chat_id:
            await send_telegram(
                token,
                chat_id,
                f"Cannot run\nProject: {project_name}\nWorkflow: {workflow_name}\n\n{err}",
            )
        return False

    execution_id = await queue_workflow_run(
        workflow_id,
        trigger="telegram",
        telegram_notify=(token, chat_id, project_name, workflow_name),
        telegram_files=inbox_files,
    )
    logger.info(
        "Telegram started workflow %s (%s / %s) run %s",
        workflow_id,
        project_name,
        workflow_name,
        execution_id,
    )
    if token and chat_id:
        try:
            await send_telegram(
                token,
                chat_id,
                format_telegram_started(project_name, workflow_name, execution_id),
            )
        except Exception as exc:
            logger.warning("Telegram ack failed: %s", exc)
    return True


async def process_telegram_message(
    workflow_id: UUID,
    token: str,
    message: dict,
    start_command: str,
) -> bool:
    """Handle one Telegram message: CSV ingest, /start, or status."""
    chat_id = str(message.get("chat", {}).get("id", ""))
    text = (message.get("text") or "").strip()
    caption = (message.get("caption") or "").strip()
    document = message.get("document")

    if document:
        orig_name = document.get("file_name") or "data.csv"
        if not orig_name.lower().endswith(".csv"):
            await send_telegram(
                token,
                chat_id,
                "Send a .csv document. Caption must match a CSV node's Telegram name "
                "(see Settings → Telegram name, or /status).",
            )
            return False
        try:
            graph = await load_current_graph(workflow_id)
        except ValueError:
            await send_telegram(token, chat_id, "Workflow not found or not saved.")
            return False
        caption_text = caption or text
        ingest_key, role = telegram_inbox.resolve_caption_to_key(caption_text, graph)
        if not ingest_key:
            keys = ", ".join(
                resolve_ingest_key(n.parameters or {})
                for n in graph.nodes
                if n.type == "data.csv_upload"
                and (n.parameters or {}).get("role") in ("train", "predict")
            )
            await send_telegram(
                token,
                chat_id,
                "Unknown caption. Use the Telegram name from each CSV Upload node.\n"
                f"Expected one of: {keys or 'train_core, predict_extra, …'}",
            )
            return False
        try:
            tmp = await download_telegram_document(token, document["file_id"])
            telegram_inbox.store_file(
                workflow_id,
                chat_id,
                ingest_key,
                role or "train",
                tmp,
                original_filename=orig_name,
            )
            tmp.unlink(missing_ok=True)
            logger.info(
                "Telegram inbox %s chat %s: %s -> %s",
                workflow_id,
                chat_id,
                ingest_key,
                orig_name,
            )
        except Exception as exc:
            logger.warning("Telegram file download failed: %s", exc)
            await send_telegram(token, chat_id, f"Could not save file: {exc}")
            return False
        table = telegram_inbox.status_message(workflow_id, chat_id, graph)
        await send_telegram(token, chat_id, f"Saved {ingest_key} ({orig_name})\n\n{table}")
        return False

    if command_matches(text, start_command):
        logger.info("Telegram /start workflow %s chat %s", workflow_id, chat_id)
        return await start_workflow_from_telegram(workflow_id, token, chat_id)

    if text.lower() in ("/status", "status", "/help", "help"):
        try:
            graph = await load_current_graph(workflow_id)
            msg = telegram_inbox.status_message(workflow_id, chat_id, graph)
        except ValueError:
            msg = "Workflow not found or not saved."
        await send_telegram(token, chat_id, msg)
        return False

    return False


def command_matches(text: str, start_command: str) -> bool:
    cmd = (start_command or "/start").strip().lower()
    msg = (text or "").strip().lower()
    if not cmd:
        return msg in {"/start", "start"}
    if msg == cmd:
        return True
    if cmd.startswith("/") and msg.split()[0] == cmd:
        return True
    return msg == cmd.lstrip("/")


async def get_workflow_owner(db: AsyncSession, workflow_id: UUID) -> User:
    result = await db.execute(
        select(User)
        .join(Project, Project.owner_id == User.id)
        .join(Workflow, Workflow.project_id == Project.id)
        .where(Workflow.id == workflow_id)
    )
    user = result.scalar_one_or_none()
    if not user:
        raise ValueError("Workflow not found")
    return user


async def queue_workflow_run(
    workflow_id: UUID,
    *,
    trigger: str = "manual",
    telegram_notify: tuple[str, str, str, str] | None = None,
    telegram_files: dict[str, str] | None = None,
) -> UUID:
    async with async_session_factory() as db:
        owner = await get_workflow_owner(db, workflow_id)
        execution = await start_execution(db, workflow_id, owner, trigger=trigger)
        await db.commit()
        execution_id = execution.id

    if telegram_files:
        telegram_run_context.set_files(execution_id, telegram_files)

    token: str | None = None
    chat_id: str | None = None
    project_name = ""
    workflow_name = ""
    if telegram_notify:
        token, chat_id, project_name, workflow_name = telegram_notify

    async def _job():
        status = "failed"
        error_summary: str | None = None
        try:
            async with async_session_factory() as db:
                await run_execution_job(db, execution_id)
                await db.commit()
                ex = await db.get(Execution, execution_id)
                if ex:
                    status = ex.status
                    error_summary = ex.error_summary
        except Exception as exc:
            logger.exception("Telegram workflow run failed %s", execution_id)
            error_summary = str(exc)
            try:
                async with async_session_factory() as db:
                    ex = await db.get(Execution, execution_id)
                    if ex and ex.status in ("queued", "running"):
                        ex.status = "failed"
                        ex.error_summary = error_summary or str(exc)
                        await db.commit()
            except Exception:
                logger.exception("Failed to mark execution %s failed", execution_id)
            raise
        finally:
            telegram_run_context.clear(execution_id)
            if token and chat_id:
                if status == "success":
                    telegram_inbox.clear(workflow_id, chat_id)
                try:
                    await send_telegram(
                        token,
                        chat_id,
                        format_telegram_finished(
                            project_name,
                            workflow_name,
                            execution_id,
                            status,
                            error_summary,
                        ),
                    )
                except Exception as exc:
                    logger.warning("Telegram finish notify failed: %s", exc)

    asyncio.create_task(_job())
    return execution_id


async def send_telegram(token: str, chat_id: str, text: str) -> None:
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(url, json={"chat_id": chat_id, "text": text})
        resp.raise_for_status()


async def register_webhook(token: str, url: str) -> None:
    api = f"https://api.telegram.org/bot{token}/setWebhook"
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(api, json={"url": url, "drop_pending_updates": True})
        resp.raise_for_status()
        data = resp.json()
        if not data.get("ok"):
            raise ValueError(data.get("description", "setWebhook failed"))


async def delete_webhook(token: str) -> None:
    api = f"https://api.telegram.org/bot{token}/deleteWebhook"
    async with httpx.AsyncClient(timeout=15.0) as client:
        await client.post(api, json={"drop_pending_updates": True})


def stop_polling(workflow_id: UUID) -> None:
    key = str(workflow_id)
    task = _poll_tasks.pop(key, None)
    if task:
        task.cancel()
    _poll_offsets.pop(key, None)


async def _poll_loop(workflow_id: UUID, token: str, start_command: str) -> None:
    key = str(workflow_id)
    offset = _poll_offsets.get(key, 0)
    api = f"https://api.telegram.org/bot{token}/getUpdates"
    async with httpx.AsyncClient(timeout=40.0) as client:
        while True:
            try:
                resp = await client.get(api, params={"offset": offset, "timeout": 25})
                resp.raise_for_status()
                updates = resp.json().get("result", [])
                for upd in updates:
                    offset = max(offset, upd["update_id"] + 1)
                    _poll_offsets[key] = offset
                    message = upd.get("message")
                    if not message:
                        continue
                    await process_telegram_message(
                        workflow_id, token, message, start_command
                    )
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                logger.warning("Telegram poll error for %s: %s", workflow_id, exc)
                await asyncio.sleep(3)


def start_polling(workflow_id: UUID, token: str, start_command: str) -> None:
    stop_polling(workflow_id)
    _poll_tasks[str(workflow_id)] = asyncio.create_task(_poll_loop(workflow_id, token, start_command))


async def sync_telegram_trigger(workflow_id: UUID, graph: WorkflowGraph) -> dict:
    """Register webhook or start polling after workflow save."""
    found = find_telegram_trigger(graph)
    if not found:
        stop_polling(workflow_id)
        return {"mode": "none", "active": False}

    _, params = found
    token = (params.get("bot_token") or "").strip()
    start_command = (params.get("start_command") or "/start").strip()
    if not token:
        return {"mode": "none", "active": False, "error": "Missing bot token"}

    url = webhook_url(workflow_id)
    if url:
        stop_polling(workflow_id)
        try:
            await register_webhook(token, url)
            return {
                "mode": "webhook",
                "active": True,
                "webhook_url": url,
                "start_command": start_command,
            }
        except Exception as exc:
            logger.warning("Webhook register failed, falling back to polling: %s", exc)

    start_polling(workflow_id, token, start_command)
    return {
        "mode": "polling",
        "active": True,
        "start_command": start_command,
        "note": "Dev polling active (set DATAFLOW_PUBLIC_API_URL for webhook mode).",
    }


async def handle_telegram_webhook(
    workflow_id: UUID, secret: str, payload: dict
) -> dict:
    if secret != webhook_secret(workflow_id):
        raise ValueError("Invalid webhook secret")

    async with async_session_factory() as db:
        wf = await db.get(Workflow, workflow_id)
        if not wf or not wf.current_version_id:
            raise ValueError("Workflow not found")
        vr = await db.get(WorkflowVersion, wf.current_version_id)
        if not vr:
            raise ValueError("Workflow has no version")
        graph = WorkflowGraph.model_validate(vr.graph)

    found = find_telegram_trigger(graph)
    if not found:
        return {"ok": True, "ignored": True}

    _, params = found
    token = (params.get("bot_token") or "").strip()
    start_command = (params.get("start_command") or "/start").strip()
    message = payload.get("message") or {}
    if not message:
        return {"ok": True, "ignored": True}

    started = await process_telegram_message(
        workflow_id, token, message, start_command
    )
    return {"ok": True, "started": started}


async def get_trigger_status(db: AsyncSession, workflow_id: UUID, user: User) -> dict:
    from app.services.workflow_service import get_workflow

    wf, graph = await get_workflow(db, workflow_id, user)
    if not graph:
        return {"has_manual": False, "telegram": {"mode": "none", "active": False}}

    has_manual = any(n.type == "trigger.manual" for n in graph.nodes)
    tg = find_telegram_trigger(graph)
    if not tg:
        return {"has_manual": has_manual, "telegram": {"mode": "none", "active": False}}

    _, params = tg
    token = (params.get("bot_token") or "").strip()
    start_command = (params.get("start_command") or "/start").strip()
    url = webhook_url(workflow_id)
    mode = "polling" if str(workflow_id) in _poll_tasks else ("webhook" if url and token else "none")
    return {
        "has_manual": has_manual,
        "telegram": {
            "mode": mode,
            "active": bool(token) and mode != "none",
            "webhook_url": url,
            "start_command": start_command,
            "polling": str(workflow_id) in _poll_tasks,
        },
    }
