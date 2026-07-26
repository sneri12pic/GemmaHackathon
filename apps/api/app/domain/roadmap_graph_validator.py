from collections import defaultdict, deque

from app.schemas.roadmap import Roadmap


class RoadmapValidationError(ValueError):
    def __init__(self, issues: list[str]) -> None:
        super().__init__("Invalid roadmap graph: " + "; ".join(issues))
        self.issues = issues


def validate_roadmap_graph(
    roadmap: Roadmap,
    known_document_ids: set[str] | None = None,
    max_depth: int = 12,
    max_branch_count: int = 8,
) -> None:
    issues: list[str] = []
    node_ids = [node.id for node in roadmap.nodes]
    node_id_set = set(node_ids)
    if len(node_ids) != len(node_id_set):
        issues.append("Node IDs must be unique.")

    edge_ids: set[str] = set()
    edge_pairs: set[tuple[str, str]] = set()
    children: dict[str, list[str]] = defaultdict(list)
    incoming: dict[str, int] = {node_id: 0 for node_id in node_id_set}
    for edge in roadmap.edges:
        if edge.id in edge_ids:
            issues.append(f"Duplicate edge ID: {edge.id}.")
        edge_ids.add(edge.id)
        pair = (edge.source_node_id, edge.target_node_id)
        if pair in edge_pairs:
            issues.append(f"Duplicate edge: {pair[0]}->{pair[1]}.")
        edge_pairs.add(pair)
        if edge.source_node_id not in node_id_set or edge.target_node_id not in node_id_set:
            issues.append(f"Edge {edge.id} references an unknown node.")
            continue
        children[edge.source_node_id].append(edge.target_node_id)
        incoming[edge.target_node_id] += 1

    roots = [node.id for node in roadmap.nodes if node.type == "root"]
    if not roots:
        issues.append("At least one root node is required.")
    for root_id in roots:
        if incoming.get(root_id, 0) > 0:
            issues.append(f"Root node {root_id} cannot have prerequisites.")

    indegree = incoming.copy()
    queue = deque(node_id for node_id, degree in indegree.items() if degree == 0)
    visited_count = 0
    while queue:
        node_id = queue.popleft()
        visited_count += 1
        for child in children[node_id]:
            indegree[child] -= 1
            if indegree[child] == 0:
                queue.append(child)
    if visited_count != len(node_id_set):
        issues.append("Roadmap must not contain a directed cycle.")

    for node_id, targets in children.items():
        if len(set(targets)) > max_branch_count:
            issues.append(f"Node {node_id} exceeds the maximum branch count of {max_branch_count}.")

    reachable = set(roots)
    queue = deque(roots)
    while queue:
        for child in children[queue.popleft()]:
            if child not in reachable:
                reachable.add(child)
                queue.append(child)
    unreachable = sorted(node_id_set - reachable)
    if unreachable:
        issues.append("Every non-root node must be reachable; unreachable: " + ", ".join(unreachable) + ".")

    if visited_count == len(node_id_set):
        depths: dict[str, int] = {root_id: 0 for root_id in roots}
        indegree = incoming.copy()
        queue = deque(node_id for node_id, degree in indegree.items() if degree == 0)
        while queue:
            node_id = queue.popleft()
            for child in children[node_id]:
                depths[child] = max(depths.get(child, 0), depths.get(node_id, 0) + 1)
                indegree[child] -= 1
                if indegree[child] == 0:
                    queue.append(child)
        if depths and max(depths.values()) > max_depth:
            issues.append(f"Roadmap exceeds the maximum depth of {max_depth} edges.")

    if known_document_ids is not None:
        for node in roadmap.nodes:
            for reference in node.source_references or []:
                if reference.document_id not in known_document_ids:
                    issues.append(f"Node {node.id} references unknown document {reference.document_id}.")

    if issues:
        raise RoadmapValidationError(issues)
