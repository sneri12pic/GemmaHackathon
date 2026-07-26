import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  initialOnboardingDraft,
  type LearningStyle,
  type OnboardingDraft,
  type OnboardingStep,
  type SourceKind,
  type UploadedDocument,
} from "../models/onboarding";

type OnboardingState = {
  draft: OnboardingDraft;
  step: OnboardingStep;
  activeSessionId: string | null;
  activeGenerationId: string | null;
  hydrated: boolean;
  setHydrated: (hydrated: boolean) => void;
  updateName: (displayName: string) => void;
  chooseSourceKind: (sourceKind: SourceKind) => void;
  updateTopic: (topic: string) => void;
  updateNotes: (notes: string) => void;
  updateVideoUrl: (videoUrl: string) => void;
  setVideoMode: (videoMode: "url" | "upload") => void;
  setUploadedSource: (uploadedSource: UploadedDocument | null) => void;
  toggleLearningStyle: (style: LearningStyle) => void;
  setDifficulty: (difficulty: OnboardingDraft["difficulty"]) => void;
  setStep: (step: OnboardingStep) => void;
  setActiveGeneration: (sessionId: string | null, generationId: string | null) => void;
  reset: () => void;
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      draft: initialOnboardingDraft,
      step: 0,
      activeSessionId: null,
      activeGenerationId: null,
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      updateName: (displayName) => set((state) => ({ draft: { ...state.draft, displayName } })),
      chooseSourceKind: (sourceKind) => set((state) => ({
        draft: { ...state.draft, sourceKind, uploadedSource: null },
      })),
      updateTopic: (topic) => set((state) => ({ draft: { ...state.draft, topic } })),
      updateNotes: (notes) => set((state) => ({ draft: { ...state.draft, notes } })),
      updateVideoUrl: (videoUrl) => set((state) => ({ draft: { ...state.draft, videoUrl } })),
      setVideoMode: (videoMode) => set((state) => ({ draft: { ...state.draft, videoMode, uploadedSource: null } })),
      setUploadedSource: (uploadedSource) => set((state) => ({ draft: { ...state.draft, uploadedSource } })),
      toggleLearningStyle: (style) => set((state) => ({
        draft: {
          ...state.draft,
          learningStyles: state.draft.learningStyles.includes(style)
            ? state.draft.learningStyles.filter((item) => item !== style)
            : [...state.draft.learningStyles, style],
        },
      })),
      setDifficulty: (difficulty) => set((state) => ({ draft: { ...state.draft, difficulty } })),
      setStep: (step) => set({ step }),
      setActiveGeneration: (activeSessionId, activeGenerationId) => set({ activeSessionId, activeGenerationId }),
      reset: () => set({ draft: initialOnboardingDraft, step: 0, activeSessionId: null, activeGenerationId: null }),
    }),
    {
      name: "gemma-onboarding-draft-v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ draft, step, activeSessionId, activeGenerationId }) => ({ draft, step, activeSessionId, activeGenerationId }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
