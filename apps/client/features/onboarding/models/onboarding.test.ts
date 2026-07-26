import { describe, expect, it } from "vitest";
import { initialOnboardingDraft, validateStep, type OnboardingDraft } from "./onboarding";

const draft = (patch: Partial<OnboardingDraft> = {}): OnboardingDraft => ({ ...initialOnboardingDraft, ...patch });

describe("onboarding step validation", () => {
  it("requires a meaningful learner name", () => {
    expect(validateStep(0, draft())).toMatch(/two characters/i);
    expect(validateStep(0, draft({ displayName: "Ari" }))).toBeNull();
  });

  it("validates topic and pasted-note sources", () => {
    expect(validateStep(1, draft({ sourceKind: "topic", topic: "AI" }))).toMatch(/three/i);
    expect(validateStep(1, draft({ sourceKind: "topic", topic: "Graph theory" }))).toBeNull();
    expect(validateStep(1, draft({ sourceKind: "notes", notes: "too short" }))).toMatch(/20/i);
    expect(validateStep(1, draft({ sourceKind: "notes", notes: "A sufficiently useful paragraph of notes." }))).toBeNull();
  });

  it("requires a completed document or uploaded-video resource", () => {
    expect(validateStep(1, draft({ sourceKind: "document" }))).toMatch(/upload/i);
    const uploadedSource = { id: "doc-1", fileName: "notes.pdf", mediaType: "application/pdf", byteSize: 42, ingestionStatus: "ready" };
    expect(validateStep(1, draft({ sourceKind: "document", uploadedSource }))).toBeNull();
    expect(validateStep(1, draft({ sourceKind: "video", videoMode: "upload", uploadedSource: null }))).toMatch(/video/i);
    expect(validateStep(1, draft({ sourceKind: "video", videoMode: "upload", uploadedSource: { ...uploadedSource, mediaType: "video/mp4" } }))).toBeNull();
  });

  it("requires a complete video URL", () => {
    expect(validateStep(1, draft({ sourceKind: "video", videoMode: "url", videoUrl: "youtube" }))).toMatch(/complete video URL/i);
    expect(validateStep(1, draft({ sourceKind: "video", videoMode: "url", videoUrl: "https://example.com/lesson" }))).toBeNull();
  });

  it("requires at least one learning style and accepts the review step", () => {
    expect(validateStep(2, draft())).toMatch(/at least one/i);
    expect(validateStep(2, draft({ learningStyles: ["practice"] }))).toBeNull();
    expect(validateStep(3, draft())).toBeNull();
  });
});
