from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

from app.engine.context import ExecutionContext


@dataclass
class PortSpec:
    name: str
    type: str
    required: bool = True


@dataclass
class NodeMetadata:
    type: str
    label: str
    category: str
    input_ports: list[PortSpec] = field(default_factory=list)
    output_ports: list[PortSpec] = field(default_factory=list)
    parameter_schema: dict = field(default_factory=dict)


@dataclass
class NodeResult:
    outputs: dict[str, Any]
    metrics: dict[str, float] | None = None


class BaseNode(ABC):
    metadata: NodeMetadata

    def validate(self, params: dict, inputs: dict) -> list[str]:
        return []

    @abstractmethod
    def execute(self, ctx: ExecutionContext, params: dict, inputs: dict) -> NodeResult:
        ...
