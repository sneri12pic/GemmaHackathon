import { Feather } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutChangeEvent, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { tokens } from "@/src/theme/tokens";
import { CanvasItem, CanvasSnapshot, CanvasTool, Point, Stroke, useCanvasHistory } from "../hooks/useCanvasHistory";

const initialSnapshot: CanvasSnapshot = {
  items: [{ id: "starter-note", kind: "note", text: "Connect the pieces\nwith your own words.", x: 96, y: 92, width: 210, height: 146, color: "#FFF3C9" }],
  strokes: [],
};

const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const pointPath = (points: Point[]) => points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));

type CanvasSize = { width: number; height: number };
type Props = { initialState?: CanvasSnapshot; onChange?: (state: CanvasSnapshot) => void };

export function StudyRoomInteractiveCanvas({ initialState = initialSnapshot, onChange }: Props) {
  const history = useCanvasHistory(initialState);
  const [tool, setTool] = useState<CanvasTool>("select");
  const [draftStroke, setDraftStroke] = useState<Stroke | null>(null);
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 760, height: 570 });
  const drawing = useRef(false);

  const commit = (snapshot: CanvasSnapshot) => history.commit(snapshot);

  useEffect(() => {
    onChange?.(history.snapshot);
  }, [history.snapshot, onChange]);
  const addItem = (kind: CanvasItem["kind"]) => {
    const offset = history.snapshot.items.length * 18;
    const item: CanvasItem = kind === "note"
      ? { id: id(), kind, text: "A new connection…", x: 90 + offset, y: 82 + offset, width: 210, height: 142, color: "#EEE7F7" }
      : { id: id(), kind, text: "Write a thought…", x: 112 + offset, y: 100 + offset, width: 260, height: 110, color: "#FFFFFF" };
    commit({ ...history.snapshot, items: [...history.snapshot.items, item] });
    setTool("select");
  };

  const updateItem = (idToUpdate: string, patch: Partial<CanvasItem>) => {
    commit({ ...history.snapshot, items: history.snapshot.items.map((item) => item.id === idToUpdate ? { ...item, ...patch } : item) });
  };

  const canvasResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => tool === "draw",
    onMoveShouldSetPanResponder: () => tool === "draw",
    onPanResponderGrant: (event) => {
      if (tool !== "draw") return;
      drawing.current = true;
      const { locationX, locationY } = event.nativeEvent;
      setDraftStroke({ id: id(), color: tokens.color.greenPrimary, width: 3, points: [{ x: locationX, y: locationY }] });
    },
    onPanResponderMove: (event) => {
      if (!drawing.current) return;
      const { locationX, locationY } = event.nativeEvent;
      setDraftStroke((stroke) => stroke ? { ...stroke, points: [...stroke.points, { x: locationX, y: locationY }] } : stroke);
    },
    onPanResponderRelease: () => {
      drawing.current = false;
      setDraftStroke((stroke) => {
        if (stroke && stroke.points.length > 1) commit({ ...history.snapshot, strokes: [...history.snapshot.strokes, stroke] });
        return null;
      });
    },
    onPanResponderTerminate: () => { drawing.current = false; setDraftStroke(null); },
  }), [history.snapshot, tool]);

  const onCanvasLayout = (event: LayoutChangeEvent) => setCanvasSize(event.nativeEvent.layout);

  return <View style={styles.panel} accessibilityLabel="Shared canvas">
    <View style={styles.header}><View><Text style={styles.eyebrow}>MAKE IT YOUR OWN</Text><Text style={styles.heading}>Shared Canvas</Text></View><Text style={styles.hint}>Ctrl/Cmd + Z</Text></View>
    <View style={styles.toolbar} accessibilityRole="toolbar">
      <ToolButton active={tool === "select"} icon="mouse-pointer" label="Move" onPress={() => setTool("select")} />
      <ToolButton active={tool === "draw"} icon="edit-3" label="Draw" onPress={() => setTool("draw")} />
      <ToolButton icon="file-text" label="Sticker" onPress={() => addItem("note")} />
      <ToolButton icon="type" label="Text" onPress={() => addItem("text")} />
      <View style={styles.toolbarSpacer} />
      <ToolButton disabled={!history.canUndo} icon="corner-up-left" label="Undo" onPress={history.undo} />
      <ToolButton disabled={!history.canRedo} icon="corner-up-right" label="Redo" onPress={history.redo} />
    </View>
    <View {...canvasResponder.panHandlers} onLayout={onCanvasLayout} style={[styles.stage, tool === "draw" && styles.stageDrawing]}>
      <Svg height={canvasSize.height} pointerEvents="none" style={StyleSheet.absoluteFill} width={canvasSize.width}>
        {history.snapshot.strokes.map((stroke) => <Path d={pointPath(stroke.points)} key={stroke.id} stroke={stroke.color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={stroke.width} />)}
        {draftStroke && <Path d={pointPath(draftStroke.points)} stroke={draftStroke.color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={draftStroke.width} />}
      </Svg>
      {history.snapshot.items.map((item) => <CanvasItemCard canvasSize={canvasSize} item={item} key={item.id} onCommit={updateItem} selectable={tool === "select"} />)}
      {!history.snapshot.items.length && !history.snapshot.strokes.length && <Text style={styles.empty}>Select a tool, then make this page yours.</Text>}
    </View>
  </View>;
}

function ToolButton({ active, disabled, icon, label, onPress }: { active?: boolean; disabled?: boolean; icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void }) {
  return <Pressable accessibilityLabel={label} accessibilityRole="button" accessibilityState={{ disabled, selected: active }} disabled={disabled} onPress={onPress} style={[styles.toolButton, active && styles.toolButtonActive, disabled && styles.toolButtonDisabled]}><Feather color={active ? tokens.color.greenPrimary : tokens.color.textSecondary} name={icon} size={18} /><Text style={[styles.toolLabel, active && styles.toolLabelActive]}>{label}</Text></Pressable>;
}

function CanvasItemCard({ canvasSize, item, onCommit, selectable }: { canvasSize: CanvasSize; item: CanvasItem; onCommit: (id: string, patch: Partial<CanvasItem>) => void; selectable: boolean }) {
  const origin = useRef({ x: item.x, y: item.y, width: item.width, height: item.height });
  const [preview, setPreview] = useState<Partial<CanvasItem> | null>(null);
  const previewRef = useRef<Partial<CanvasItem> | null>(null);
  const [draftText, setDraftText] = useState(item.text);
  const setItemPreview = (next: Partial<CanvasItem> | null) => {
    previewRef.current = next;
    setPreview(next);
  };

  useEffect(() => setDraftText(item.text), [item.text]);

  const current = { ...item, ...preview };
  const dragResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => selectable,
    onMoveShouldSetPanResponder: () => selectable,
    onPanResponderGrant: () => { origin.current = { x: item.x, y: item.y, width: item.width, height: item.height }; },
    onPanResponderMove: (_event, gesture) => setItemPreview({ x: clamp(origin.current.x + gesture.dx, 0, Math.max(0, canvasSize.width - item.width)), y: clamp(origin.current.y + gesture.dy, 0, Math.max(0, canvasSize.height - item.height)) }),
    onPanResponderRelease: () => { if (previewRef.current) onCommit(item.id, previewRef.current); setItemPreview(null); },
    onPanResponderTerminate: () => setItemPreview(null),
  }), [canvasSize.height, canvasSize.width, item, onCommit, selectable]);
  const resizeResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => selectable,
    onMoveShouldSetPanResponder: () => selectable,
    onPanResponderGrant: () => { origin.current = { x: item.x, y: item.y, width: item.width, height: item.height }; },
    onPanResponderMove: (_event, gesture) => setItemPreview({ width: clamp(origin.current.width + gesture.dx, 130, Math.max(130, canvasSize.width - item.x)), height: clamp(origin.current.height + gesture.dy, 92, Math.max(92, canvasSize.height - item.y)) }),
    onPanResponderRelease: () => { if (previewRef.current) onCommit(item.id, previewRef.current); setItemPreview(null); },
    onPanResponderTerminate: () => setItemPreview(null),
  }), [canvasSize.height, canvasSize.width, item, onCommit, selectable]);

  return <View style={[styles.canvasItem, { backgroundColor: current.color, height: current.height, left: current.x, top: current.y, width: current.width }, item.kind === "text" && styles.textItem]}>
    <View {...dragResponder.panHandlers} style={styles.dragHandle}><Feather color={tokens.color.textSecondary} name="move" size={15} /><Text style={styles.dragHint}>Drag</Text></View>
    <TextInput accessibilityLabel={item.kind === "note" ? "Sticker text" : "Canvas text"} multiline onBlur={() => { if (draftText !== item.text) onCommit(item.id, { text: draftText }); }} onChangeText={setDraftText} style={[styles.itemInput, item.kind === "text" && styles.textInput]} value={draftText} />
    {selectable && <View {...resizeResponder.panHandlers} accessibilityLabel="Resize sticker" style={styles.resizeHandle}><Feather color="#FFFFFF" name="maximize-2" size={13} /></View>}
  </View>;
}

const styles = StyleSheet.create({
  panel: { backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderRadius: tokens.radius.lg, borderWidth: 1, flex: 1, minHeight: 600, overflow: "hidden" },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", minHeight: 68, paddingHorizontal: tokens.space[5], paddingVertical: tokens.space[3] },
  eyebrow: { color: tokens.color.textSecondary, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 }, heading: { color: tokens.color.textPrimary, fontSize: 21, fontWeight: "800", marginTop: 2 }, hint: { color: tokens.color.textSecondary, fontSize: 12 },
  toolbar: { alignItems: "center", borderBottomColor: tokens.color.border, borderBottomWidth: 1, flexDirection: "row", gap: 4, paddingHorizontal: tokens.space[3], paddingVertical: tokens.space[2] }, toolbarSpacer: { flex: 1 },
  toolButton: { alignItems: "center", borderRadius: tokens.radius.sm, flexDirection: "row", gap: 5, minHeight: 36, paddingHorizontal: 8 }, toolButtonActive: { backgroundColor: tokens.color.greenPale }, toolButtonDisabled: { opacity: 0.38 }, toolLabel: { color: tokens.color.textSecondary, fontSize: 12, fontWeight: "700" }, toolLabelActive: { color: tokens.color.greenPrimary },
  stage: { backgroundColor: tokens.color.bgCanvas, flex: 1, margin: tokens.space[4], minHeight: 470, overflow: "hidden", position: "relative" }, stageDrawing: { cursor: "pointer" }, empty: { color: tokens.color.textSecondary, fontSize: 15, left: 28, position: "absolute", top: 28 },
  canvasItem: { borderColor: "rgba(93, 83, 42, 0.18)", borderRadius: tokens.radius.sm, borderWidth: 1, elevation: 2, overflow: "visible", padding: tokens.space[3], position: "absolute", shadowColor: "#203026", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8 }, textItem: { borderColor: tokens.color.border, shadowOpacity: 0.06 },
  dragHandle: { alignItems: "center", flexDirection: "row", gap: 4, marginBottom: 2, paddingBottom: 3 }, dragHint: { color: tokens.color.textSecondary, fontSize: 10, fontWeight: "700" }, itemInput: { color: tokens.color.textPrimary, flex: 1, fontSize: 17, lineHeight: 23, minHeight: 66, padding: 0, textAlignVertical: "top" }, textInput: { fontSize: 19, fontWeight: "600" },
  resizeHandle: { alignItems: "center", backgroundColor: tokens.color.greenPrimary, borderRadius: 8, bottom: -7, height: 22, justifyContent: "center", position: "absolute", right: -7, width: 22 },
});
