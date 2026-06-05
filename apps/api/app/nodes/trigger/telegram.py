from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec
from app.nodes.trigger._utils import emit_trigger
from app.services import telegram_run_context


@register_node("trigger.telegram")
class TelegramTriggerNode(BaseNode):
    metadata = NodeMetadata(
        type="trigger.telegram",
        label="Telegram Start",
        category="trigger",
        input_ports=[],
        output_ports=[PortSpec("trigger", "trigger")],
        parameter_schema={
            "type": "object",
            "required": ["bot_token"],
            "properties": {
                "bot_token": {"type": "string", "title": "Bot token"},
                "start_command": {
                    "type": "string",
                    "title": "Start command",
                    "default": "/start",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        token = (params.get("bot_token") or "").strip()
        if not token:
            raise ValueError("Telegram Start: set bot token in Settings, then Save workflow.")
        files = telegram_run_context.get_files(ctx.execution_id)
        extra = {"telegram_files": files} if files else None
        return emit_trigger(ctx, "telegram", params, extra=extra)
