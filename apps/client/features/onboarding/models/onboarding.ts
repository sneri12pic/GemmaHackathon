import { z } from "zod";

export const onboardingGoalSchema = z.enum([
  "learn-from-document",
  "build-a-roadmap",
  "continue-studying"
]);

export type OnboardingGoal = z.infer<typeof onboardingGoalSchema>;

export type OnboardingDraft = {
  displayName: string;
  goal?: OnboardingGoal;
  preferredDifficulty: 1 | 2 | 3 | 4 | 5;
};

export const initialOnboardingDraft: OnboardingDraft = {
  displayName: "",
  preferredDifficulty: 3
};
