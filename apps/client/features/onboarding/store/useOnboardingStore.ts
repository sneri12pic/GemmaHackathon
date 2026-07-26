import { create } from "zustand";
import { initialOnboardingDraft, type OnboardingDraft, type OnboardingGoal } from "../models/onboarding";

type OnboardingState = {
  draft: OnboardingDraft;
  updateName: (displayName: string) => void;
  chooseGoal: (goal: OnboardingGoal) => void;
  reset: () => void;
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  draft: initialOnboardingDraft,
  updateName: (displayName) => set((state) => ({ draft: { ...state.draft, displayName } })),
  chooseGoal: (goal) => set((state) => ({ draft: { ...state.draft, goal } })),
  reset: () => set({ draft: initialOnboardingDraft })
}));
