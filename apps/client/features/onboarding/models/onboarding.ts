import { z } from "zod";

export const sourceKindSchema = z.enum(["topic", "notes", "document", "video"]);
export const learningStyleSchema = z.enum(["analogies", "examples", "practice", "concise"]);
export const difficultySchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);

export const uploadedDocumentSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  mediaType: z.string().min(1),
  byteSize: z.number().nonnegative(),
  ingestionStatus: z.string().min(1),
});

export type SourceKind = z.infer<typeof sourceKindSchema>;
export type LearningStyle = z.infer<typeof learningStyleSchema>;
export type UploadedDocument = z.infer<typeof uploadedDocumentSchema>;
export type OnboardingStep = 0 | 1 | 2 | 3;

export type OnboardingDraft = {
  displayName: string;
  sourceKind: SourceKind;
  topic: string;
  notes: string;
  videoUrl: string;
  videoMode: "url" | "upload";
  uploadedSource: UploadedDocument | null;
  learningStyles: LearningStyle[];
  difficulty: 1 | 2 | 3 | 4 | 5;
};

export const initialOnboardingDraft: OnboardingDraft = {
  displayName: "",
  sourceKind: "topic",
  topic: "",
  notes: "",
  videoUrl: "",
  videoMode: "url",
  uploadedSource: null,
  learningStyles: [],
  difficulty: 3,
};

const webUrlSchema = z.string().trim().url("Enter a complete video URL, including https://.");

export function validateStep(step: OnboardingStep, draft: OnboardingDraft): string | null {
  if (step === 0) {
    const result = z.string().trim().min(2, "Enter at least two characters.").max(80, "Keep your name under 80 characters.").safeParse(draft.displayName);
    return result.success ? null : result.error.issues[0]?.message ?? "Enter your name.";
  }
  if (step === 1) {
    if (draft.sourceKind === "topic") {
      return draft.topic.trim().length >= 3 ? null : "Describe the topic in at least three characters.";
    }
    if (draft.sourceKind === "notes") {
      return draft.notes.trim().length >= 20 ? null : "Paste at least 20 characters of notes.";
    }
    if (draft.sourceKind === "document") {
      return draft.uploadedSource ? null : "Choose and upload a PDF, text, or Markdown file.";
    }
    if (draft.videoMode === "upload") {
      return draft.uploadedSource ? null : "Choose and upload a video file.";
    }
    const result = webUrlSchema.safeParse(draft.videoUrl);
    return result.success ? null : result.error.issues[0]?.message ?? "Enter a valid video URL.";
  }
  if (step === 2) {
    return draft.learningStyles.length > 0 ? null : "Select at least one learning style.";
  }
  return null;
}
