import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@/src/theme/tokens";
import { useOnboardingViewModel } from "../hooks/useOnboardingViewModel";
import type { LearningStyle, SourceKind } from "../models/onboarding";

const sourceOptions: { id: SourceKind; label: string }[] = [
  { id: "topic", label: "Topic" }, { id: "notes", label: "Notes" }, { id: "document", label: "Document" }, { id: "video", label: "Video" }
];

const styleOptions: { id: LearningStyle; title: string; description: string }[] = [
  { id: "analogies", title: "Analogies", description: "Connect new ideas to familiar things." },
  { id: "examples", title: "Examples", description: "See each concept in action." },
  { id: "practice", title: "Practice", description: "Learn through active questions." },
  { id: "concise", title: "Concise", description: "Keep explanations focused and brief." }
];

function sourceInput(kind: SourceKind) {
  if (kind === "topic") return { label: "What would you like to study?", placeholder: "e.g. introductory graph theory" };
  if (kind === "notes") return { label: "Paste your notes", placeholder: "Paste at least a short paragraph…" };
  if (kind === "document") return { label: "Document ID", placeholder: "Upload a file, then enter its document ID" };
  return { label: "Video URL", placeholder: "https://…" };
}

export function OnboardingScreen() {
  const vm = useOnboardingViewModel();
  const source = sourceInput(vm.draft.sourceKind);
  const isNotes = vm.draft.sourceKind === "notes";

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.progress} accessibilityLabel={`Onboarding step ${vm.step + 1} of 3`}>
          {[0, 1, 2].map((step) => <View key={step} style={[styles.progressSegment, step <= vm.step && styles.progressActive]} />)}
        </View>
        <View style={styles.hero}>
          <Feather name="feather" size={28} color={tokens.color.greenPrimary} />
          <Text style={styles.eyebrow}>STUDY ROOM</Text>
          <Text style={styles.heading}>{vm.step === 0 ? "Let’s begin with you." : vm.step === 1 ? "Choose your starting point." : "How should Gemma help?"}</Text>
          <Text style={styles.body}>{vm.step === 0 ? "We’ll use your choices to create a calm, adaptive learning space." : vm.step === 1 ? "Start with a topic, notes, an uploaded document, or a video." : "Select one or more ways you prefer to learn."}</Text>
        </View>
        {vm.isComplete ? (
          <View style={styles.complete}>
            <Feather name="git-branch" size={28} color={tokens.color.greenPrimary} />
            <Text style={styles.completeTitle}>Your Tree is being prepared.</Text>
            <Text style={styles.body}>Gemma is organising your source into prerequisite-aware subtopics.</Text>
          </View>
        ) : (
          <View style={styles.form}>
            {vm.step === 0 && <>
              <Text style={styles.label}>What should we call you?</Text>
              <TextInput accessibilityLabel="Your name" autoCapitalize="words" onChangeText={vm.updateName} placeholder="Your name" placeholderTextColor={tokens.color.textSecondary} style={styles.input} value={vm.draft.displayName} />
            </>}
            {vm.step === 1 && <>
              <View style={styles.optionRow}>{sourceOptions.map((option) => <Pressable key={option.id} onPress={() => vm.chooseSourceKind(option.id)} style={[styles.chip, vm.draft.sourceKind === option.id && styles.chipSelected]}><Text style={[styles.chipText, vm.draft.sourceKind === option.id && styles.chipTextSelected]}>{option.label}</Text></Pressable>)}</View>
              <Text style={styles.label}>{source.label}</Text>
              <TextInput accessibilityLabel={source.label} autoCapitalize="sentences" multiline={isNotes} onChangeText={vm.updateSourceValue} placeholder={source.placeholder} placeholderTextColor={tokens.color.textSecondary} style={[styles.input, isNotes && styles.notesInput]} value={vm.draft.sourceValue} />
            </>}
            {vm.step === 2 && styleOptions.map((style) => {
              const selected = vm.draft.learningStyles.includes(style.id);
              return <Pressable key={style.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => vm.toggleLearningStyle(style.id)} style={[styles.choice, selected && styles.choiceSelected]}>
                <Feather name={selected ? "check-circle" : "circle"} size={20} color={tokens.color.greenPrimary} />
                <View style={styles.choiceCopy}><Text style={styles.choiceTitle}>{style.title}</Text><Text style={styles.choiceDescription}>{style.description}</Text></View>
              </Pressable>;
            })}
            {vm.errorMessage && <Text accessibilityRole="alert" style={styles.error}>{vm.errorMessage}</Text>}
          </View>
        )}
        {!vm.isComplete && <View style={styles.actions}>
          {vm.step > 0 && <Pressable onPress={vm.previous} style={styles.secondaryButton}><Text style={styles.secondaryLabel}>Back</Text></Pressable>}
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !vm.canContinue }} disabled={!vm.canContinue || vm.isSubmitting} onPress={vm.next} style={[styles.button, !vm.canContinue && styles.buttonDisabled]}>
            <Text style={styles.buttonLabel}>{vm.isSubmitting ? "Creating your Tree…" : vm.step === 2 ? "Create my Tree" : "Continue"}</Text>
            <Feather name={vm.step === 2 ? "git-branch" : "arrow-right"} size={18} color="#FFFFFF" />
          </Pressable>
        </View>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: tokens.color.bgApp },
  page: { flex: 1, width: "100%", maxWidth: 580, alignSelf: "center", paddingHorizontal: tokens.space[6], paddingVertical: tokens.space[5], gap: tokens.space[6] },
  progress: { flexDirection: "row", gap: tokens.space[2] }, progressSegment: { height: 4, flex: 1, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.progressInactive }, progressActive: { backgroundColor: tokens.color.greenPrimary },
  hero: { gap: tokens.space[2], marginTop: tokens.space[4] }, eyebrow: { color: tokens.color.greenPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 }, heading: { color: tokens.color.textPrimary, fontSize: 32, fontWeight: "800", letterSpacing: -0.5, lineHeight: 39 }, body: { color: tokens.color.textSecondary, fontSize: 16, lineHeight: 24 },
  form: { flex: 1, gap: tokens.space[3] }, label: { marginTop: tokens.space[2], color: tokens.color.textPrimary, fontSize: 15, fontWeight: "700" }, input: { minHeight: 52, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, paddingHorizontal: tokens.space[4], color: tokens.color.textPrimary, fontSize: 16 }, notesInput: { height: 150, paddingVertical: tokens.space[3], textAlignVertical: "top" },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: tokens.space[2] }, chip: { paddingHorizontal: tokens.space[3], paddingVertical: tokens.space[2], borderRadius: tokens.radius.pill, borderWidth: 1, borderColor: tokens.color.border, backgroundColor: tokens.color.surface }, chipSelected: { backgroundColor: tokens.color.greenPale, borderColor: tokens.color.greenPrimary }, chipText: { color: tokens.color.textSecondary, fontWeight: "700" }, chipTextSelected: { color: tokens.color.textPrimary },
  choice: { flexDirection: "row", gap: tokens.space[3], borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.space[4] }, choiceSelected: { borderColor: tokens.color.greenPrimary, backgroundColor: tokens.color.greenPale }, choiceCopy: { flex: 1, gap: tokens.space[1] }, choiceTitle: { color: tokens.color.textPrimary, fontSize: 16, fontWeight: "800" }, choiceDescription: { color: tokens.color.textSecondary, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: "row", gap: tokens.space[3] }, button: { flex: 1, minHeight: 56, borderRadius: tokens.radius.md, backgroundColor: tokens.color.greenPrimary, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: tokens.space[2] }, buttonDisabled: { opacity: 0.45 }, buttonLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" }, secondaryButton: { minHeight: 56, paddingHorizontal: tokens.space[5], alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md }, secondaryLabel: { color: tokens.color.greenPrimary, fontSize: 16, fontWeight: "800" }, error: { color: "#9C3C2D", lineHeight: 20 }, complete: { flex: 1, alignItems: "center", justifyContent: "center", gap: tokens.space[3], padding: tokens.space[6], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.greenPale }, completeTitle: { color: tokens.color.textPrimary, fontSize: 22, fontWeight: "800", textAlign: "center" }
});
