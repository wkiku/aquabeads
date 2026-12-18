import { BeadMap, TrayConfig } from '../types/beads';
import { cellKey, resizeBeadMap } from './gridMath';

/**
 * エディタの図案状態と Undo/Redo 履歴。
 * 履歴の単位は beads だけでなく tray も含むスナップショットにし、
 * トレーサイズ変更後に Undo しても図案とトレーが食い違わないようにする。
 * 状態遷移はすべて純粋な reducer で行い、updater 内の副作用をなくす。
 */
export interface EditorSnapshot {
  beads: BeadMap;
  tray: TrayConfig;
}

export interface EditorState {
  beads: BeadMap;
  tray: TrayConfig;
  history: EditorSnapshot[];
  historyIndex: number;
}

export type EditorAction =
  | {
      type: 'paint';
      cells: Array<{ row: number; col: number }>;
      colorId: string | null;
      commit: boolean;
    }
  | { type: 'commitCurrent' }
  | { type: 'setBeads'; beads: BeadMap }
  | { type: 'updateTray'; tray: TrayConfig }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; beads: BeadMap; tray: TrayConfig };

const HISTORY_LIMIT = 50;

export function createEditorState(snapshot: EditorSnapshot): EditorState {
  return {
    beads: snapshot.beads,
    tray: snapshot.tray,
    history: [snapshot],
    historyIndex: 0,
  };
}

function snapshotsEqual(a: EditorSnapshot, b: EditorSnapshot): boolean {
  return (
    a.tray.cols === b.tray.cols &&
    a.tray.rows === b.tray.rows &&
    a.tray.layout === b.tray.layout &&
    JSON.stringify(a.beads) === JSON.stringify(b.beads)
  );
}

function commitSnapshot(
  state: EditorState,
  snapshot: EditorSnapshot
): EditorState {
  const sliced = state.history.slice(0, state.historyIndex + 1);
  const last = sliced[sliced.length - 1];
  if (last && snapshotsEqual(last, snapshot)) {
    return { ...state, beads: snapshot.beads, tray: snapshot.tray };
  }
  const history = [...sliced, snapshot].slice(-HISTORY_LIMIT);
  return {
    beads: snapshot.beads,
    tray: snapshot.tray,
    history,
    historyIndex: history.length - 1,
  };
}

export function editorReducer(
  state: EditorState,
  action: EditorAction
): EditorState {
  switch (action.type) {
    case 'paint': {
      let changed = false;
      const next = { ...state.beads };
      for (const { row, col } of action.cells) {
        const k = cellKey(row, col);
        if (action.colorId === null) {
          if (next[k]) {
            delete next[k];
            changed = true;
          }
        } else if (next[k]?.colorId !== action.colorId) {
          next[k] = { colorId: action.colorId };
          changed = true;
        }
      }
      if (!changed) return state;
      if (action.commit) {
        return commitSnapshot(state, { beads: next, tray: state.tray });
      }
      return { ...state, beads: next };
    }
    case 'commitCurrent':
      return commitSnapshot(state, { beads: state.beads, tray: state.tray });
    case 'setBeads':
      return commitSnapshot(state, { beads: action.beads, tray: state.tray });
    case 'updateTray': {
      const resized = resizeBeadMap(state.beads, action.tray);
      return commitSnapshot(state, { beads: resized, tray: action.tray });
    }
    case 'undo': {
      if (state.historyIndex <= 0) return state;
      const historyIndex = state.historyIndex - 1;
      const snapshot = state.history[historyIndex];
      return {
        ...state,
        beads: snapshot.beads,
        tray: snapshot.tray,
        historyIndex,
      };
    }
    case 'redo': {
      if (state.historyIndex >= state.history.length - 1) return state;
      const historyIndex = state.historyIndex + 1;
      const snapshot = state.history[historyIndex];
      return {
        ...state,
        beads: snapshot.beads,
        tray: snapshot.tray,
        historyIndex,
      };
    }
    case 'reset':
      return createEditorState({ beads: action.beads, tray: action.tray });
  }
}
