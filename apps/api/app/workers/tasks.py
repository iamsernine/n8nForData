from uuid import UUID

from app.engine.executor import run_execution


async def execute_workflow_task(ctx: dict, execution_id: str) -> None:
    await run_execution(UUID(execution_id))
