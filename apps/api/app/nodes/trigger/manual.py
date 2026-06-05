from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec
from app.nodes.trigger._utils import emit_trigger


@register_node("trigger.manual")
class ManualTriggerNode(BaseNode):
    metadata = NodeMetadata(
        type="trigger.manual",
        label="Manual Start",
        category="trigger",
        input_ports=[],
        output_ports=[PortSpec("trigger", "trigger")],
        parameter_schema={
            "type": "object",
            "properties": {
                "label": {"type": "string", "title": "Label", "default": "Manual"},
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        return emit_trigger(ctx, "manual", params)
