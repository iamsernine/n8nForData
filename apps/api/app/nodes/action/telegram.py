from pathlib import Path

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.action.telegram_client import (
    send_telegram_document_sync,
    send_telegram_message_sync,
)
from app.nodes.action.telegram_format import format_metrics_telegram_messages
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec
from app.nodes.trigger._utils import emit_trigger
from app.services import telegram_run_context

TELEGRAM_ACTION_TYPE = "action.telegram"


def _dataset_to_csv_path(
    dataset_path: str, execution_id, node_id: str, export_name: str
) -> str:
    df = artifacts.load_dataset(dataset_path)
    out = artifacts.execution_dir(execution_id) / f"{node_id}_{export_name}.csv"
    df.to_csv(out, index=False)
    return str(out)


@register_node(TELEGRAM_ACTION_TYPE)
class TelegramActionNode(BaseNode):
    metadata = NodeMetadata(
        type=TELEGRAM_ACTION_TYPE,
        label="Telegram",
        category="action",
        input_ports=[],
        output_ports=[PortSpec("trigger", "trigger")],
        parameter_schema={
            "type": "object",
            "required": ["bot_token"],
            "properties": {
                "operation": {
                    "type": "string",
                    "title": "Operation",
                    "enum": ["trigger", "send", "send_csv"],
                    "default": "trigger",
                },
                "bot_token": {"type": "string", "title": "Bot token"},
                "chat_id": {"type": "string", "title": "Chat ID"},
                "start_command": {
                    "type": "string",
                    "title": "Start command",
                    "default": "/start",
                },
                "message_title": {
                    "type": "string",
                    "title": "Message title",
                    "default": "Comparison Table",
                },
                "file_caption": {
                    "type": "string",
                    "title": "CSV caption",
                    "default": "Dataset export",
                },
                "file_name": {
                    "type": "string",
                    "title": "CSV filename",
                    "default": "export.csv",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        token = (params.get("bot_token") or "").strip()
        if not token:
            raise ValueError("Telegram: set bot token in Settings, then Save workflow.")

        operation = (params.get("operation") or "trigger").strip().lower()
        if operation == "send":
            chat_id = (params.get("chat_id") or "").strip()
            if not chat_id:
                raise ValueError("Telegram Send: set Chat ID (message @userinfobot on Telegram).")
            metrics_path = inputs.get("metrics")
            if not metrics_path:
                raise ValueError(
                    "Telegram Send: wire Comparison Table → metrics input, then run the workflow."
                )
            data = artifacts.load_metrics(str(metrics_path))
            title = str(params.get("message_title") or "Comparison Table")
            html_msg, plain_msg = format_metrics_telegram_messages(data, title=title)
            send_telegram_message_sync(
                token, chat_id, html_msg, parse_mode="HTML", plain_fallback=plain_msg
            )
            return NodeResult(
                outputs={},
                metrics={"telegram_sent": True, "chat_id": chat_id, "mode": "send_table"},
            )

        if operation == "send_csv":
            chat_id = (params.get("chat_id") or "").strip()
            if not chat_id:
                raise ValueError("Telegram Send CSV: set Chat ID (message @userinfobot on Telegram).")
            dataset_path = inputs.get("dataset")
            if not dataset_path:
                raise ValueError(
                    "Telegram Send CSV: wire Predict or CSV Upload → dataset input, then run."
                )
            file_name = str(params.get("file_name") or "export.csv").strip() or "export.csv"
            caption = str(params.get("file_caption") or params.get("message_title") or "Dataset export")
            csv_path = _dataset_to_csv_path(
                str(dataset_path),
                ctx.execution_id,
                ctx.node_id,
                Path(file_name).stem,
            )
            send_telegram_document_sync(
                token,
                chat_id,
                csv_path,
                caption=caption,
                filename=file_name,
            )
            return NodeResult(
                outputs={},
                metrics={
                    "telegram_sent": True,
                    "chat_id": chat_id,
                    "mode": "send_csv",
                    "file": file_name,
                },
            )

        files = telegram_run_context.get_files(ctx.execution_id)
        extra = {"telegram_files": files} if files else None
        return emit_trigger(ctx, "telegram", params, extra=extra)
