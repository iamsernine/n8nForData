"""Compile workflow graph to execution plan (topological layers)."""

from dataclasses import dataclass

from app.engine.ports import can_connect
from app.schemas.workflow import WorkflowGraph


@dataclass
class ExecutionPlan:
    layers: list[list[str]]
    node_types: dict[str, str]


class GraphCompileError(Exception):
    def __init__(self, code: str, message: str, node_id: str | None = None):
        self.code = code
        self.message = message
        self.node_id = node_id
        super().__init__(message)


def compile_workflow(graph: WorkflowGraph, port_registry: dict) -> ExecutionPlan:
    """Validate DAG and return topological layers. Implementation: Sprint 4."""
    if not graph.nodes:
        raise GraphCompileError("EMPTY_GRAPH", "Workflow has no nodes")
    # TODO: cycle detection, port validation, topological sort
    layers = [[n.id for n in graph.nodes]]
    node_types = {n.id: n.type for n in graph.nodes}
    return ExecutionPlan(layers=layers, node_types=node_types)
