"""Per-execution context passed to nodes."""

from dataclasses import dataclass, field
from pathlib import Path
from uuid import UUID


@dataclass
class ExecutionContext:
    execution_id: UUID
    temp_dir: Path
    logger: object = field(default=None)
