import { useMemo } from "react";
import { useOnboardingStore } from "../store/useOnboardingStore";

export function useOnboardingViewModel() {
  const { draft, updateName, chooseGoal } = useOnboardingStore();
  const canContinue = useMemo(
    () => draft.displayName.trim().length > 0 && Boolean(draft.goal),
    [draft.displayName, draft.goal]
  );

  return { draft, updateName, chooseGoal, canContinue };
}
