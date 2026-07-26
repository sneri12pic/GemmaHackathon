import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { tokens } from "@/src/theme/tokens";
import type { OnboardingGoal } from "../models/onboarding";

type Props = {
  goal: OnboardingGoal;
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
};

export function GoalCard({ title, description, selected, onPress }: Props) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.card, selected && styles.selected]}>
      <View style={styles.radio} />
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: tokens.space[4], borderWidth: 1, borderColor: tokens.color.border, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.space[5] },
  selected: { borderColor: tokens.color.greenPrimary, backgroundColor: tokens.color.greenPale },
  radio: { marginTop: 3, width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: tokens.color.greenPrimary },
  copy: { flex: 1, gap: tokens.space[1] },
  title: { color: tokens.color.textPrimary, fontSize: 16, fontWeight: "700" },
  description: { color: tokens.color.textSecondary, fontSize: 14, lineHeight: 20 }
});
