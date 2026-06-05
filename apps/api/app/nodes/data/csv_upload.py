from pathlib import Path

import pandas as pd

from app.engine import artifacts
from app.engine.context import ExecutionContext
from app.engine.registry import register_node
from app.nodes.base import BaseNode, NodeMetadata, NodeResult, PortSpec
from app.services.csv_ingest import resolve_ingest_key


@register_node("data.csv_upload")
class CsvUploadNode(BaseNode):
    metadata = NodeMetadata(
        type="data.csv_upload",
        label="CSV Upload",
        category="data",
        input_ports=[PortSpec("trigger", "trigger")],
        output_ports=[PortSpec("dataset", "dataset")],
        parameter_schema={
            "type": "object",
            "required": ["upload_path"],
            "properties": {
                "upload_path": {"type": "string", "title": "Uploaded file path"},
                "delimiter": {"type": "string", "default": ","},
                "role": {
                    "type": "string",
                    "title": "Type",
                    "enum": ["train", "predict", "other"],
                    "default": "train",
                },
                "ingest_name": {
                    "type": "string",
                    "title": "Telegram name",
                    "description": "Caption when sending this CSV to the bot (e.g. train_core).",
                },
            },
        },
    )

    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        trigger_path = inputs.get("trigger")
        if not trigger_path:
            raise ValueError(
                "Connect a trigger to CSV Upload (one trigger can wire to several CSV nodes)."
            )
        trigger = artifacts.load_trigger(str(trigger_path))
        if trigger.get("kind") != "trigger":
            raise ValueError("CSV Upload trigger input must come from a trigger node.")

        role = (params.get("role") or "train").strip().lower()
        ingest_key = resolve_ingest_key(params)
        telegram_files = trigger.get("telegram_files") or {}
        path = (
            telegram_files.get(ingest_key)
            or telegram_files.get(role)
            or params.get("upload_path")
            or params.get("file_path")
        )
        if not path or not Path(path).exists():
            if role in ("train", "predict"):
                raise FileNotFoundError(
                    f"No CSV for '{ingest_key}' ({role}): send file to Telegram (caption: {ingest_key}) "
                    f"then /start, or upload in this node's settings."
                )
            raise FileNotFoundError("CSV file not found. Upload a file first.")
        delimiter = params.get("delimiter", ",")
        df = pd.read_csv(path, delimiter=delimiter)
        out_path = artifacts.save_dataset(df, ctx.execution_id, ctx.node_id)
        return NodeResult(outputs={"dataset": out_path})
