import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@/src/theme/tokens";
import { GoalCard } from "../components/GoalCard";
import { useOnboardingViewModel } from "../hooks/useOnboardingViewModel";

const goals = [
  { id: "learn-from-document", title: "Learn from a document", description: "Turn a PDF, text file, or pasted notes into a guided plan." },
  { id: "build-a-roadmap", title: "Build a learning roadmap", description: "Start with your own goal and organise the prerequisite steps." },
  { id: "continue-studying", title: "Continue studying", description: "Pick up a saved roadmap and enter your next study session." }
] as const;

export function OnboardingScreen() {
  const vm = useOnboardingViewModel();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.progress} accessibilityLabel="Onboarding step 1 of 3">
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={styles.progressSegment} />
          <View style={styles.progressSegment} />
        </View>
        <View style={styles.hero}><Feather name="feather" size={28} color={tokens.color.greenPrimary} /><Text style={styles.eyebrow}>STUDY ROOM</Text><Text style={styles.heading}>Let’s shape your learning space.</Text><Text style={styles.body}>We’ll use your goal to create a calm, adaptive place to learn.</Text></View>
        <View style={styles.form}>
          <Text style={styles.label}>What should we call you?</Text>
          <TextInput accessibilityLabel="Your name" autoCapitalize="words" onChangeText={vm.updateName} placeholder="Your name" placeholderTextColor={tokens.color.textSecondary} style={styles.input} value={vm.draft.displayName} />
          <Text style={styles.label}>What would you like to do first?</Text>
          {goals.map((goal) => <GoalCard key={goal.id} {...goal} goal={goal.id} selected={vm.draft.goal === goal.id} onPress={() => vm.chooseGoal(goal.id)} />)}
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !vm.canContinue }} disabled={!vm.canContinue} style={[styles.button, !vm.canContinue && styles.buttonDisabled]}><Text style={styles.buttonLabel}>Continue</Text><Feather name="arrow-right" size={18} color="#FFFFFF" /></Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: tokens.color.bgApp },
  page: { flex: 1, width: "100%", maxWidth: 580, alignSelf: "center", paddingHorizontal: tokens.space[6], paddingVertical: tokens.space[5], gap: tokens.space[6] },
  progress: { flexDirection: "row", gap: tokens.space[2] }, progressSegment: { height: 4, flex: 1, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.progressInactive }, progressActive: { backgroundColor: tokens.color.greenPrimary },
  hero: { gap: tokens.space[2], marginTop: tokens.space[4] }, eyebrow: { color: tokens.color.greenPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 }, heading: { color: tokens.color.textPrimary, fontSize: 32, fontWeight: "800", letterSpacing: -0.5, lineHeight: 39 }, body: { color: tokens.color.textSecondary, fontSize: 16, lineHeight: 24 },
  form: { flex: 1, gap: tokens.space[3] }, label: { marginTop: tokens.space[2], color: tokens.color.textPrimary, fontSize: 15, fontWeight: "700" }, input: { height: 52, borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, paddingHorizontal: tokens.space[4], color: tokens.color.textPrimary, fontSize: 16 },
  button: { minHeight: 56, borderRadius: tokens.radius.md, backgroundColor: tokens.color.greenPrimary, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: tokens.space[2] }, buttonDisabled: { opacity: 0.45 }, buttonLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" }
});
