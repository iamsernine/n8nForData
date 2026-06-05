"""Compile workflow graph to execution plan."""

from collections import defaultdict, deque
from dataclasses import dataclass

from app.engine.dynamic_ports import (
    effective_input_ports,
    effective_output_ports,
    uses_dynamic_inputs,
    uses_dynamic_outputs,
)
from app.engine.ports import can_connect
from app.engine.registry import get_catalog_map, import_nodes, NODE_CLASSES
from app.schemas.workflow import WorkflowGraph


@dataclass
class ExecutionPlan:
    layers: list[list[str]]
    node_types: dict[str, str]
    node_params: dict[str, dict]


class GraphCompileError(Exception):
    def __init__(self, code: str, message: str, node_id: str | None = None):
        self.code = code
        self.message = message
        self.node_id = node_id
        super().__init__(message)


def compile_workflow(graph: WorkflowGraph) -> ExecutionPlan:
    if not graph.nodes:
        raise GraphCompileError("EMPTY_GRAPH", "Workflow has no nodes")

    import_nodes()
    catalog = get_catalog_map()
    node_ids = {n.id for n in graph.nodes}
    node_types = {n.id: n.type for n in graph.nodes}
    node_params = {n.id: n.parameters for n in graph.nodes}

    for n in graph.nodes:
        if n.type not in catalog and n.type not in NODE_CLASSES:
            raise GraphCompileError("UNKNOWN_NODE", f"Unknown node type: {n.type}", n.id)

    in_degree: dict[str, int] = {nid: 0 for nid in node_ids}
    adj: dict[str, list[str]] = defaultdict(list)

    for edge in graph.edges:
        src, tgt = edge.source.node, edge.target.node
        if src not in node_ids or tgt not in node_ids:
            raise GraphCompileError("INVALID_EDGE", "Edge references unknown node")
        src_meta = catalog.get(node_types[src]) or {}
        tgt_meta = catalog.get(node_types[tgt]) or {}
        src_node = next(n for n in graph.nodes if n.id == src)
        tgt_node = next(n for n in graph.nodes if n.id == tgt)
        if uses_dynamic_outputs(node_types[src]):
            out_ports = effective_output_ports(node_types[src], src_node.parameters)
        else:
            out_ports = {p["name"]: p["type"] for p in src_meta.get("outputs", [])}
        if uses_dynamic_inputs(node_types[tgt]):
            in_ports = effective_input_ports(node_types[tgt], tgt_node.parameters)
        else:
            in_ports = {p["name"]: p["type"] for p in tgt_meta.get("inputs", [])}
        out_type = out_ports.get(edge.source.port)
        in_type = in_ports.get(edge.target.port)
        if not out_type or not in_type:
            raise GraphCompileError("INVALID_PORT", "Unknown port on edge", tgt)
        if not can_connect(out_type, in_type):
            raise GraphCompileError(
                "PORT_TYPE_MISMATCH",
                f"Cannot connect {out_type} to {in_type}",
                tgt,
            )
        adj[src].append(tgt)
        in_degree[tgt] += 1

    queue = deque([n for n in node_ids if in_degree[n] == 0])
    order: list[str] = []
    while queue:
        n = queue.popleft()
        order.append(n)
        for m in adj[n]:
            in_degree[m] -= 1
            if in_degree[m] == 0:
                queue.append(m)

    if len(order) != len(node_ids):
        raise GraphCompileError("CYCLE_DETECTED", "Workflow graph contains a cycle")

    csv_ids = [n.id for n in graph.nodes if n.type == "data.csv_upload"]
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
        has_trigger = any(
            e.target.node == csv_id
            and e.target.port == "trigger"
            and (e.source.node in trigger_ids or e.source.port == "trigger")
            for e in graph.edges
        ) or any(
            e.source.node in trigger_ids and e.target.node == csv_id for e in graph.edges
        )
        if not has_trigger:
            raise GraphCompileError(
                "MISSING_INPUT",
                "CSV Upload: connect Manual Start or Telegram (Trigger) to the trigger port "
                "(one trigger can wire to several CSV Upload nodes).",
                csv_id,
            )

    layers: list[list[str]] = []
    layer_index = {nid: 0 for nid in node_ids}
    for nid in order:
        preds = [e.source.node for e in graph.edges if e.target.node == nid]
        layer_index[nid] = max((layer_index[p] + 1 for p in preds), default=0)
    max_layer = max(layer_index.values()) if layer_index else 0
    for i in range(max_layer + 1):
        layers.append([nid for nid in order if layer_index[nid] == i])

    return ExecutionPlan(layers=layers, node_types=node_types, node_params=node_params)
