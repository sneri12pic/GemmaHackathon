import { describe, expect, it } from "vitest";
import { validateRoadmapGraph, type Roadmap } from "./roadmap";

const baseRoadmap: Roadmap = {
  id: "roadmap-1", userId: "user-1", title: "Graph theory", creationMode: "manual", schemaVersion: 1,
  nodes: [
    { id: "basics", title: "Graph basics", type: "root", status: "available" },
    { id: "paths", title: "Paths", type: "topic", status: "locked" }
  ],
  edges: [{ id: "edge-1", sourceNodeId: "basics", targetNodeId: "paths", relationship: "prerequisite" }]
};

describe("validateRoadmapGraph", () => {
  it("accepts a prerequisite DAG", () => expect(validateRoadmapGraph(baseRoadmap)).toEqual([]));
  it("rejects a cycle", () => {
    const cyclic = { ...baseRoadmap, edges: [...baseRoadmap.edges, { id: "edge-2", sourceNodeId: "paths", targetNodeId: "basics", relationship: "prerequisite" as const }] };
    expect(validateRoadmapGraph(cyclic)).toContain("Roadmap must not contain a directed cycle.");
  });
});
