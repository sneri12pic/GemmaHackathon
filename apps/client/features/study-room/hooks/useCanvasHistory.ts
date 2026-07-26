import { useCallback, useEffect, useReducer } from "react";
import { Platform } from "react-native";

export type CanvasTool = "select" | "draw" | "note" | "text";

export type Point = { x: number; y: number };

export type Stroke = { id: string; points: Point[]; color: string; width: number };

export type CanvasItem = {
  id: string;
  kind: "note" | "text";
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
};

export type CanvasSnapshot = { items: CanvasItem[]; strokes: Stroke[] };

type HistoryState = { past: CanvasSnapshot[]; present: CanvasSnapshot; future: CanvasSnapshot[] };
type HistoryAction =
  | { type: "commit"; snapshot: CanvasSnapshot }
  | { type: "undo" }
  | { type: "redo" };

const cloneSnapshot = (snapshot: CanvasSnapshot): CanvasSnapshot => ({
  items: snapshot.items.map((item) => ({ ...item })),
  strokes: snapshot.strokes.map((stroke) => ({ ...stroke, points: stroke.points.map((point) => ({ ...point })) })),
});

function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  if (action.type === "commit") {
    return { past: [...state.past, cloneSnapshot(state.present)], present: cloneSnapshot(action.snapshot), future: [] };
  }
  if (action.type === "undo" && state.past.length) {
    const previous = state.past[state.past.length - 1];
    return { past: state.past.slice(0, -1), present: cloneSnapshot(previous), future: [cloneSnapshot(state.present), ...state.future] };
  }
  if (action.type === "redo" && state.future.length) {
    const next = state.future[0];
    return { past: [...state.past, cloneSnapshot(state.present)], present: cloneSnapshot(next), future: state.future.slice(1) };
  }
  return state;
}

/**
 * Transactional canvas history. Draft pointer movements deliberately do not enter the
 * stack; one completed stroke, edit, move, resize, or insertion is exactly one undo step.
 */
export function useCanvasHistory(initialSnapshot: CanvasSnapshot) {
  const [state, dispatch] = useReducer(historyReducer, {
    past: [],
    present: cloneSnapshot(initialSnapshot),
    future: [],
  });

  const commit = useCallback((snapshot: CanvasSnapshot) => dispatch({ type: "commit", snapshot }), []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      // Let native text inputs manage their own character-level undo. Canvas actions
      // remain available whenever focus is on the canvas or one of its controls.
      if (tagName === "input" || tagName === "textarea" || target?.isContentEditable) return;
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      } else if (event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo]);

  return { snapshot: state.present, commit, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}
