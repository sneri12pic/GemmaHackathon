import { z } from "zod";

export const sourceKindSchema = z.enum(["topic", "notes", "document", "video"]);
export const learningStyleSchema = z.enum(["analogies", "examples", "practice", "concise"]);

export type SourceKind = z.infer<typeof sourceKindSchema>;
export type LearningStyle = z.infer<typeof learningStyleSchema>;

export type OnboardingDraft = {
  displayName: string;
  sourceKind: SourceKind;
  sourceValue: string;
  learningStyles: LearningStyle[];
  difficulty: 1 | 2 | 3 | 4 | 5;
};

export const initialOnboardingDraft: OnboardingDraft = {
  displayName: "",
  sourceKind: "topic",
  sourceValue: "",
  learningStyles: [],
  difficulty: 3
};
