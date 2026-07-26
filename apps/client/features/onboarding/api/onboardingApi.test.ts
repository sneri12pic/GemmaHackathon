import { afterEach, describe, expect, it, vi } from "vitest";
import type { DocumentPickerAsset } from "expo-document-picker";
import { beginRoadmapGeneration, completedRoadmapId, getRoadmap, shouldPollGeneration, uploadDocument } from "./onboardingApi";
import { initialOnboardingDraft, type OnboardingDraft } from "../models/onboarding";

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json" },
});

const completeDraft = (patch: Partial<OnboardingDraft> = {}): OnboardingDraft => ({
  ...initialOnboardingDraft,
  displayName: "Ari",
  topic: "Graph theory",
  learningStyles: ["analogies", "practice"],
  difficulty: 4,
  ...patch,
});

afterEach(() => vi.unstubAllGlobals());

describe("onboarding REST client", () => {
  it("creates, configures, and starts a session with the expected payloads", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: "session-1" }, 201))
      .mockResolvedValueOnce(jsonResponse({ id: "session-1" }))
      .mockResolvedValueOnce(jsonResponse({ id: "session-1" }))
      .mockResolvedValueOnce(jsonResponse({ id: "generation-1", status: "queued" }, 202));
    vi.stubGlobal("fetch", fetchMock);

    const result = await beginRoadmapGeneration(completeDraft());

    expect(result).toEqual({ sessionId: "session-1", generation: { id: "generation-1", status: "queued" } });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ display_name: "Ari" });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ source: { kind: "topic", topic: "Graph theory" } });
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ preferences: { styles: ["analogies", "practice"], difficulty: 4 } });
  });

  it("uses uploaded document IDs and never asks for a manually entered ID", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: "session-2" }, 201))
      .mockResolvedValueOnce(jsonResponse({ id: "session-2" }))
      .mockResolvedValueOnce(jsonResponse({ id: "session-2" }))
      .mockResolvedValueOnce(jsonResponse({ id: "generation-2", status: "queued" }, 202));
    vi.stubGlobal("fetch", fetchMock);
    await beginRoadmapGeneration(completeDraft({
      sourceKind: "document",
      uploadedSource: { id: "doc-7", fileName: "lecture.pdf", mediaType: "application/pdf", byteSize: 900, ingestionStatus: "ready" },
    }));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ source: { kind: "document", document_id: "doc-7" } });
  });

  it("surfaces the stable structured API error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: "invalid_source", message: "That source is unavailable." } }, 422)));
    await expect(beginRoadmapGeneration(completeDraft())).rejects.toMatchObject({
      name: "ApiError",
      code: "invalid_source",
      message: "That source is unavailable.",
      status: 422,
    });
  });

  it("turns connection failures into a calm retryable error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(beginRoadmapGeneration(completeDraft())).rejects.toMatchObject({
      code: "network_error",
      message: expect.stringMatching(/check your connection/i),
    });
  });

  it("parses and graph-validates a saved roadmap before returning it", async () => {
    const validRoadmap = {
      id: "roadmap-1",
      userId: "guest",
      title: "Graph Theory",
      creationMode: "generated",
      schemaVersion: 1,
      nodes: [
        { id: "root", title: "Foundations", type: "root", status: "available" },
        { id: "paths", title: "Paths", type: "topic", status: "locked" },
      ],
      edges: [{ id: "edge-1", sourceNodeId: "root", targetNodeId: "paths", relationship: "prerequisite" }],
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(validRoadmap)));
    await expect(getRoadmap("roadmap-1")).resolves.toEqual(validRoadmap);
  });

  it("rejects a structurally valid but cyclic roadmap", async () => {
    const cyclicRoadmap = {
      id: "roadmap-2",
      userId: "guest",
      title: "Unsafe Tree",
      creationMode: "generated",
      schemaVersion: 1,
      nodes: [
        { id: "root", title: "Root", type: "root", status: "available" },
        { id: "child", title: "Child", type: "topic", status: "locked" },
      ],
      edges: [
        { id: "edge-1", sourceNodeId: "root", targetNodeId: "child", relationship: "prerequisite" },
        { id: "edge-2", sourceNodeId: "child", targetNodeId: "root", relationship: "prerequisite" },
      ],
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(cyclicRoadmap)));
    await expect(getRoadmap("roadmap-2")).rejects.toMatchObject({ code: "invalid_roadmap_graph" });
  });

  it("polls only active jobs and exposes a roadmap only after completion", () => {
    expect(shouldPollGeneration("queued")).toBe(true);
    expect(shouldPollGeneration("processing")).toBe(true);
    expect(shouldPollGeneration("failed")).toBe(false);
    expect(shouldPollGeneration("completed")).toBe(false);
    expect(completedRoadmapId({ id: "job-1", status: "processing", roadmap_id: "too-early" })).toBeNull();
    expect(completedRoadmapId({ id: "job-1", status: "completed", roadmap_id: "roadmap-1" })).toBe("roadmap-1");
  });
});

describe("document upload", () => {
  const asset = {
    uri: "blob:test",
    name: "lesson.pdf",
    mimeType: "application/pdf",
    size: 3,
    file: new Blob(["pdf"], { type: "application/pdf" }),
  } as unknown as DocumentPickerAsset;

  it("reports progress and normalises uploaded metadata", async () => {
    installFakeXhr([{ status: 201, body: { id: "doc-1", file_name: "lesson.pdf", media_type: "application/pdf", byte_size: 3, ingestion_status: "ready" } }]);
    const progress: number[] = [];
    await expect(uploadDocument(asset, (value) => progress.push(value))).resolves.toMatchObject({ id: "doc-1", fileName: "lesson.pdf", ingestionStatus: "ready" });
    expect(progress).toEqual([50, 100]);
  });

  it("surfaces an upload failure and succeeds when the same asset is retried", async () => {
    installFakeXhr([
      { status: 413, body: { error: { code: "file_too_large", message: "That file is too large." } } },
      { status: 201, body: { id: "doc-2", file_name: "lesson.pdf", media_type: "application/pdf", byte_size: 3, ingestion_status: "ready" } },
    ]);
    await expect(uploadDocument(asset, () => undefined)).rejects.toMatchObject({ code: "file_too_large", message: "That file is too large." });
    await expect(uploadDocument(asset, () => undefined)).resolves.toMatchObject({ id: "doc-2" });
  });
});

type FakeReply = { status: number; body: unknown };

function installFakeXhr(replies: FakeReply[]) {
  class FakeXMLHttpRequest {
    status = 0;
    responseText = "";
    upload: { onprogress: ((event: ProgressEvent) => void) | null } = { onprogress: null };
    onerror: (() => void) | null = null;
    onload: (() => void) | null = null;
    open() { /* no-op */ }
    setRequestHeader() { /* no-op */ }
    send() {
      this.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 } as ProgressEvent);
      const reply = replies.shift();
      if (!reply) return this.onerror?.();
      this.status = reply.status;
      this.responseText = JSON.stringify(reply.body);
      this.onload?.();
    }
  }
  vi.stubGlobal("XMLHttpRequest", FakeXMLHttpRequest);
}
