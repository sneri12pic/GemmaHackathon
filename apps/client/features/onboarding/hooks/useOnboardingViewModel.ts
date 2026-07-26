import { useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { createRoadmapFromOnboarding } from "../api/onboardingApi";
import { useOnboardingStore } from "../store/useOnboardingStore";

export function useOnboardingViewModel() {
  const store = useOnboardingStore();
  const canContinue = useMemo(() => {
    if (store.step === 0) return store.draft.displayName.trim().length > 0;
    if (store.step === 1) return store.draft.sourceValue.trim().length >= (store.draft.sourceKind === "notes" ? 20 : 2);
    return store.draft.learningStyles.length > 0;
  }, [store.draft, store.step]);
  const submission = useMutation({ mutationFn: () => createRoadmapFromOnboarding(store.draft) });

  return { ...store, canContinue, errorMessage: submission.error instanceof Error ? submission.error.message : null, isSubmitting: submission.isPending, isComplete: submission.isSuccess, next: () => store.step < 2 ? store.setStep((store.step + 1) as 0 | 1 | 2) : submission.mutate(), previous: () => store.step > 0 && store.setStep((store.step - 1) as 0 | 1 | 2) };
}
