import { z } from "zod";

export const roadmapNodeSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  description: z.string().optional(),
  type: z.enum(["root", "topic", "task", "milestone"]),
  status: z.enum(["locked", "available", "active", "completed"]),
  difficulty: z.number().int().min(1).max(5).optional(),
  estimatedMinutes: z.number().int().nonnegative().optional(),
  learningObjectives: z.array(z.string().min(1)).optional(),
  sourceReferences: z.array(z.object({ documentId: z.string().min(1), chunkId: z.string().optional(), pageNumber: z.number().int().positive().optional(), sectionTitle: z.string().optional() })).optional()
});

export const roadmapEdgeSchema = z.object({ id: z.string().min(1), sourceNodeId: z.string().min(1), targetNodeId: z.string().min(1), relationship: z.literal("prerequisite") });

export const roadmapSchema = z.object({
  id: z.string().min(1), userId: z.string().min(1), documentId: z.string().min(1).optional(), title: z.string().trim().min(1), description: z.string().optional(), creationMode: z.enum(["manual", "generated"]), schemaVersion: z.number().int().positive(), nodes: z.array(roadmapNodeSchema).min(1), edges: z.array(roadmapEdgeSchema)
});

export type Roadmap = z.infer<typeof roadmapSchema>;

export function validateRoadmapGraph(roadmap: Roadmap): string[] {
  const issues: string[] = [];
  const nodeIds = new Set(roadmap.nodes.map((node) => node.id));
  const edgeIds = new Set<string>();
  const edgeKeys = new Set<string>();
  const children = new Map<string, string[]>();
  for (const node of roadmap.nodes) children.set(node.id, []);
  if (nodeIds.size !== roadmap.nodes.length) issues.push("Node IDs must be unique.");
  if (!roadmap.nodes.some((node) => node.type === "root")) issues.push("At least one root node is required.");
  for (const edge of roadmap.edges) {
    const key = `${edge.sourceNodeId}->${edge.targetNodeId}`;
    if (edgeIds.has(edge.id)) issues.push(`Duplicate edge ID: ${edge.id}.`);
    if (edgeKeys.has(key)) issues.push(`Duplicate edge: ${key}.`);
    if (!nodeIds.has(edge.sourceNodeId) || !nodeIds.has(edge.targetNodeId)) issues.push(`Edge ${edge.id} references an unknown node.`);
    edgeIds.add(edge.id); edgeKeys.add(key); children.get(edge.sourceNodeId)?.push(edge.targetNodeId);
  }
  const visiting = new Set<string>(); const visited = new Set<string>();
  const visit = (nodeId: string) => {
    if (visiting.has(nodeId)) { issues.push("Roadmap must not contain a directed cycle."); return; }
    if (visited.has(nodeId)) return;
    visiting.add(nodeId); children.get(nodeId)?.forEach(visit); visiting.delete(nodeId); visited.add(nodeId);
  };
  roadmap.nodes.forEach((node) => visit(node.id));
  return issues;
}
