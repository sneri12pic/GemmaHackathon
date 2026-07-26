import { describe, expect, it } from "vitest";
import { roadmapSchema, validateRoadmapGraph, type Roadmap } from "./roadmap";

const baseRoadmap: Roadmap = {
  id: "roadmap-1",
  userId: "user-1",
  documentId: "document-1",
  title: "Graph theory",
  creationMode: "generated",
  schemaVersion: 1,
  nodes: [
    { id: "basics", title: "Graph basics", type: "root", status: "available" },
    {
      id: "paths",
      title: "Paths",
      type: "topic",
      status: "locked",
      sourceReferences: [{ documentId: "document-1", chunkId: "chunk-1", pageNumber: 2 }]
    }
  ],
  edges: [
    { id: "edge-1", sourceNodeId: "basics", targetNodeId: "paths", relationship: "prerequisite" }
  ]
};

const withEdges = (edges: Roadmap["edges"]): Roadmap => ({ ...baseRoadmap, edges });

describe("roadmapSchema", () => {
  it("accepts a complete canonical roadmap", () => {
    expect(roadmapSchema.parse(baseRoadmap)).toEqual(baseRoadmap);
  });

  it.each([
    ["blank title", { ...baseRoadmap, title: "   " }],
    ["invalid difficulty", { ...baseRoadmap, nodes: [{ ...baseRoadmap.nodes[0], difficulty: 6 }] }],
    ["negative estimate", { ...baseRoadmap, nodes: [{ ...baseRoadmap.nodes[0], estimatedMinutes: -1 }] }],
    [
      "blank source document ID",
      {
        ...baseRoadmap,
        nodes: [{ ...baseRoadmap.nodes[0], sourceReferences: [{ documentId: "" }] }]
      }
    ]
  ])("rejects %s", (_name, candidate) => {
    expect(roadmapSchema.safeParse(candidate).success).toBe(false);
  });
});

describe("validateRoadmapGraph", () => {
  it("accepts a prerequisite DAG with known source references", () => {
    expect(
      validateRoadmapGraph(baseRoadmap, {
        knownDocumentIds: ["document-1"],
        knownChunkIdsByDocument: { "document-1": ["chunk-1"] }
      })
    ).toEqual([]);
  });

  it("rejects duplicate node and edge IDs and duplicate relationships", () => {
    const invalid: Roadmap = {
      ...baseRoadmap,
      nodes: [...baseRoadmap.nodes, { ...baseRoadmap.nodes[1] }],
      edges: [
        ...baseRoadmap.edges,
        { ...baseRoadmap.edges[0] },
        { ...baseRoadmap.edges[0], id: "edge-2" }
      ]
    };
    expect(validateRoadmapGraph(invalid)).toEqual(
      expect.arrayContaining([
        "Duplicate node ID: paths.",
        "Duplicate edge ID: edge-1.",
        "Duplicate edge: basics->paths."
      ])
    );
  });

  it("rejects unknown endpoints and self-referencing edges", () => {
    const invalid = withEdges([
      { id: "unknown", sourceNodeId: "basics", targetNodeId: "missing", relationship: "prerequisite" },
      { id: "self", sourceNodeId: "paths", targetNodeId: "paths", relationship: "prerequisite" }
    ]);
    expect(validateRoadmapGraph(invalid)).toEqual(
      expect.arrayContaining([
        "Edge unknown references an unknown node.",
        "Self-referencing edge: paths->paths.",
        "Roadmap must not contain a directed cycle."
      ])
    );
  });

  it("rejects a directed cycle", () => {
    const cyclic = withEdges([
      ...baseRoadmap.edges,
      { id: "edge-2", sourceNodeId: "paths", targetNodeId: "basics", relationship: "prerequisite" }
    ]);
    expect(validateRoadmapGraph(cyclic)).toEqual(
      expect.arrayContaining([
        "Root node basics must not have prerequisites.",
        "Roadmap must not contain a directed cycle."
      ])
    );
  });

  it("rejects roadmaps without a declared root and disconnected non-root nodes", () => {
    const invalid: Roadmap = {
      ...baseRoadmap,
      nodes: baseRoadmap.nodes.map((node) => ({ ...node, type: "topic" as const })),
      edges: []
    };
    expect(validateRoadmapGraph(invalid)).toEqual(
      expect.arrayContaining([
        "At least one root node is required.",
        "Node basics is not reachable from a root node.",
        "Node paths is not reachable from a root node."
      ])
    );
  });

  it("rejects non-root nodes disconnected from all declared roots", () => {
    const disconnected: Roadmap = { ...baseRoadmap, edges: [] };
    expect(validateRoadmapGraph(disconnected)).toContain("Node paths is not reachable from a root node.");
  });

  it("enforces configurable branch and depth limits", () => {
    const limited: Roadmap = {
      ...baseRoadmap,
      nodes: [
        { id: "root", title: "Root", type: "root", status: "available" },
        { id: "a", title: "A", type: "topic", status: "locked" },
        { id: "b", title: "B", type: "topic", status: "locked" },
        { id: "deep", title: "Deep", type: "topic", status: "locked" }
      ],
      edges: [
        { id: "r-a", sourceNodeId: "root", targetNodeId: "a", relationship: "prerequisite" },
        { id: "r-b", sourceNodeId: "root", targetNodeId: "b", relationship: "prerequisite" },
        { id: "a-d", sourceNodeId: "a", targetNodeId: "deep", relationship: "prerequisite" }
      ]
    };
    expect(validateRoadmapGraph(limited, { maxBranchCount: 1, maxDepth: 1 })).toEqual(
      expect.arrayContaining([
        "Node root exceeds the maximum branch count of 1.",
        "Node deep exceeds the maximum roadmap depth of 1."
      ])
    );
  });

  it("validates document and chunk traceability", () => {
    expect(
      validateRoadmapGraph(baseRoadmap, {
        knownDocumentIds: ["different-document"],
        knownChunkIdsByDocument: { "document-1": ["different-chunk"] }
      })
    ).toContain("Node paths references unknown document document-1.");

    expect(
      validateRoadmapGraph(baseRoadmap, {
        knownDocumentIds: ["document-1"],
        knownChunkIdsByDocument: { "document-1": ["different-chunk"] }
      })
    ).toContain("Node paths references unknown chunk chunk-1 in document document-1.");
  });

  it("rejects source references that do not match the roadmap document", () => {
    const invalid: Roadmap = {
      ...baseRoadmap,
      nodes: [
        baseRoadmap.nodes[0],
        { ...baseRoadmap.nodes[1], sourceReferences: [{ documentId: "document-2" }] }
      ]
    };
    expect(validateRoadmapGraph(invalid)).toContain(
      "Source reference document-2 on node paths does not match roadmap document document-1."
    );
  });

  it("rejects invalid graph-limit configuration", () => {
    expect(() => validateRoadmapGraph(baseRoadmap, { maxDepth: -1 })).toThrow(RangeError);
    expect(() => validateRoadmapGraph(baseRoadmap, { maxBranchCount: 0 })).toThrow(RangeError);
  });
});
