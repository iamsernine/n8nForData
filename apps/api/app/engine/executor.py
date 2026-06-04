"""Run execution plan node-by-node."""

from uuid import UUID


async def run_execution(execution_id: UUID) -> None:
    """Main worker entry — load plan, execute layers, update DB. Implementation: Sprint 5."""
    raise NotImplementedError(f"run_execution not implemented: {execution_id}")
