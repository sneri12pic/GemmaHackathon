import { create } from "zustand";
import { initialOnboardingDraft, type LearningStyle, type OnboardingDraft, type SourceKind } from "../models/onboarding";

type OnboardingState = {
  draft: OnboardingDraft;
  step: 0 | 1 | 2;
  updateName: (displayName: string) => void;
  chooseSourceKind: (sourceKind: SourceKind) => void;
  updateSourceValue: (sourceValue: string) => void;
  toggleLearningStyle: (style: LearningStyle) => void;
  setStep: (step: 0 | 1 | 2) => void;
  reset: () => void;
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  draft: initialOnboardingDraft,
  step: 0,
  updateName: (displayName) => set((state) => ({ draft: { ...state.draft, displayName } })),
  chooseSourceKind: (sourceKind) => set((state) => ({ draft: { ...state.draft, sourceKind, sourceValue: "" } })),
  updateSourceValue: (sourceValue) => set((state) => ({ draft: { ...state.draft, sourceValue } })),
  toggleLearningStyle: (style) => set((state) => ({ draft: { ...state.draft, learningStyles: state.draft.learningStyles.includes(style) ? state.draft.learningStyles.filter((item) => item !== style) : [...state.draft.learningStyles, style] } })),
  setStep: (step) => set({ step }),
  reset: () => set({ draft: initialOnboardingDraft, step: 0 })
}));
