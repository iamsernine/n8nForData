"""Port type compatibility matrix for graph validation."""

PORT_TYPES = frozenset({"dataset", "split", "model", "predictions", "metrics", "plot", "trigger"})

COMPATIBLE_TARGETS: dict[str, frozenset[str]] = {
    "dataset": frozenset({"dataset"}),
    "split": frozenset({"split"}),
    "model": frozenset({"model"}),
    "predictions": frozenset({"predictions"}),
    "metrics": frozenset({"metrics"}),
    "plot": frozenset(),
    "trigger": frozenset({"trigger"}),
}


def can_connect(output_type: str, input_type: str) -> bool:
    return input_type in COMPATIBLE_TARGETS.get(output_type, frozenset())
