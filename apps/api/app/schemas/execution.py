from pydantic import BaseModel


class ExecuteRequest(BaseModel):
    workflow_version_id: str | None = None


class NodeExecutionResponse(BaseModel):
    node_id: str
    node_type: str
    status: str
    duration_ms: int | None = None
    error_detail: dict | None = None
    result: dict | None = None
    has_model: bool = False


class ExecutionResponse(BaseModel):
    id: str
    workflow_id: str
    workflow_version_id: str
    status: str
    trigger: str | None = None
    error_summary: str | None = None
    started_at: str | None = None
    finished_at: str | None = None
    node_executions: list[NodeExecutionResponse] = []
