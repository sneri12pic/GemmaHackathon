import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { tokens } from "@/src/theme/tokens";
import { BunnyBoulderProgress } from "./BunnyBoulderProgress";

type Slot = ReactNode;

type Props = {
  left?: Slot;
  canvas?: Slot;
  right?: Slot;
  progress?: number;
  isSessionActive?: boolean;
  onTogglePanels?: () => void;
  headerAction?: Slot;
};

/** Visual desktop shell. Feature components own the contents of each slot. */
export function StudyRoomLayout({ left, canvas, right, progress, isSessionActive, onTogglePanels, headerAction }: Props) {
  const { width } = useWindowDimensions();
  const isCompact = width < 1180;

  return (
    <View style={styles.page}>
      <View style={[styles.header, isCompact && styles.headerCompact]}>
        <View style={styles.intro}>
          <Feather color="#5C913B" name="feather" size={26} />
          <View style={styles.introCopy}>
            <Text style={styles.title}>Study Room</Text>
            <Text style={styles.subtitle}>Keep going, one step at a time.</Text>
          </View>
        </View>
        {!isCompact && <BunnyBoulderProgress isSessionActive={isSessionActive} progress={progress} />}
        <View style={styles.headerActions}>
          {onTogglePanels && <Pressable accessibilityLabel="Toggle workspace panels" accessibilityRole="button" onPress={onTogglePanels} style={styles.toggleButton}>
            <Feather color={tokens.color.textPrimary} name="sliders" size={18} />
            <Text style={styles.toggleLabel}>Toggle panels</Text>
          </Pressable>}
          {headerAction}
        </View>
      </View>
      {isCompact && <BunnyBoulderProgress isSessionActive={isSessionActive} progress={progress} />}
      <View style={[styles.grid, isCompact && styles.gridCompact]}>
        {left && <View style={[styles.slot, styles.leftSlot]}>{left}</View>}
        {canvas && <View style={[styles.slot, styles.canvasSlot]}>{canvas}</View>}
        {right && <View style={[styles.slot, styles.rightSlot]}>{right}</View>}
      </View>
    </View>
  );
}

type PanelProps = { title: string; eyebrow?: string; children: ReactNode; action?: ReactNode; style?: object };

/** A shared paper-like panel used by the study-room feature components. */
export function StudyRoomPanel({ title, eyebrow, children, action, style }: PanelProps) {
  return <View style={[styles.panel, style]}>
    <View style={styles.panelHeader}>
      <View><>{eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}</><Text style={styles.panelTitle}>{title}</Text></View>
      {action}
    </View>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  page: { backgroundColor: tokens.color.bgApp, flex: 1, padding: 24, width: "100%" },
  header: { alignItems: "center", flexDirection: "row", gap: 24, minHeight: 112, marginBottom: 20 },
  headerCompact: { alignItems: "flex-start", flexWrap: "wrap", gap: 14, minHeight: 0 },
  intro: { alignItems: "flex-start", flexDirection: "row", gap: 9, minWidth: 224 },
  introCopy: { gap: 4 },
  title: { color: tokens.color.textPrimary, fontFamily: "Georgia", fontSize: 34, fontWeight: "600", letterSpacing: -1.1, lineHeight: 40 },
  subtitle: { color: tokens.color.textSecondary, fontSize: 13, lineHeight: 19 },
  headerActions: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "flex-end", minWidth: 148 },
  toggleButton: { alignItems: "center", backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderRadius: tokens.radius.sm, borderWidth: 1, flexDirection: "row", gap: 7, paddingHorizontal: 13, paddingVertical: 11 },
  toggleLabel: { color: tokens.color.textPrimary, fontSize: 13, fontWeight: "700" },
  grid: { alignItems: "stretch", flex: 1, flexDirection: "row", gap: 16, minHeight: 620 },
  gridCompact: { flexDirection: "column" },
  slot: { minWidth: 0 },
  leftSlot: { flex: 0.9 }, canvasSlot: { flex: 2.1 }, rightSlot: { flex: 1.25 },
  panel: { backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderRadius: tokens.radius.lg, borderWidth: 1, minWidth: 0, overflow: "hidden" },
  panelHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", minHeight: 66, paddingHorizontal: 20, paddingVertical: 12 },
  eyebrow: { color: "#9A9C97", fontSize: 11, fontWeight: "600", lineHeight: 15, marginBottom: 2 },
  panelTitle: { color: tokens.color.textPrimary, fontFamily: "Georgia", fontSize: 20, fontWeight: "600", letterSpacing: -0.35, lineHeight: 26 }
});
