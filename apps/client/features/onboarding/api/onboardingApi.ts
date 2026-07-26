import type { OnboardingDraft } from "../models/onboarding";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
type Session = { id: string };
export type RoadmapGeneration = { id: string; roadmap_id: string; status: "queued" };

function sourceFromDraft(draft: OnboardingDraft) {
  switch (draft.sourceKind) {
    case "topic": return { kind: "topic" as const, topic: draft.sourceValue.trim() };
    case "notes": return { kind: "notes" as const, text: draft.sourceValue.trim() };
    case "document": return { kind: "document" as const, document_id: draft.sourceValue.trim() };
    case "video": return { kind: "video" as const, video_url: draft.sourceValue.trim() };
  }
}

async function request<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers: { Accept: "application/json", "Content-Type": "application/json", ...options.headers } });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null;
    throw new Error(body?.detail ?? "We could not save your onboarding choices. Please try again.");
  }
  return response.json() as Promise<T>;
}

export async function createRoadmapFromOnboarding(draft: OnboardingDraft): Promise<RoadmapGeneration> {
  const session = await request<Session>("/onboarding-sessions", { method: "POST", body: JSON.stringify({ display_name: draft.displayName.trim() }) });
  await request(`/onboarding-sessions/${session.id}/source`, { method: "PUT", body: JSON.stringify({ source: sourceFromDraft(draft) }) });
  await request(`/onboarding-sessions/${session.id}/preferences`, { method: "PUT", body: JSON.stringify({ preferences: { styles: draft.learningStyles, difficulty: draft.difficulty } }) });
  return request<RoadmapGeneration>(`/onboarding-sessions/${session.id}/roadmap-generations`, { method: "POST" });
}
