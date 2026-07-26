import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "@/src/theme/tokens";
import { getRoadmap } from "@/features/onboarding/api/onboardingApi";
import { KeyConceptsPanel, type KeyConcept } from "../components/KeyConceptsPanel";
import { StudyRoomInteractiveCanvas } from "../components/StudyRoomInteractiveCanvas";
import { StudyRoomLayout, StudyRoomPanel } from "../components/StudyRoomLayout";

type Chapter = { time: string; title: string; detail: string };
type Stamp = { time: string; label: string };

const chapters: Chapter[] = [
  { time: "02:14", title: "The core idea", detail: "Start with the connection" },
  { time: "07:38", title: "Example problem", detail: "Work through it together" },
  { time: "12:20", title: "Important definition", detail: "One phrase to keep" },
];

export function StudyRoomScreen({ roadmapId }: { roadmapId?: string }) {
  const [showLeft, setShowLeft] = useState(true);
  const [showCanvas, setShowCanvas] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [panelMenuOpen, setPanelMenuOpen] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [progress, setProgress] = useState(0.28);
  const [roadmapConcepts, setRoadmapConcepts] = useState<KeyConcept[] | undefined>();
  const [selectedChapter, setSelectedChapter] = useState(chapters[0].time);
  const [videoTab, setVideoTab] = useState<"chapters" | "notes">("chapters");
  const [videoNote, setVideoNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [stamps, setStamps] = useState<Stamp[]>([
    { time: "02:14", label: "Core idea explained" },
    { time: "07:38", label: "Example problem" },
    { time: "12:20", label: "Important definition" },
  ]);

  const roadmap = useQuery({
    queryKey: ["roadmap", roadmapId],
    queryFn: () => getRoadmap(roadmapId as string),
    enabled: Boolean(roadmapId),
    retry: 2,
  });

  useEffect(() => {
    if (!roadmap.data) return;
    setRoadmapConcepts(roadmap.data.nodes.map((node) => ({
      id: node.id,
      title: node.title,
      detail: node.description ?? node.learningObjectives?.[0] ?? "Add your notes as you study.",
    })));
    const reached = roadmap.data.nodes.filter((node) => node.status !== "locked").length;
    setProgress(Math.max(0.08, reached / roadmap.data.nodes.length));
  }, [roadmap.data]);

  const visibleCount = Number(showLeft) + Number(showCanvas) + Number(showRight);
  const canHide = visibleCount > 1;
  const togglePanel = (panel: "left" | "canvas" | "right") => {
    const visible = panel === "left" ? showLeft : panel === "canvas" ? showCanvas : showRight;
    if (visible && !canHide) return;
    if (panel === "left") setShowLeft(!visible);
    if (panel === "canvas") setShowCanvas(!visible);
    if (panel === "right") setShowRight(!visible);
  };

  const currentChapter = useMemo(() => chapters.find((chapter) => chapter.time === selectedChapter) ?? chapters[0], [selectedChapter]);
  const startOrContinue = () => {
    setSessionActive((active) => !active);
    if (!sessionActive) setProgress((value) => Math.min(0.88, value + 0.12));
  };
  const addStamp = () => setStamps((items) => [...items, { time: selectedChapter, label: `A note from ${selectedChapter}` }]);

  const left = showLeft ? <View style={styles.leftStack}>
    <KeyConceptsPanel concepts={roadmapConcepts} onChange={setRoadmapConcepts} />
    <StudyRoomPanel eyebrow="VIDEO MOMENTS" title="Video stamps" action={<Pressable accessibilityLabel="Add video stamp" onPress={addStamp} style={styles.headerIcon}><Feather color={tokens.color.greenPrimary} name="plus" size={18} /></Pressable>}>
      <View style={styles.stampList}>
        {stamps.map((stamp, index) => <Pressable accessibilityLabel={`Jump to ${stamp.time}: ${stamp.label}`} key={`${stamp.time}-${index}`} onPress={() => setSelectedChapter(stamp.time)} style={styles.stampRow}>
          <Text style={styles.timePill}>{stamp.time}</Text><Text style={styles.stampText}>{stamp.label}</Text><Feather color={tokens.color.greenPrimary} name="corner-up-left" size={15} />
        </Pressable>)}
      </View>
    </StudyRoomPanel>
  </View> : undefined;

  const canvas = showCanvas ? <StudyRoomInteractiveCanvas /> : undefined;

  const right = showRight ? <StudyRoomPanel eyebrow="LEARN AT YOUR PACE" title="Video">
    <View style={styles.videoCover} accessibilityLabel={`Video: ${currentChapter.title}`}>
      <Feather color="#DCE9C8" name="play-circle" size={42} />
      <Text style={styles.videoKicker}>Understanding the</Text><Text style={styles.videoTitle}>core concept</Text>
      <Text style={styles.videoTime}>{selectedChapter}</Text>
    </View>
    <View style={styles.tabs} accessibilityRole="tablist">
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: videoTab === "chapters" }} onPress={() => setVideoTab("chapters")} style={[styles.tab, videoTab === "chapters" && styles.tabActive]}><Text style={[styles.tabText, videoTab === "chapters" && styles.tabTextActive]}>Chapters</Text></Pressable>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: videoTab === "notes" }} onPress={() => setVideoTab("notes")} style={[styles.tab, videoTab === "notes" && styles.tabActive]}><Text style={[styles.tabText, videoTab === "notes" && styles.tabTextActive]}>Notes</Text></Pressable>
    </View>
    {videoTab === "chapters" ? <View style={styles.chapterList}>{chapters.map((chapter) => <Pressable accessibilityLabel={`Play ${chapter.title} at ${chapter.time}`} key={chapter.time} onPress={() => setSelectedChapter(chapter.time)} style={[styles.chapter, selectedChapter === chapter.time && styles.chapterCurrent]}><Text style={styles.timePill}>{chapter.time}</Text><View style={styles.chapterCopy}><Text style={styles.chapterTitle}>{chapter.title}</Text><Text style={styles.chapterDetail}>{chapter.detail}</Text></View><Feather color={tokens.color.greenPrimary} name="play" size={13} /></Pressable>)}</View> : <View style={styles.noteArea}><Text style={styles.noteLabel}>A note for {selectedChapter}</Text><TextInput accessibilityLabel="Video note" multiline onChangeText={setVideoNote} placeholder="Write what clicked for you…" placeholderTextColor={tokens.color.textSecondary} style={styles.noteInput} value={videoNote} /><Pressable accessibilityLabel="Save video note" onPress={() => setSavedNote(videoNote)} style={styles.saveButton}><Text style={styles.saveText}>Save note</Text></Pressable>{savedNote ? <Text style={styles.saved}>Saved for this video moment.</Text> : null}</View>}
  </StudyRoomPanel> : undefined;

  return <SafeAreaView style={styles.safeArea}>
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {panelMenuOpen ? <View style={styles.panelMenu} accessibilityLabel="Panel visibility controls">
        {([ ["left", "Learning lists", showLeft], ["canvas", "Shared canvas", showCanvas], ["right", "Video", showRight] ] as const).map(([id, label, visible]) => <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: visible, disabled: visible && !canHide }} disabled={visible && !canHide} key={id} onPress={() => togglePanel(id)} style={styles.panelMenuRow}><Feather color={tokens.color.greenPrimary} name={visible ? "check-square" : "square"} size={18} /><Text style={styles.panelMenuText}>{label}</Text></Pressable>)}
      </View> : null}
      <StudyRoomLayout canvas={canvas} headerAction={<Pressable accessibilityLabel={sessionActive ? "Pause gentle session" : "Begin a gentle session"} onPress={startOrContinue} style={[styles.sessionButton, sessionActive && styles.sessionButtonActive]}><Feather color={tokens.color.textPrimary} name={sessionActive ? "pause" : "play"} size={16} /><Text style={styles.sessionText}>{sessionActive ? "Pause session" : "Begin a gentle session"}</Text></Pressable>} isSessionActive={sessionActive} left={left} onTogglePanels={() => setPanelMenuOpen((open) => !open)} progress={progress} right={right} />
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: tokens.color.bgApp, flex: 1 }, scroll: { flexGrow: 1 },
  panelMenu: { alignSelf: "flex-end", backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderRadius: tokens.radius.md, borderWidth: 1, gap: 3, marginRight: 24, marginTop: 12, padding: 10, position: "absolute", right: 0, top: 0, zIndex: 20 }, panelMenuRow: { alignItems: "center", flexDirection: "row", gap: 8, minWidth: 185, padding: 7 }, panelMenuText: { color: tokens.color.textPrimary, fontSize: 13, fontWeight: "600" },
  sessionButton: { alignItems: "center", backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderRadius: tokens.radius.sm, borderWidth: 1, flexDirection: "row", gap: 7, paddingHorizontal: 13, paddingVertical: 11 }, sessionButtonActive: { backgroundColor: tokens.color.greenPale, borderColor: "#C8DDAE" }, sessionText: { color: tokens.color.textPrimary, fontSize: 13, fontWeight: "700" },
  leftStack: { flex: 1, gap: 16 }, headerIcon: { alignItems: "center", backgroundColor: tokens.color.greenPale, borderRadius: 18, height: 34, justifyContent: "center", width: 34 }, stampList: { borderTopColor: tokens.color.border, borderTopWidth: 1, padding: tokens.space[3] }, stampRow: { alignItems: "center", borderBottomColor: "#F0EEEA", borderBottomWidth: 1, flexDirection: "row", gap: 8, minHeight: 45 }, stampText: { color: tokens.color.textBody, flex: 1, fontSize: 12 }, timePill: { backgroundColor: tokens.color.greenPale, borderRadius: 99, color: tokens.color.greenPrimary, fontSize: 10, fontWeight: "800", overflow: "hidden", paddingHorizontal: 7, paddingVertical: 4 },
  videoCover: { backgroundColor: "#49604B", marginHorizontal: 16, minHeight: 205, overflow: "hidden", padding: 22, position: "relative" }, videoKicker: { color: "#F4F8EC", fontFamily: "Georgia", fontSize: 18, marginTop: 35 }, videoTitle: { color: "#FFFFFF", fontFamily: "Georgia", fontSize: 25, fontWeight: "700" }, videoTime: { color: "#E6F1D4", fontSize: 11, fontWeight: "700", position: "absolute", right: 16, top: 15 },
  tabs: { borderBottomColor: tokens.color.border, borderBottomWidth: 1, flexDirection: "row", gap: 24, marginHorizontal: 16, marginTop: 17 }, tab: { paddingBottom: 10 }, tabActive: { borderBottomColor: tokens.color.greenPrimary, borderBottomWidth: 2 }, tabText: { color: tokens.color.textSecondary, fontSize: 12, fontWeight: "700" }, tabTextActive: { color: tokens.color.greenPrimary }, chapterList: { padding: 12 }, chapter: { alignItems: "center", borderRadius: tokens.radius.sm, flexDirection: "row", gap: 8, minHeight: 59, paddingHorizontal: 8 }, chapterCurrent: { backgroundColor: tokens.color.greenPale }, chapterCopy: { flex: 1 }, chapterTitle: { color: tokens.color.textPrimary, fontSize: 12, fontWeight: "800" }, chapterDetail: { color: tokens.color.textSecondary, fontSize: 10, marginTop: 3 },
  noteArea: { gap: 9, padding: 16 }, noteLabel: { color: tokens.color.textPrimary, fontSize: 12, fontWeight: "700" }, noteInput: { backgroundColor: tokens.color.bgCanvas, borderColor: tokens.color.border, borderRadius: tokens.radius.sm, borderWidth: 1, color: tokens.color.textBody, minHeight: 126, padding: 10, textAlignVertical: "top" }, saveButton: { alignSelf: "flex-start", backgroundColor: tokens.color.greenPale, borderColor: "#C8DDAE", borderRadius: tokens.radius.sm, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9 }, saveText: { color: tokens.color.greenPrimary, fontSize: 12, fontWeight: "800" }, saved: { color: tokens.color.greenPrimary, fontSize: 11 },
});
