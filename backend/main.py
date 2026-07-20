# main.py
#
# Assumptions (called out per assessment instructions):
# - Switched /pipelines/parse from GET+Form to POST with a JSON body, since
#   the frontend now sends the full nodes/edges graph rather than a single
#   form field. Nothing in the instructions pins the HTTP method down, and
#   POST is the conventional choice for a body payload like this.
# - CORS is opened up for local development (the React dev server on
#   localhost:3000 calling this on localhost:8000). Would be scoped to a
#   real origin list in production.
# - Node/edge fields beyond `id` / `source` / `target` are accepted but not
#   validated in detail (`extra = "allow"`), since the pipeline shape is
#   still evolving on the frontend and this endpoint only needs counts +
#   graph structure.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from typing import List, Optional

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class PipelineNode(BaseModel):
    model_config = ConfigDict(extra="allow")
    id: str


class PipelineEdge(BaseModel):
    model_config = ConfigDict(extra="allow")
    id: Optional[str] = None
    source: str
    target: str


class PipelineRequest(BaseModel):
    nodes: List[PipelineNode]
    edges: List[PipelineEdge]


class PipelineResponse(BaseModel):
    num_nodes: int
    num_edges: int
    is_dag: bool


@app.get('/')
def read_root():
    return {'Ping': 'Pong'}


def _is_dag(node_ids: List[str], edges: List[PipelineEdge]) -> bool:
    """Three-color DFS cycle detection (white/gray/black).

    A back edge, meaning an edge into a node that's currently GRAY (still on
    the current DFS path), means a cycle. This correctly catches self-loops
    (source == target, so the target is GRAY the instant we visit it) and
    multi-node cycles, and handles disconnected components by starting a
    fresh DFS from every unvisited node.
    """
    WHITE, GRAY, BLACK = 0, 1, 2

    adjacency = {node_id: [] for node_id in node_ids}
    valid_ids = set(node_ids)
    for edge in edges:
        if edge.source in valid_ids and edge.target in valid_ids:
            adjacency[edge.source].append(edge.target)

    color = {node_id: WHITE for node_id in node_ids}

    def visit(u: str) -> bool:
        color[u] = GRAY
        for v in adjacency[u]:
            if color[v] == GRAY:
                return False
            if color[v] == WHITE and not visit(v):
                return False
        color[u] = BLACK
        return True

    return all(color[n] != WHITE or visit(n) for n in node_ids)


@app.post('/pipelines/parse', response_model=PipelineResponse)
def parse_pipeline(pipeline: PipelineRequest):
    node_ids = [node.id for node in pipeline.nodes]
    return PipelineResponse(
        num_nodes=len(pipeline.nodes),
        num_edges=len(pipeline.edges),
        is_dag=_is_dag(node_ids, pipeline.edges),
    )
