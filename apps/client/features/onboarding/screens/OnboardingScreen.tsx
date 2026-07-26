import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@/src/theme/tokens";
import { useOnboardingViewModel } from "../hooks/useOnboardingViewModel";
import type { LearningStyle, SourceKind } from "../models/onboarding";

const sourceOptions: { id: SourceKind; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { id: "topic", label: "Topic", icon: "compass" },
  { id: "notes", label: "Notes", icon: "edit-3" },
  { id: "document", label: "Document", icon: "file-text" },
  { id: "video", label: "Video", icon: "video" },
];

const styleOptions: { id: LearningStyle; title: string; description: string; icon: keyof typeof Feather.glyphMap }[] = [
  { id: "analogies", title: "Explain with analogies", description: "Connect new ideas to things you already know.", icon: "link" },
  { id: "examples", title: "Show practical examples", description: "See each concept working in context.", icon: "briefcase" },
  { id: "practice", title: "Use practice questions", description: "Learn actively, one question at a time.", icon: "check-square" },
  { id: "concise", title: "Keep explanations concise", description: "Focus on the essentials without extra detail.", icon: "align-left" },
];

const headings = [
  ["Welcome to Study Room.", "Tell us what to call you. Your choices will shape a calm, focused learning space."],
  ["Choose your starting point.", "Give Gemma a topic, notes, a document, or a video to build your Tree from."],
  ["Make it work for you.", "Choose how you learn best and the right starting difficulty."],
  ["Ready to grow your Tree?", "Review your choices. You can go back and change anything before Gemma begins."],
] as const;

function FieldError({ message }: { message: string }) {
  return <Text accessibilityRole="alert" style={styles.fieldError}>{message}</Text>;
}

function SourceStep({ vm }: { vm: ReturnType<typeof useOnboardingViewModel> }) {
  const showTopicError = vm.draft.sourceKind === "topic" && vm.draft.topic.length > 0 && vm.stepError;
  const showNotesError = vm.draft.sourceKind === "notes" && vm.draft.notes.length > 0 && vm.stepError;
  const showVideoError = vm.draft.sourceKind === "video" && vm.draft.videoMode === "url" && vm.draft.videoUrl.length > 0 && vm.stepError;
  const isFile = vm.draft.sourceKind === "document" || (vm.draft.sourceKind === "video" && vm.draft.videoMode === "upload");

  return <View style={styles.form}>
    <Text style={styles.label}>Study source</Text>
    <View style={styles.sourceGrid}>
      {sourceOptions.map((option) => {
        const selected = vm.draft.sourceKind === option.id;
        return <Pressable
          key={option.id}
          accessibilityRole="radio"
          accessibilityState={{ selected }}
          onPress={() => vm.chooseSourceKind(option.id)}
          style={({ pressed }) => [styles.sourceOption, selected && styles.selectedCard, pressed && styles.pressed]}
        >
          <Feather name={option.icon} size={19} color={selected ? tokens.color.greenPrimary : tokens.color.textSecondary} />
          <Text style={[styles.sourceLabel, selected && styles.selectedText]}>{option.label}</Text>
        </Pressable>;
      })}
    </View>

    {vm.draft.sourceKind === "topic" && <View style={styles.fieldGroup}>
      <Text style={styles.label}>What would you like to learn?</Text>
      <TextInput
        accessibilityLabel="Topic to study"
        autoFocus
        maxLength={240}
        onChangeText={vm.updateTopic}
        placeholder="e.g. Graph theory for my university exam"
        placeholderTextColor={tokens.color.textSecondary}
        returnKeyType="done"
        style={[styles.input, showTopicError && styles.inputError]}
        value={vm.draft.topic}
      />
      {showTopicError && <FieldError message={vm.stepError as string} />}
    </View>}

    {vm.draft.sourceKind === "notes" && <View style={styles.fieldGroup}>
      <Text style={styles.label}>Paste your notes</Text>
      <TextInput
        accessibilityLabel="Notes to study"
        multiline
        onChangeText={vm.updateNotes}
        placeholder="Paste a lecture, revision notes, or an outline here…"
        placeholderTextColor={tokens.color.textSecondary}
        style={[styles.input, styles.notesInput, showNotesError && styles.inputError]}
        textAlignVertical="top"
        value={vm.draft.notes}
      />
      <Text style={styles.helper}>{vm.draft.notes.trim().length.toLocaleString()} characters</Text>
      {showNotesError && <FieldError message={vm.stepError as string} />}
    </View>}

    {vm.draft.sourceKind === "video" && <View style={styles.segmented} accessibilityRole="radiogroup">
      {(["url", "upload"] as const).map((mode) => {
        const selected = vm.draft.videoMode === mode;
        return <Pressable key={mode} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => vm.setVideoMode(mode)} style={[styles.segment, selected && styles.segmentSelected]}>
          <Text style={[styles.segmentText, selected && styles.selectedText]}>{mode === "url" ? "Video URL" : "Upload video"}</Text>
        </Pressable>;
      })}
    </View>}

    {vm.draft.sourceKind === "video" && vm.draft.videoMode === "url" && <View style={styles.fieldGroup}>
      <Text style={styles.label}>Video URL</Text>
      <TextInput
        accessibilityLabel="Video URL"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        onChangeText={vm.updateVideoUrl}
        placeholder="https://youtube.com/watch?v=…"
        placeholderTextColor={tokens.color.textSecondary}
        style={[styles.input, showVideoError && styles.inputError]}
        value={vm.draft.videoUrl}
      />
      {showVideoError && <FieldError message={vm.stepError as string} />}
    </View>}

    {isFile && <View style={styles.uploadCard}>
      {vm.draft.uploadedSource ? <>
        <View style={styles.uploadIcon}><Feather name="check" size={20} color={tokens.color.greenPrimary} /></View>
        <View style={styles.uploadCopy}>
          <Text numberOfLines={1} style={styles.uploadName}>{vm.draft.uploadedSource.fileName}</Text>
          <Text style={styles.helper}>{formatBytes(vm.draft.uploadedSource.byteSize)} · Ready</Text>
        </View>
        <Pressable accessibilityLabel="Replace uploaded file" onPress={vm.chooseFile} hitSlop={10}><Feather name="refresh-cw" size={19} color={tokens.color.greenPrimary} /></Pressable>
      </> : vm.isUploading ? <>
        <ActivityIndicator color={tokens.color.greenPrimary} />
        <View style={styles.uploadCopy}>
          <Text style={styles.uploadName}>Uploading source…</Text>
          <View style={styles.uploadTrack}><View style={[styles.uploadFill, { width: `${vm.uploadProgress}%` }]} /></View>
          <Text style={styles.helper}>{vm.uploadProgress}% uploaded</Text>
        </View>
      </> : <>
        <View style={styles.uploadIcon}><Feather name="upload-cloud" size={21} color={tokens.color.greenPrimary} /></View>
        <View style={styles.uploadCopy}>
          <Text style={styles.uploadName}>{vm.draft.sourceKind === "video" ? "MP4, WebM, or MOV" : "PDF, TXT, or Markdown"}</Text>
          <Text style={styles.helper}>Choose one source file from this device.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={vm.chooseFile} style={styles.smallButton}><Text style={styles.smallButtonText}>Choose file</Text></Pressable>
      </>}
    </View>}
    {vm.uploadError && <View style={styles.retryRow}><FieldError message={vm.uploadError} /><Pressable onPress={vm.retryUpload}><Text style={styles.retryText}>Retry upload</Text></Pressable></View>}
  </View>;
}

function PreferencesStep({ vm }: { vm: ReturnType<typeof useOnboardingViewModel> }) {
  return <View style={styles.form}>
    <Text style={styles.label}>Learning style <Text style={styles.helper}>(choose one or more)</Text></Text>
    {styleOptions.map((option) => {
      const selected = vm.draft.learningStyles.includes(option.id);
      return <Pressable
        key={option.id}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        onPress={() => vm.toggleLearningStyle(option.id)}
        style={({ pressed }) => [styles.choice, selected && styles.selectedCard, pressed && styles.pressed]}
      >
        <View style={[styles.choiceIcon, selected && styles.choiceIconSelected]}><Feather name={option.icon} size={18} color={selected ? "#FFFFFF" : tokens.color.greenPrimary} /></View>
        <View style={styles.choiceCopy}><Text style={styles.choiceTitle}>{option.title}</Text><Text style={styles.choiceDescription}>{option.description}</Text></View>
        <Feather name={selected ? "check-circle" : "circle"} size={21} color={selected ? tokens.color.greenPrimary : tokens.color.progressInactive} />
      </Pressable>;
    })}
    <View style={styles.difficultyHeader}>
      <View><Text style={styles.label}>Starting difficulty</Text><Text style={styles.helper}>1 is gentle; 5 is challenging.</Text></View>
      <Text style={styles.difficultyValue}>{vm.draft.difficulty}</Text>
    </View>
    <View style={styles.difficultyRow} accessibilityRole="radiogroup">
      {([1, 2, 3, 4, 5] as const).map((level) => {
        const selected = vm.draft.difficulty === level;
        return <Pressable key={level} accessibilityLabel={`Difficulty ${level}`} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => vm.setDifficulty(level)} style={[styles.difficultyButton, selected && styles.difficultySelected]}>
          <Text style={[styles.difficultyLabel, selected && styles.difficultyLabelSelected]}>{level}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

function ReviewStep({ vm }: { vm: ReturnType<typeof useOnboardingViewModel> }) {
  const source = vm.draft.sourceKind === "topic" ? vm.draft.topic
    : vm.draft.sourceKind === "notes" ? `${vm.draft.notes.slice(0, 100)}${vm.draft.notes.length > 100 ? "…" : ""}`
      : vm.draft.sourceKind === "video" && vm.draft.videoMode === "url" ? vm.draft.videoUrl
        : vm.draft.uploadedSource?.fileName ?? "Uploaded source";
  return <View style={styles.reviewCard}>
    <ReviewRow icon="user" label="Learner" value={vm.draft.displayName} />
    <View style={styles.divider} />
    <ReviewRow icon="book-open" label={`${vm.draft.sourceKind[0].toUpperCase()}${vm.draft.sourceKind.slice(1)}`} value={source} />
    <View style={styles.divider} />
    <ReviewRow icon="sliders" label="Learning style" value={vm.draft.learningStyles.map((id) => styleOptions.find((item) => item.id === id)?.title).filter(Boolean).join(", ")} />
    <View style={styles.divider} />
    <ReviewRow icon="bar-chart-2" label="Difficulty" value={`${vm.draft.difficulty} of 5`} />
  </View>;
}

function ReviewRow({ icon, label, value }: { icon: keyof typeof Feather.glyphMap; label: string; value: string }) {
  return <View style={styles.reviewRow}>
    <View style={styles.reviewIcon}><Feather name={icon} size={18} color={tokens.color.greenPrimary} /></View>
    <View style={styles.reviewCopy}><Text style={styles.reviewLabel}>{label}</Text><Text style={styles.reviewValue}>{value}</Text></View>
  </View>;
}

function GenerationState({ vm }: { vm: ReturnType<typeof useOnboardingViewModel> }) {
  const failed = Boolean(vm.generationError) && !vm.isGenerating;
  return <View style={styles.generationCard} accessibilityLiveRegion="polite">
    <View style={[styles.generationIcon, failed && styles.generationIconError]}>
      {failed ? <Feather name="alert-circle" size={27} color={colors.error} /> : <ActivityIndicator size="large" color={tokens.color.greenPrimary} />}
    </View>
    <Text style={styles.generationTitle}>{failed ? "Your Tree needs another try." : vm.generationStatus === "processing" ? "Gemma is shaping your Tree." : "Your Tree is in the queue."}</Text>
    <Text style={styles.generationBody}>{failed ? vm.generationError : "We’re organising the ideas, checking prerequisites, and validating every branch."}</Text>
    {!failed && <View style={styles.generationSteps}>
      <Text style={styles.generationStep}>✓ Source saved</Text>
      <Text style={styles.generationStep}>{vm.generationStatus === "processing" ? "● Building learning paths" : "○ Waiting to begin"}</Text>
      <Text style={styles.generationStep}>○ Validating your roadmap</Text>
    </View>}
    {failed && <Pressable accessibilityRole="button" onPress={vm.retryGeneration} style={styles.button}><Text style={styles.buttonLabel}>Retry Tree creation</Text><Feather name="refresh-cw" size={18} color="#FFFFFF" /></Pressable>}
  </View>;
}

export function OnboardingScreen() {
  const vm = useOnboardingViewModel();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 520;
  const roadmapId = vm.roadmapId;
  const reset = vm.reset;

  useEffect(() => {
    if (!roadmapId) return;
    reset();
    router.replace({ pathname: "/roadmap/[id]", params: { id: roadmapId } } as never);
  }, [roadmapId, reset, router]);

  if (!vm.hydrated) {
    return <SafeAreaView style={styles.safeArea}><View style={styles.center}><ActivityIndicator color={tokens.color.greenPrimary} accessibilityLabel="Restoring onboarding draft" /></View></SafeAreaView>;
  }

  const showGeneration = vm.isGenerating || (Boolean(vm.generationError) && vm.step === 3);
  return <SafeAreaView style={styles.safeArea}>
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.page}>
        <View style={styles.brand}><View style={styles.brandMark}><Feather name="feather" size={18} color="#FFFFFF" /></View><Text style={styles.brandName}>Study Room</Text></View>
        <View accessibilityLabel={`Onboarding step ${vm.step + 1} of 4`} style={styles.progress}>
          {[0, 1, 2, 3].map((step) => <View key={step} style={[styles.progressSegment, step <= vm.step && styles.progressActive]} />)}
        </View>
        {showGeneration ? <GenerationState vm={vm} /> : <>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>STEP {vm.step + 1} OF 4</Text>
            <Text style={[styles.heading, compact && styles.headingCompact]}>{headings[vm.step][0]}</Text>
            <Text style={styles.body}>{headings[vm.step][1]}</Text>
          </View>
          {vm.step === 0 && <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>What should we call you?</Text>
              <TextInput
                accessibilityLabel="Your name"
                autoCapitalize="words"
                autoComplete="name"
                autoFocus
                maxLength={80}
                onChangeText={vm.updateName}
                onSubmitEditing={vm.canContinue ? vm.next : undefined}
                placeholder="Your name"
                placeholderTextColor={tokens.color.textSecondary}
                returnKeyType="next"
                style={[styles.input, vm.draft.displayName.length > 0 && vm.stepError && styles.inputError]}
                value={vm.draft.displayName}
              />
              {vm.draft.displayName.length > 0 && vm.stepError && <FieldError message={vm.stepError} />}
            </View>
            <View style={styles.privacyNote}><Feather name="shield" size={17} color={tokens.color.greenPrimary} /><Text style={styles.helper}>Your draft is saved on this device so you can come back later.</Text></View>
          </View>}
          {vm.step === 1 && <SourceStep vm={vm} />}
          {vm.step === 2 && <PreferencesStep vm={vm} />}
          {vm.step === 3 && <ReviewStep vm={vm} />}
          <View style={styles.actions}>
            {vm.step > 0 && <Pressable accessibilityRole="button" onPress={vm.previous} style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}><Feather name="arrow-left" size={18} color={tokens.color.greenPrimary} /><Text style={styles.secondaryLabel}>Back</Text></Pressable>}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !vm.canContinue || vm.isUploading }}
              disabled={!vm.canContinue || vm.isUploading}
              onPress={vm.next}
              style={({ pressed }) => [styles.button, (!vm.canContinue || vm.isUploading) && styles.buttonDisabled, pressed && vm.canContinue && styles.buttonPressed]}
            >
              <Text style={styles.buttonLabel}>{vm.step === 3 ? "Create my Tree" : "Continue"}</Text>
              <Feather name={vm.step === 3 ? "git-branch" : "arrow-right"} size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </>}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const colors = { error: "#9C3C2D", errorPale: "#FBEFEA" };

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: tokens.color.bgApp },
  scrollContent: { flexGrow: 1 },
  page: { flex: 1, width: "100%", maxWidth: 680, alignSelf: "center", paddingHorizontal: tokens.space[6], paddingTop: tokens.space[5], paddingBottom: tokens.space[8], gap: tokens.space[6] },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: tokens.space[2] },
  brandMark: { width: 32, height: 32, borderRadius: 10, backgroundColor: tokens.color.greenPrimary, alignItems: "center", justifyContent: "center" },
  brandName: { color: tokens.color.textPrimary, fontSize: 16, fontWeight: "800" },
  progress: { flexDirection: "row", gap: tokens.space[2] },
  progressSegment: { height: 4, flex: 1, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.progressInactive },
  progressActive: { backgroundColor: tokens.color.greenPrimary },
  hero: { gap: tokens.space[2], marginTop: tokens.space[2] },
  eyebrow: { color: tokens.color.greenPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 1.25 },
  heading: { maxWidth: 580, color: tokens.color.textPrimary, fontSize: 38, fontWeight: "800", letterSpacing: -0.8, lineHeight: 45 },
  headingCompact: { fontSize: 32, lineHeight: 39 },
  body: { maxWidth: 570, color: tokens.color.textSecondary, fontSize: 16, lineHeight: 24 },
  form: { flex: 1, gap: tokens.space[3] },
  fieldGroup: { gap: tokens.space[2], marginTop: tokens.space[2] },
  label: { color: tokens.color.textPrimary, fontSize: 15, fontWeight: "700" },
  helper: { color: tokens.color.textSecondary, fontSize: 13, lineHeight: 19, fontWeight: "400" },
  input: { minHeight: 54, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, paddingHorizontal: tokens.space[4], color: tokens.color.textPrimary, fontSize: 16 },
  inputError: { borderColor: colors.error },
  notesInput: { minHeight: 170, paddingVertical: tokens.space[3] },
  fieldError: { color: colors.error, fontSize: 13, lineHeight: 19, flex: 1 },
  privacyNote: { flexDirection: "row", alignItems: "center", gap: tokens.space[2], padding: tokens.space[3], backgroundColor: tokens.color.greenPale, borderRadius: tokens.radius.sm },
  sourceGrid: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space[2] },
  sourceOption: { minWidth: 122, flexGrow: 1, flexBasis: 120, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.space[2], paddingVertical: tokens.space[3], paddingHorizontal: tokens.space[3], borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface },
  sourceLabel: { color: tokens.color.textSecondary, fontWeight: "700" },
  selectedCard: { borderColor: tokens.color.greenPrimary, backgroundColor: tokens.color.greenPale },
  selectedText: { color: tokens.color.textPrimary },
  pressed: { opacity: 0.72 },
  segmented: { flexDirection: "row", borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, overflow: "hidden", backgroundColor: tokens.color.surface },
  segment: { flex: 1, alignItems: "center", paddingVertical: tokens.space[3] },
  segmentSelected: { backgroundColor: tokens.color.greenPale },
  segmentText: { color: tokens.color.textSecondary, fontWeight: "700" },
  uploadCard: { minHeight: 94, flexDirection: "row", alignItems: "center", gap: tokens.space[3], borderWidth: 1, borderStyle: "dashed", borderColor: tokens.color.greenPrimary, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.space[4] },
  uploadIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.greenPale },
  uploadCopy: { flex: 1, gap: tokens.space[1] },
  uploadName: { color: tokens.color.textPrimary, fontWeight: "700" },
  uploadTrack: { height: 5, overflow: "hidden", borderRadius: tokens.radius.pill, backgroundColor: tokens.color.progressInactive },
  uploadFill: { height: 5, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.greenPrimary },
  smallButton: { paddingVertical: 9, paddingHorizontal: tokens.space[3], borderRadius: tokens.radius.sm, backgroundColor: tokens.color.greenPale },
  smallButtonText: { color: tokens.color.greenPrimary, fontWeight: "800" },
  retryRow: { flexDirection: "row", alignItems: "center", gap: tokens.space[3] },
  retryText: { color: tokens.color.greenPrimary, fontWeight: "800" },
  choice: { flexDirection: "row", alignItems: "center", gap: tokens.space[3], borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.space[4] },
  choiceIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.greenPale },
  choiceIconSelected: { backgroundColor: tokens.color.greenPrimary },
  choiceCopy: { flex: 1, gap: tokens.space[1] },
  choiceTitle: { color: tokens.color.textPrimary, fontSize: 15, fontWeight: "800" },
  choiceDescription: { color: tokens.color.textSecondary, fontSize: 13, lineHeight: 19 },
  difficultyHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: tokens.space[3] },
  difficultyValue: { minWidth: 42, textAlign: "center", color: tokens.color.greenPrimary, fontSize: 24, fontWeight: "800" },
  difficultyRow: { flexDirection: "row", gap: tokens.space[2] },
  difficultyButton: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface },
  difficultySelected: { backgroundColor: tokens.color.greenPrimary, borderColor: tokens.color.greenPrimary },
  difficultyLabel: { color: tokens.color.textSecondary, fontWeight: "800" },
  difficultyLabelSelected: { color: "#FFFFFF" },
  reviewCard: { borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface, padding: tokens.space[5], gap: tokens.space[4] },
  reviewRow: { flexDirection: "row", gap: tokens.space[3], alignItems: "flex-start" },
  reviewIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.greenPale },
  reviewCopy: { flex: 1, gap: tokens.space[1] },
  reviewLabel: { color: tokens.color.textSecondary, fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.7 },
  reviewValue: { color: tokens.color.textPrimary, fontSize: 15, lineHeight: 22, fontWeight: "600" },
  divider: { height: 1, backgroundColor: tokens.color.border },
  actions: { flexDirection: "row", gap: tokens.space[3], marginTop: "auto", paddingTop: tokens.space[3] },
  button: { flex: 1, minHeight: 56, borderRadius: tokens.radius.md, backgroundColor: tokens.color.greenPrimary, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: tokens.space[2], paddingHorizontal: tokens.space[4] },
  buttonPressed: { backgroundColor: tokens.color.greenPrimaryHover },
  buttonDisabled: { opacity: 0.42 },
  buttonLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  secondaryButton: { minHeight: 56, paddingHorizontal: tokens.space[5], alignItems: "center", justifyContent: "center", flexDirection: "row", gap: tokens.space[2], borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface },
  secondaryLabel: { color: tokens.color.greenPrimary, fontSize: 16, fontWeight: "800" },
  generationCard: { flex: 1, minHeight: 420, alignItems: "center", justifyContent: "center", gap: tokens.space[3], padding: tokens.space[8], borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface },
  generationIcon: { width: 70, height: 70, borderRadius: 35, alignItems: "center", justifyContent: "center", backgroundColor: tokens.color.greenPale, marginBottom: tokens.space[2] },
  generationIconError: { backgroundColor: colors.errorPale },
  generationTitle: { color: tokens.color.textPrimary, fontSize: 24, fontWeight: "800", textAlign: "center" },
  generationBody: { maxWidth: 450, color: tokens.color.textSecondary, fontSize: 15, lineHeight: 23, textAlign: "center" },
  generationSteps: { width: "100%", maxWidth: 360, gap: tokens.space[2], marginVertical: tokens.space[3], padding: tokens.space[4], borderRadius: tokens.radius.md, backgroundColor: tokens.color.bgApp },
  generationStep: { color: tokens.color.textBody, lineHeight: 21 },
});
