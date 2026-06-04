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
    nodes: list[GraphNode]
    edges: list[GraphEdge]
    viewport: dict = Field(default_factory=lambda: {"x": 0, "y": 0, "zoom": 1})
