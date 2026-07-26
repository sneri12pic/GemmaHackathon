import { z } from "zod";

const identifierSchema = z.string().trim().min(1).max(128);
const titleSchema = z.string().trim().min(1).max(200);
const optionalDescriptionSchema = z.string().trim().min(1).max(2_000).optional();

export const ROADMAP_SCHEMA_LIMITS = {
  maxNodes: 100,
  maxEdges: 300,
  maxLearningObjectivesPerNode: 20,
  maxSourceReferencesPerNode: 50
} as const;

export const sourceReferenceSchema = z.object({
  documentId: identifierSchema,
  chunkId: identifierSchema.optional(),
  pageNumber: z.number().int().positive().optional(),
  sectionTitle: z.string().trim().min(1).max(300).optional()
});

export const roadmapNodeSchema = z.object({
  id: identifierSchema,
  title: titleSchema,
  description: optionalDescriptionSchema,
  type: z.enum(["root", "topic", "task", "milestone"]),
  status: z.enum(["locked", "available", "active", "completed"]),
  difficulty: z.number().int().min(1).max(5).optional(),
  estimatedMinutes: z.number().int().nonnegative().optional(),
  learningObjectives: z
    .array(z.string().trim().min(1).max(500))
    .max(ROADMAP_SCHEMA_LIMITS.maxLearningObjectivesPerNode)
    .optional(),
  sourceReferences: z.array(sourceReferenceSchema).max(ROADMAP_SCHEMA_LIMITS.maxSourceReferencesPerNode).optional()
});

export const roadmapEdgeSchema = z.object({
  id: identifierSchema,
  sourceNodeId: identifierSchema,
  targetNodeId: identifierSchema,
  relationship: z.literal("prerequisite")
});

export const roadmapSchema = z.object({
  id: identifierSchema,
  userId: identifierSchema,
  documentId: identifierSchema.optional(),
  title: titleSchema,
  description: optionalDescriptionSchema,
  creationMode: z.enum(["manual", "generated"]),
  schemaVersion: z.number().int().positive(),
  nodes: z.array(roadmapNodeSchema).min(1).max(ROADMAP_SCHEMA_LIMITS.maxNodes),
  edges: z.array(roadmapEdgeSchema).max(ROADMAP_SCHEMA_LIMITS.maxEdges)
});

export type SourceReference = z.infer<typeof sourceReferenceSchema>;
export type RoadmapNode = z.infer<typeof roadmapNodeSchema>;
export type RoadmapEdge = z.infer<typeof roadmapEdgeSchema>;
export type Roadmap = z.infer<typeof roadmapSchema>;

export const DEFAULT_ROADMAP_GRAPH_LIMITS = {
  maxDepth: 12,
  maxBranchCount: 8
} as const;

export type RoadmapGraphValidationOptions = {
  maxDepth?: number;
  maxBranchCount?: number;
  /** Known documents for validating generated source traceability. */
  knownDocumentIds?: Iterable<string>;
  /** Known chunk IDs keyed by document ID. Omit a document to skip chunk validation for it. */
  knownChunkIdsByDocument?: ReadonlyMap<string, ReadonlySet<string>> | Readonly<Record<string, readonly string[]>>;
};

function chunkIdsForDocument(
  registry: RoadmapGraphValidationOptions["knownChunkIdsByDocument"],
  documentId: string
): ReadonlySet<string> | undefined {
  if (!registry) return undefined;
  if (typeof (registry as ReadonlyMap<string, ReadonlySet<string>>).get === "function") {
    return (registry as ReadonlyMap<string, ReadonlySet<string>>).get(documentId);
  }
  const chunkIds = (registry as Readonly<Record<string, readonly string[]>>)[documentId];
  return chunkIds ? new Set(chunkIds) : undefined;
}

/**
 * Validate semantic graph invariants that cannot be expressed by the Zod schema.
 * Call `roadmapSchema.parse` first for untrusted JSON, then call this function
 * before rendering or persistence.
 */
export function validateRoadmapGraph(
  roadmap: Roadmap,
  options: RoadmapGraphValidationOptions = {}
): string[] {
  const issues = new Set<string>();
  const maxDepth = options.maxDepth ?? DEFAULT_ROADMAP_GRAPH_LIMITS.maxDepth;
  const maxBranchCount = options.maxBranchCount ?? DEFAULT_ROADMAP_GRAPH_LIMITS.maxBranchCount;

  if (!Number.isInteger(maxDepth) || maxDepth < 0) {
    throw new RangeError("maxDepth must be a non-negative integer.");
  }
  if (!Number.isInteger(maxBranchCount) || maxBranchCount < 1) {
    throw new RangeError("maxBranchCount must be a positive integer.");
  }

  const nodeIds = new Set<string>();
  const rootIds = new Set<string>();
  const children = new Map<string, Set<string>>();
  const indegree = new Map<string, number>();

  for (const node of roadmap.nodes) {
    if (nodeIds.has(node.id)) issues.add(`Duplicate node ID: ${node.id}.`);
    nodeIds.add(node.id);
    if (node.type === "root") rootIds.add(node.id);
    if (!children.has(node.id)) children.set(node.id, new Set());
    if (!indegree.has(node.id)) indegree.set(node.id, 0);
  }

  if (rootIds.size === 0) issues.add("At least one root node is required.");

  const edgeIds = new Set<string>();
  const edgeKeys = new Set<string>();
  for (const edge of roadmap.edges) {
    const edgeKey = `${edge.sourceNodeId}->${edge.targetNodeId}`;
    if (edgeIds.has(edge.id)) issues.add(`Duplicate edge ID: ${edge.id}.`);
    if (edgeKeys.has(edgeKey)) issues.add(`Duplicate edge: ${edgeKey}.`);
    edgeIds.add(edge.id);
    edgeKeys.add(edgeKey);

    const sourceExists = nodeIds.has(edge.sourceNodeId);
    const targetExists = nodeIds.has(edge.targetNodeId);
    if (!sourceExists || !targetExists) {
      issues.add(`Edge ${edge.id} references an unknown node.`);
      continue;
    }
    if (edge.sourceNodeId === edge.targetNodeId) {
      issues.add(`Self-referencing edge: ${edgeKey}.`);
    }

    // Duplicate edges are reported above and counted only once for graph limits.
    const targets = children.get(edge.sourceNodeId)!;
    if (!targets.has(edge.targetNodeId)) {
      targets.add(edge.targetNodeId);
      indegree.set(edge.targetNodeId, (indegree.get(edge.targetNodeId) ?? 0) + 1);
    }
  }

  for (const rootId of rootIds) {
    if ((indegree.get(rootId) ?? 0) > 0) {
      issues.add(`Root node ${rootId} must not have prerequisites.`);
    }
  }

  for (const [nodeId, targets] of children) {
    if (targets.size > maxBranchCount) {
      issues.add(`Node ${nodeId} exceeds the maximum branch count of ${maxBranchCount}.`);
    }
  }

  let cycleFound = false;
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (nodeId: string): void => {
    if (visiting.has(nodeId)) {
      cycleFound = true;
      return;
    }
    if (visited.has(nodeId)) return;
    visiting.add(nodeId);
    for (const childId of children.get(nodeId) ?? []) visit(childId);
    visiting.delete(nodeId);
    visited.add(nodeId);
  };
  for (const nodeId of nodeIds) visit(nodeId);
  if (cycleFound) issues.add("Roadmap must not contain a directed cycle.");

  const reachable = new Set<string>();
  const queue = [...rootIds];
  for (const rootId of rootIds) reachable.add(rootId);
  while (queue.length > 0) {
    const nodeId = queue.shift()!;
    for (const childId of children.get(nodeId) ?? []) {
      if (reachable.has(childId)) continue;
      reachable.add(childId);
      queue.push(childId);
    }
  }
  for (const node of roadmap.nodes) {
    if (node.type !== "root" && !reachable.has(node.id)) {
      issues.add(`Node ${node.id} is not reachable from a root node.`);
    }
  }

  // Longest root-to-node path in edges. A cycle is already an error, so depth is
  // evaluated only for DAGs to avoid producing misleading secondary failures.
  if (!cycleFound) {
    const remainingIndegree = new Map(indegree);
    const topologicalQueue = [...nodeIds].filter((id) => (remainingIndegree.get(id) ?? 0) === 0);
    const depth = new Map<string, number>([...rootIds].map((id) => [id, 0]));
    while (topologicalQueue.length > 0) {
      const nodeId = topologicalQueue.shift()!;
      for (const childId of children.get(nodeId) ?? []) {
        const candidateDepth = (depth.get(nodeId) ?? -1) + 1;
        if (candidateDepth > (depth.get(childId) ?? -1)) depth.set(childId, candidateDepth);
        const nextIndegree = (remainingIndegree.get(childId) ?? 0) - 1;
        remainingIndegree.set(childId, nextIndegree);
        if (nextIndegree === 0) topologicalQueue.push(childId);
      }
    }
    for (const [nodeId, nodeDepth] of depth) {
      if (nodeDepth > maxDepth) {
        issues.add(`Node ${nodeId} exceeds the maximum roadmap depth of ${maxDepth}.`);
      }
    }
  }

  const knownDocumentIds = options.knownDocumentIds ? new Set(options.knownDocumentIds) : undefined;
  for (const node of roadmap.nodes) {
    for (const reference of node.sourceReferences ?? []) {
      if (roadmap.documentId && reference.documentId !== roadmap.documentId) {
        issues.add(
          `Source reference ${reference.documentId} on node ${node.id} does not match roadmap document ${roadmap.documentId}.`
        );
      }
      if (knownDocumentIds && !knownDocumentIds.has(reference.documentId)) {
        issues.add(`Node ${node.id} references unknown document ${reference.documentId}.`);
        continue;
      }
      const knownChunkIds = chunkIdsForDocument(options.knownChunkIdsByDocument, reference.documentId);
      if (reference.chunkId && knownChunkIds && !knownChunkIds.has(reference.chunkId)) {
        issues.add(
          `Node ${node.id} references unknown chunk ${reference.chunkId} in document ${reference.documentId}.`
        );
      }
    }
  }

  return [...issues];
}
