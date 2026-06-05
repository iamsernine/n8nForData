from dataclasses import dataclass
from uuid import UUID


@dataclass
class ExecutionContext:
    execution_id: UUID
    node_id: str
