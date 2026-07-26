import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { tokens } from "@/src/theme/tokens";

export type KeyConcept = { id: string; title: string; detail: string };

const initialConcepts: KeyConcept[] = [
  { id: "abstraction", title: "Abstraction", detail: "Focus on the useful pattern, not every detail." },
  { id: "connection", title: "Connection", detail: "Link the new idea to something you already know." },
  { id: "retrieval", title: "Retrieval", detail: "Pause and explain the idea in your own words." },
  { id: "practice", title: "Practice", detail: "Try a small example before moving forward." },
];

type Props = { concepts?: KeyConcept[]; onChange?: (concepts: KeyConcept[]) => void };

export function KeyConceptsPanel({ concepts: suppliedConcepts, onChange }: Props) {
  const [internalConcepts, setInternalConcepts] = useState(initialConcepts);
  const [minimized, setMinimized] = useState(false);
  const concepts = suppliedConcepts ?? internalConcepts;

  const update = (id: string, field: "title" | "detail", value: string) => {
    const next = concepts.map((concept) => concept.id === id ? { ...concept, [field]: value } : concept);
    if (!suppliedConcepts) setInternalConcepts(next);
    onChange?.(next);
  };

  return <View style={[styles.panel, minimized && styles.panelMinimized]} accessibilityLabel="Key concepts notes">
    <View style={styles.header}>
      <View><Text style={styles.eyebrow}>YOUR NOTES</Text><Text style={styles.heading}>Key concepts</Text></View>
      <Pressable accessibilityLabel={minimized ? "Expand Key concepts" : "Minimize Key concepts"} accessibilityRole="button" onPress={() => setMinimized((value) => !value)} style={styles.iconButton}>
        <Feather color={tokens.color.greenPrimary} name={minimized ? "maximize-2" : "minus"} size={18} />
      </Pressable>
    </View>
    {!minimized && <View style={styles.list}>
      <Text style={styles.help}>Edit these prompts as you learn. Your notes stay in this workspace.</Text>
      {concepts.map((concept) => <View key={concept.id} style={styles.concept}>
        <TextInput accessibilityLabel="Concept title" onChangeText={(value) => update(concept.id, "title", value)} placeholder="Concept" placeholderTextColor={tokens.color.textSecondary} style={styles.titleInput} value={concept.title} />
        <TextInput accessibilityLabel={`${concept.title || "Concept"} notes`} multiline onChangeText={(value) => update(concept.id, "detail", value)} placeholder="Write a helpful explanation…" placeholderTextColor={tokens.color.textSecondary} style={styles.detailInput} value={concept.detail} />
      </View>)}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  panel: { backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderRadius: tokens.radius.lg, borderWidth: 1, overflow: "hidden" },
  panelMinimized: { alignSelf: "stretch" },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", minHeight: 68, paddingHorizontal: tokens.space[4], paddingVertical: tokens.space[3] },
  eyebrow: { color: tokens.color.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  heading: { color: tokens.color.textPrimary, fontSize: 20, fontWeight: "800", marginTop: 2 },
  iconButton: { alignItems: "center", backgroundColor: tokens.color.greenPale, borderRadius: tokens.radius.pill, height: 36, justifyContent: "center", width: 36 },
  list: { borderTopColor: tokens.color.border, borderTopWidth: 1, gap: tokens.space[2], padding: tokens.space[4] },
  help: { color: tokens.color.textSecondary, fontSize: 12, lineHeight: 18, marginBottom: tokens.space[1] },
  concept: { backgroundColor: "#F7F6F1", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, borderWidth: 1, gap: 3, padding: tokens.space[3] },
  titleInput: { color: tokens.color.textPrimary, fontSize: 14, fontWeight: "800", padding: 0 },
  detailInput: { color: tokens.color.textBody, fontSize: 13, lineHeight: 19, minHeight: 42, padding: 0, textAlignVertical: "top" },
});
