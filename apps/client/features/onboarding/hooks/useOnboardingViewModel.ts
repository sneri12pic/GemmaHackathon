import { useMutation, useQuery } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  beginRoadmapGeneration,
  completedRoadmapId,
  getRoadmapGeneration,
  shouldPollGeneration,
  uploadDocument,
  type RoadmapGeneration,
} from "../api/onboardingApi";
import { validateStep, type SourceKind } from "../models/onboarding";
import { useOnboardingStore } from "../store/useOnboardingStore";

const DOCUMENT_TYPES = ["application/pdf", "text/plain", "text/markdown"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export function useOnboardingViewModel() {
  const store = useOnboardingStore();
  const [uploadProgress, setUploadProgress] = useState(0);
  const lastAsset = useRef<DocumentPicker.DocumentPickerAsset | null>(null);

  const stepError = useMemo(() => validateStep(store.step, store.draft), [store.step, store.draft]);
  const canContinue = stepError === null;

  const upload = useMutation({
    mutationFn: (asset: DocumentPicker.DocumentPickerAsset) => uploadDocument(asset, setUploadProgress),
    onSuccess: store.setUploadedSource,
  });

  const uploadAsset = useCallback((asset: DocumentPicker.DocumentPickerAsset) => {
    lastAsset.current = asset;
    setUploadProgress(0);
    store.setUploadedSource(null);
    upload.mutate(asset);
  }, [store, upload]);

  const chooseFile = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: store.draft.sourceKind === "video" ? VIDEO_TYPES : DOCUMENT_TYPES,
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (!result.canceled && result.assets[0]) uploadAsset(result.assets[0]);
  }, [store.draft.sourceKind, uploadAsset]);

  const submission = useMutation({
    mutationFn: () => beginRoadmapGeneration(store.draft),
    onSuccess: ({ sessionId: createdSessionId, generation }) => {
      store.setActiveGeneration(createdSessionId, generation.id);
    },
  });

  const generation = useQuery({
    queryKey: ["roadmap-generation", store.activeGenerationId],
    queryFn: () => getRoadmapGeneration(store.activeGenerationId as string),
    enabled: Boolean(store.activeGenerationId),
    refetchInterval: (query) => {
      const status = (query.state.data as RoadmapGeneration | undefined)?.status;
      return shouldPollGeneration(status) ? 1200 : false;
    },
    retry: 2,
  });

  const generationStatus = generation.data?.status;
  const isGenerating = submission.isPending
    || (Boolean(store.activeGenerationId) && generation.isPending)
    || generationStatus === "queued"
    || generationStatus === "processing";
  const error = upload.error ?? submission.error ?? generation.error;
  const generationFailed = generationStatus === "failed";

  const retryGeneration = useCallback(() => {
    store.setActiveGeneration(null, null);
    submission.reset();
    submission.mutate();
  }, [store, submission]);

  const next = useCallback(() => {
    if (!canContinue || isGenerating) return;
    if (store.step < 3) store.setStep((store.step + 1) as 1 | 2 | 3);
    else submission.mutate();
  }, [canContinue, isGenerating, store, submission]);

  const previous = useCallback(() => {
    if (store.step > 0 && !isGenerating) store.setStep((store.step - 1) as 0 | 1 | 2);
  }, [isGenerating, store]);

  const chooseSourceKind = useCallback((kind: SourceKind) => {
    upload.reset();
    setUploadProgress(0);
    store.chooseSourceKind(kind);
  }, [store, upload]);

  return {
    ...store,
    canContinue,
    stepError,
    chooseSourceKind,
    next,
    previous,
    chooseFile,
    retryUpload: () => lastAsset.current && uploadAsset(lastAsset.current),
    uploadProgress,
    isUploading: upload.isPending,
    uploadError: upload.error instanceof Error ? upload.error.message : null,
    isGenerating,
    generationStatus,
    generationError: generationFailed
      ? "Gemma could not create a valid Tree from this source. Your choices are safe—please retry."
      : error instanceof Error && !upload.error ? error.message : null,
    roadmapId: completedRoadmapId(generation.data),
    sessionId: store.activeSessionId,
    retryGeneration,
  };
}
