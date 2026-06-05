from pydantic import BaseModel, Field


class GraphEdgePort(BaseModel):
    node: str
    port: str


class GraphEdge(BaseModel):
    id: str
    source: GraphEdgePort
    target: GraphEdgePort


class GraphNode(BaseModel):
    id: str
    type: str
    position: dict[str, float]
    parameters: dict = Field(default_factory=dict)


class WorkflowGraph(BaseModel):
    version: str = "1.0"
    nodes: list[GraphNode] = Field(default_factory=list)
    edges: list[GraphEdge] = Field(default_factory=list)
    viewport: dict = Field(default_factory=lambda: {"x": 0, "y": 0, "zoom": 1})


class WorkflowCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str | None = None


class WorkflowUpdate(BaseModel):
    name: str | None = None
    description: str | None = None


class SaveVersionRequest(BaseModel):
    graph: WorkflowGraph
    commit_message: str | None = None


class WorkflowResponse(BaseModel):
    id: str
    project_id: str
    name: str
    description: str | None
    status: str
    graph: WorkflowGraph | None = None
    current_version_id: str | None = None
