import pytest

from app.domain.roadmap_graph_validator import RoadmapValidationError, validate_roadmap_graph
from app.schemas.roadmap import Roadmap


def roadmap(nodes: list[dict], edges: list[dict]) -> Roadmap:
    return Roadmap.model_validate(
        {
            "id": "roadmap",
            "userId": "user",
            "title": "Test",
            "creationMode": "generated",
            "schemaVersion": 1,
            "nodes": nodes,
            "edges": edges,
        }
    )


def node(node_id: str, node_type: str = "topic") -> dict:
    return {"id": node_id, "title": node_id, "type": node_type, "status": "locked"}


def edge(edge_id: str, source: str, target: str) -> dict:
    return {"id": edge_id, "sourceNodeId": source, "targetNodeId": target, "relationship": "prerequisite"}


@pytest.mark.parametrize(
    "graph,issue",
    [
        (roadmap([node("a", "root"), node("b")], [edge("a-b", "a", "b"), edge("b-a", "b", "a")]), "cycle"),
        (roadmap([node("a", "root"), node("b")], []), "reachable"),
        (roadmap([node("a", "root"), node("b")], [edge("e", "a", "missing")]), "unknown node"),
    ],
)
def test_invalid_graphs_are_rejected(graph: Roadmap, issue: str) -> None:
    with pytest.raises(RoadmapValidationError) as caught:
        validate_roadmap_graph(graph)
    assert issue in str(caught.value).lower()


def test_depth_and_branch_caps() -> None:
    deep_nodes = [node("n0", "root"), *[node(f"n{i}") for i in range(1, 14)]]
    deep_edges = [edge(f"e{i}", f"n{i}", f"n{i + 1}") for i in range(13)]
    with pytest.raises(RoadmapValidationError, match="maximum depth"):
        validate_roadmap_graph(roadmap(deep_nodes, deep_edges))

    wide_nodes = [node("root", "root"), *[node(f"child{i}") for i in range(9)]]
    wide_edges = [edge(f"e{i}", "root", f"child{i}") for i in range(9)]
    with pytest.raises(RoadmapValidationError, match="branch count"):
        validate_roadmap_graph(roadmap(wide_nodes, wide_edges))


def test_unknown_source_reference_is_rejected() -> None:
    graph = roadmap([{**node("root", "root"), "sourceReferences": [{"documentId": "unknown"}]}], [])
    with pytest.raises(RoadmapValidationError, match="unknown document"):
        validate_roadmap_graph(graph, known_document_ids={"known"})


def test_duplicate_edges_and_root_prerequisites_are_rejected() -> None:
    graph = roadmap(
        [node("root", "root"), node("topic")],
        [edge("same", "root", "topic"), edge("same", "root", "topic"), edge("back", "topic", "root")],
    )
    with pytest.raises(RoadmapValidationError) as caught:
        validate_roadmap_graph(graph)
    message = str(caught.value)
    assert "Duplicate edge ID" in message
    assert "Duplicate edge:" in message
    assert "cannot have prerequisites" in message
