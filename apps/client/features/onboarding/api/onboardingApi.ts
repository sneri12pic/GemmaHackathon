import type { DocumentPickerAsset } from "expo-document-picker";
import { roadmapSchema, validateRoadmapGraph, type Roadmap } from "@gemma/contracts";
import type { OnboardingDraft, UploadedDocument } from "../models/onboarding";

export const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export class ApiError extends Error {
  constructor(message: string, readonly code?: string, readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

type Session = { id: string };
export type GenerationStatus = "queued" | "processing" | "completed" | "failed";
export type RoadmapGeneration = {
  id: string;
  status: GenerationStatus;
  roadmap_id?: string | null;
  error_code?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type { Roadmap };

type ErrorEnvelope = {
  error?: { code?: string; message?: string; details?: unknown };
  detail?: string | { message?: string; code?: string };
  message?: string;
  code?: string;
};

async function parseError(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => null) as ErrorEnvelope | null;
  const detail = body?.detail;
  const message = body?.error?.message ?? (typeof detail === "string" ? detail : detail?.message) ?? body?.message;
  const code = body?.error?.code ?? (typeof detail === "object" ? detail?.code : body?.code);
  return new ApiError(message ?? "Something went wrong. Please try again.", code, response.status);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    });
  } catch {
    throw new ApiError("We could not reach Study Room. Check your connection and try again.", "network_error");
  }
  if (!response.ok) throw await parseError(response);
  return response.json() as Promise<T>;
}

function sourceFromDraft(draft: OnboardingDraft) {
  switch (draft.sourceKind) {
    case "topic": return { kind: "topic" as const, topic: draft.topic.trim() };
    case "notes": return { kind: "notes" as const, text: draft.notes.trim() };
    case "document": return { kind: "document" as const, document_id: draft.uploadedSource?.id };
    case "video": return draft.videoMode === "upload"
      ? { kind: "video" as const, document_id: draft.uploadedSource?.id }
      : { kind: "video" as const, video_url: draft.videoUrl.trim() };
  }
}

export async function beginRoadmapGeneration(draft: OnboardingDraft): Promise<{ sessionId: string; generation: RoadmapGeneration }> {
  const session = await request<Session>("/onboarding-sessions", {
    method: "POST",
    body: JSON.stringify({ display_name: draft.displayName.trim() }),
  });
  await request(`/onboarding-sessions/${session.id}/source`, {
    method: "PUT",
    body: JSON.stringify({ source: sourceFromDraft(draft) }),
  });
  await request(`/onboarding-sessions/${session.id}/preferences`, {
    method: "PUT",
    body: JSON.stringify({ preferences: { styles: draft.learningStyles, difficulty: draft.difficulty } }),
  });
  const generation = await request<RoadmapGeneration>(`/onboarding-sessions/${session.id}/roadmap-generations`, { method: "POST" });
  return { sessionId: session.id, generation };
}

export function retryRoadmapGeneration(sessionId: string) {
  return request<RoadmapGeneration>(`/onboarding-sessions/${sessionId}/roadmap-generations`, { method: "POST" });
}

export function getRoadmapGeneration(generationId: string) {
  return request<RoadmapGeneration>(`/roadmap-generations/${generationId}`);
}

export function shouldPollGeneration(status: GenerationStatus | undefined) {
  return status === "queued" || status === "processing";
}

export function completedRoadmapId(generation: RoadmapGeneration | undefined) {
  return generation?.status === "completed" ? generation.roadmap_id ?? null : null;
}

export async function getRoadmap(roadmapId: string): Promise<Roadmap> {
  const payload = await request<unknown>(`/roadmaps/${roadmapId}`);
  const parsed = roadmapSchema.safeParse(payload);
  if (!parsed.success) throw new ApiError("The saved Tree did not match the roadmap contract.", "invalid_roadmap");
  const graphIssues = validateRoadmapGraph(parsed.data);
  if (graphIssues.length) throw new ApiError("The saved Tree failed graph validation.", "invalid_roadmap_graph");
  return parsed.data;
}

export function uploadDocument(asset: DocumentPickerAsset, onProgress: (progress: number) => void): Promise<UploadedDocument> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    if (asset.file) {
      form.append("file", asset.file);
    } else {
      form.append("file", { uri: asset.uri, name: asset.name, type: asset.mimeType ?? "application/octet-stream" } as unknown as Blob);
    }
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${apiBaseUrl}/documents`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new ApiError("The upload was interrupted. Check your connection and try again.", "upload_failed"));
    xhr.onload = () => {
      let body: (Record<string, unknown> & ErrorEnvelope) | null = null;
      try { body = JSON.parse(xhr.responseText) as Record<string, unknown> & ErrorEnvelope; } catch { /* handled below */ }
      if (xhr.status < 200 || xhr.status >= 300 || !body) {
        const detail = body?.detail;
        const message = body?.error?.message ?? (typeof detail === "string" ? detail : "We could not upload that file. Check its type and size.");
        const code = body?.error?.code ?? (typeof body?.code === "string" ? body.code : "upload_failed");
        reject(new ApiError(message, code, xhr.status));
        return;
      }
      onProgress(100);
      resolve({
        id: String(body.id),
        fileName: String(body.file_name ?? asset.name),
        mediaType: String(body.media_type ?? asset.mimeType ?? "application/octet-stream"),
        byteSize: Number(body.byte_size ?? asset.size ?? 0),
        ingestionStatus: String(body.ingestion_status ?? "uploaded"),
      });
    };
    xhr.send(form);
  });
}
