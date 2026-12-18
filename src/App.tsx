import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  BookmarkCheck,
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Grid2x2,
  Minus,
  PaintBucket,
  Pencil,
  Pipette,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Slash,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BeadCanvas } from './components/BeadCanvas';
import { BeadSummaryPanel } from './components/BeadSummaryPanel';
import { ColorPalettePanel } from './components/ColorPalettePanel';
import { ImageImportModal } from './components/ImageImportModal';
import { PresetGallery } from './components/PresetGallery';
import { PrintSheetModal } from './components/PrintSheetModal';
import { PRESET_TEMPLATES } from './data/presets';
import {
  BeadMap,
  BeadTemplate,
  DrawingTool,
  GridLayout,
  MirrorMode,
  TracingUnderlay,
  TrayConfig,
} from './types/beads';
import {
  cellKey,
  floodFillBeads,
  resizeBeadMap,
  shiftBeads,
} from './utils/gridMath';

const STORAGE_SAVED_KEY = 'aquabeads_saved_templates_v1';
const STORAGE_DRAFT_KEY = 'aquabeads_current_draft_v1';

const TRAY_PRESETS: Array<{ label: string; cols: number; rows: number }> = [
  { label: 'ミニ (12×12)', cols: 12, rows: 12 },
  { label: '標準 (16×16)', cols: 16, rows: 16 },
  { label: 'ワイド (20×16)', cols: 20, rows: 16 },
  { label: 'Lトレー (24×24)', cols: 24, rows: 24 },
];

function loadInitialDraft(): BeadTemplate {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BeadTemplate;
      if (parsed && parsed.tray && parsed.beads) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid storage
  }
  return {
    ...PRESET_TEMPLATES[0],
    id: `draft-${Date.now()}`,
    isPreset: false,
  };
}

function loadSavedTemplates(): BeadTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}


interface TraySizeInputProps {
  label: string;
  value: number;
  onCommit: (value: number) => void;
}

// 入力中はローカルstateに保持し、blur / Enter で確定する。
// 入力のたびにクランプすると「24」の途中の「2」が6に丸められてしまうため。
function TraySizeInput({ label, value, onCommit }: TraySizeInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  const commit = () => {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setDraft(null);
      return;
    }
    if (draft === null) return;
    const parsed = Number(draft);
    setDraft(null);
    if (!Number.isFinite(parsed) || draft.trim() === '') return;
    const clamped = Math.max(6, Math.min(32, Math.round(parsed)));
    if (clamped !== value) onCommit(clamped);
  };

  return (
    <label className="text-xs text-slate-600 space-y-1">
      <span>{label}</span>
      <input
        type="number"
        min={6}
        max={32}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            cancelledRef.current = true;
            e.currentTarget.blur();
          }
        }}
        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-md bg-white text-slate-900"
      />
    </label>
  );
}

export default function App() {
  const initialDraft = useMemo(() => loadInitialDraft(), []);

  const [view, setView] = useState<'editor' | 'gallery'>('editor');
  const [templateId, setTemplateId] = useState<string>(initialDraft.id);
  const [title, setTitle] = useState<string>(initialDraft.title);
  const [tray, setTray] = useState<TrayConfig>(initialDraft.tray);
  const [beads, setBeads] = useState<BeadMap>(initialDraft.beads);

  // History for Undo/Redo
  const [history, setHistory] = useState<BeadMap[]>([initialDraft.beads]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const latestBeadsRef = useRef<BeadMap>(beads);
  latestBeadsRef.current = beads;

  // Editor states
  const [activeColorId, setActiveColorId] = useState<string>('s-red');
  const [activeTool, setActiveTool] = useState<DrawingTool>('pen');
  const [mirrorMode, setMirrorMode] = useState<MirrorMode>('none');
  const [showCoordinates, setShowCoordinates] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [highlightedColorId, setHighlightedColorId] = useState<string | null>(
    null
  );
  const [underlay, setUnderlay] = useState<TracingUnderlay | null>(null);

  // Modals & Saved gallery
  const [savedTemplates, setSavedTemplates] = useState<BeadTemplate[]>(() =>
    loadSavedTemplates()
  );
  const [isImageModalOpen, setIsImageModalOpen] = useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const currentTemplate: BeadTemplate = useMemo(
    () => ({
      id: templateId,
      title,
      category: 'カスタム',
      tray,
      beads,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [templateId, title, tray, beads]
  );

  // Persist current draft
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(currentTemplate));
    } catch {
      // ignore storage quota errors
    }
  }, [currentTemplate]);

  // Persist saved list
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedTemplates));
    } catch {
      // ignore
    }
  }, [savedTemplates]);

  const commitHistory = useCallback(
    (nextBeads: BeadMap) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const last = sliced[sliced.length - 1];
        if (last && JSON.stringify(last) === JSON.stringify(nextBeads)) {
          return prev;
        }
        const updated = [...sliced, nextBeads].slice(-50);
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const prevIdx = historyIndex - 1;
    setHistoryIndex(prevIdx);
    setBeads(history[prevIdx]);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setBeads(history[nextIdx]);
  }, [history, historyIndex]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handlePaintCells = useCallback(
    (
      cells: Array<{ row: number; col: number }>,
      colorId: string | null,
      shouldCommit: boolean
    ) => {
      setBeads((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const { row, col } of cells) {
          const k = cellKey(row, col);
          if (colorId === null) {
            if (next[k]) {
              delete next[k];
              changed = true;
            }
          } else if (next[k]?.colorId !== colorId) {
            next[k] = { colorId };
            changed = true;
          }
        }
        if (!changed) return prev;
        if (shouldCommit) {
          commitHistory(next);
        }
        return next;
      });
    },
    [commitHistory]
  );

  const handleStrokeComplete = useCallback(() => {
    commitHistory(latestBeadsRef.current);
  }, [commitHistory]);

  const handleFloodFill = useCallback(
    (row: number, col: number) => {
      const next = floodFillBeads(beads, row, col, activeColorId, tray);
      if (next !== beads) {
        setBeads(next);
        commitHistory(next);
      }
    },
    [beads, activeColorId, tray, commitHistory]
  );

  const handlePickColor = useCallback((colorId: string) => {
    setActiveColorId(colorId);
    setActiveTool('pen');
  }, []);

  const handleUpdateTray = (nextTray: TrayConfig) => {
    setTray(nextTray);
    const resized = resizeBeadMap(beads, nextTray);
    setBeads(resized);
    commitHistory(resized);
  };

  type ShiftDirection =
    | 'left'
    | 'right'
    | 'up'
    | 'down'
    | 'up-left'
    | 'up-right'
    | 'down-left'
    | 'down-right';

  const handleShift = (direction: ShiftDirection) => {
    const shifted = shiftBeads(beads, direction, tray);
    setBeads(shifted);
    commitHistory(shifted);
  };

  const handleClear = () => {
    if (Object.keys(beads).length === 0) return;
    setBeads({});
    commitHistory({});
  };

  // マイ図案に保存済みの内容と一致していなければ「未保存の変更あり」とみなす
  const hasUnsavedChanges = () => {
    if (Object.keys(beads).length === 0) return false;
    const saved = savedTemplates.find((item) => item.id === templateId);
    if (!saved) return true;
    return (
      saved.title !== title ||
      JSON.stringify(saved.tray) !== JSON.stringify(tray) ||
      JSON.stringify(saved.beads) !== JSON.stringify(beads)
    );
  };

  const confirmDiscardUnsaved = (actionLabel: string) => {
    if (!hasUnsavedChanges()) return true;
    return window.confirm(
      `現在の図案にはマイ図案に保存されていない変更があります。${actionLabel}と、この変更は失われます。続けますか？`
    );
  };

  const handleNewBlank = () => {
    if (!confirmDiscardUnsaved('新規作成する')) return;
    setTemplateId(`custom-${Date.now()}`);
    setTitle('あたらしい図案');
    setBeads({});
    setHistory([{}]);
    setHistoryIndex(0);
    setUnderlay(null);
    setView('editor');
  };

  const handleLoadTemplate = (tpl: BeadTemplate) => {
    if (!confirmDiscardUnsaved('別の図案を読み込む')) return;
    const newId = tpl.isPreset ? `custom-${Date.now()}` : tpl.id;
    setTemplateId(newId);
    setTitle(tpl.title);
    setTray(tpl.tray);
    setBeads(tpl.beads);
    setHistory([tpl.beads]);
    setHistoryIndex(0);
    setView('editor');
  };

  const handleSaveToLibrary = () => {
    const entry: BeadTemplate = {
      ...currentTemplate,
      id: templateId.startsWith('preset-') ? `custom-${Date.now()}` : templateId,
      isPreset: false,
      updatedAt: new Date().toISOString(),
    };
    setTemplateId(entry.id);
    setSavedTemplates((prev) => {
      const idx = prev.findIndex((item) => item.id === entry.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = entry;
        return copy;
      }
      return [entry, ...prev];
    });
    setSaveFeedback('マイ図案に保存しました');
    setTimeout(() => setSaveFeedback(null), 2200);
  };

  const handleDeleteSaved = (id: string) => {
    const target = savedTemplates.find((item) => item.id === id);
    const name = target ? `「${target.title}」` : 'この図案';
    if (!window.confirm(`${name}をマイ図案から削除しますか？この操作は取り消せません。`)) {
      return;
    }
    setSavedTemplates((prev) => prev.filter((item) => item.id !== id));
  };

  const toolButtons: Array<{
    id: DrawingTool;
    label: string;
    icon: typeof Pencil;
  }> = [
    { id: 'pen', label: 'ペン', icon: Pencil },
    { id: 'eraser', label: '消す', icon: Eraser },
    { id: 'fill', label: '塗る', icon: PaintBucket },
    { id: 'eyedropper', label: '吸う', icon: Pipette },
    { id: 'line', label: '直線', icon: Slash },
    { id: 'rect', label: '四角', icon: Square },
  ];

  return (
    <div
      className={
        view === 'editor'
          ? 'h-dvh overflow-hidden flex flex-col bg-slate-50 text-slate-900'
          : 'min-h-screen flex flex-col bg-slate-50 text-slate-900'
      }
    >
      {/* Top Bar Contract: [Brand title, 1 line] — [4 nav links] — [1 primary action] */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setView('editor')}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          アクアビーズ図案スタジオ
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setView('editor')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900 ${
              view === 'editor' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            エディタ
          </button>
          <button
            type="button"
            onClick={() => setView('gallery')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900 ${
              view === 'gallery' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            図案集
          </button>
          <button
            type="button"
            onClick={() => setIsImageModalOpen(true)}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900"
          >
            画像変換
          </button>
          <button
            type="button"
            onClick={handleNewBlank}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-slate-900"
          >
            新規作成
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsPrintModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>実寸印刷 / 書き出し</span>
          </button>
        </div>
      </header>

      {/* Mobile quick nav */}
      <div className="no-print md:hidden flex items-center justify-around border-b border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
        <button
          type="button"
          onClick={() => setView('editor')}
          className={`px-2 py-1 ${view === 'editor' ? 'text-sky-700 font-semibold' : ''}`}
        >
          エディタ
        </button>
        <button
          type="button"
          onClick={() => setView('gallery')}
          className={`px-2 py-1 ${view === 'gallery' ? 'text-sky-700 font-semibold' : ''}`}
        >
          図案集
        </button>
        <button
          type="button"
          onClick={() => setIsImageModalOpen(true)}
          className="px-2 py-1"
        >
          画像変換
        </button>
        <button type="button" onClick={handleNewBlank} className="px-2 py-1">
          新規作成
        </button>
      </div>

      {view === 'gallery' ? (
        <main className="flex-1 no-print">
          <PresetGallery
            presets={PRESET_TEMPLATES}
            savedTemplates={savedTemplates}
            onLoadTemplate={handleLoadTemplate}
            onDeleteSaved={handleDeleteSaved}
            onImportJson={handleLoadTemplate}
          />
        </main>
      ) : (
        <div className="no-print flex-1 min-h-0 flex flex-col">
          {/* Workspace Toolbar */}
          <div className="shrink-0 bg-white border-b border-slate-200 px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Title + Save */}
            <div className="flex items-center gap-2 min-w-0">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="図案のタイトル"
                placeholder="図案タイトルを入力"
                className="w-44 sm:w-56 px-2.5 py-1.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 focus:bg-white"
              />
              <button
                type="button"
                onClick={handleSaveToLibrary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-sky-600" />
                <span>保存</span>
              </button>
              {saveFeedback && (
                <span className="text-xs text-emerald-700 font-medium whitespace-nowrap">
                  {saveFeedback}
                </span>
              )}
            </div>

            {/* Drawing Tools */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
                {toolButtons.map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTool(tool.id)}
                      title={tool.label}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{tool.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mirror Mode */}
              <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    setMirrorMode((m) =>
                      m === 'horizontal'
                        ? 'none'
                        : m === 'both'
                        ? 'vertical'
                        : m === 'vertical'
                        ? 'both'
                        : 'horizontal'
                    )
                  }
                  title="左右対称ミラー"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mirrorMode === 'horizontal' || mirrorMode === 'both'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">左右対称</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMirrorMode((m) =>
                      m === 'vertical'
                        ? 'none'
                        : m === 'both'
                        ? 'horizontal'
                        : m === 'horizontal'
                        ? 'both'
                        : 'vertical'
                    )
                  }
                  title="上下対称ミラー"
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mirrorMode === 'vertical' || mirrorMode === 'both'
                      ? 'bg-white text-sky-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FlipVertical2 className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">上下対称</span>
                </button>
              </div>

              {/* Undo / Redo / Clear */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  title="元に戻す (Ctrl+Z)"
                  aria-label="元に戻す"
                  className="p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  title="やり直す (Ctrl+Shift+Z)"
                  aria-label="やり直す"
                  className="p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  title="ボードをすべて消去"
                  aria-label="全消去"
                  className="p-2 text-slate-600 hover:text-rose-600 border border-slate-200 rounded-lg bg-white hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* View options & Zoom */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCoordinates((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showCoordinates
                    ? 'border-sky-600 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>目盛り</span>
              </button>

              <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
                  aria-label="縮小"
                  className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="px-2 text-xs font-mono tabular-nums text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                  aria-label="拡大"
                  className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 3-Column Studio Body */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:h-full lg:overflow-hidden">
            {/* Left Sidebar: Tray Config & Color Palette */}
            <aside className="lg:col-span-3 xl:col-span-3 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 space-y-6 lg:h-full lg:min-h-0 overflow-y-auto">
              <ColorPalettePanel
                activeColorId={activeColorId}
                onSelectColor={(id) => {
                  setActiveColorId(id);
                  if (activeTool === 'eraser' || activeTool === 'eyedropper') {
                    setActiveTool('pen');
                  }
                }}
              />

              {/* Tray Geometry Config */}
              <div className="pt-5 border-t border-slate-200 space-y-3">
                <h3 className="text-xs font-semibold text-slate-900">
                  トレー配列・サイズ
                </h3>

                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'hex', label: '六角配列 (標準)' },
                      { id: 'square', label: '四角配列' },
                    ] as Array<{ id: GridLayout; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleUpdateTray({ ...tray, layout: opt.id })
                      }
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        tray.layout === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {TRAY_PRESETS.map((p) => {
                    const isMatch =
                      tray.cols === p.cols && tray.rows === p.rows;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          handleUpdateTray({
                            ...tray,
                            cols: p.cols,
                            rows: p.rows,
                          })
                        }
                        className={`px-2 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap truncate cursor-pointer ${
                          isMatch
                            ? 'border-sky-600 bg-sky-50 text-sky-900 font-medium'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <TraySizeInput
                    label="横 (列数)"
                    value={tray.cols}
                    onCommit={(cols) => handleUpdateTray({ ...tray, cols })}
                  />
                  <TraySizeInput
                    label="縦 (行数)"
                    value={tray.rows}
                    onCommit={(rows) => handleUpdateTray({ ...tray, rows })}
                  />
                </div>
              </div>

              {/* Nudge Position */}
              <div className="pt-5 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900">
                    図案の位置を1マス移動
                  </h3>
                </div>
                {tray.layout === 'hex' ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      {
                        direction: 'up-left' as const,
                        label: '左上へ移動',
                        icon: ArrowUpLeft,
                      },
                      {
                        direction: 'up-right' as const,
                        label: '右上へ移動',
                        icon: ArrowUpRight,
                      },
                      {
                        direction: 'left' as const,
                        label: '左へ移動',
                        icon: ArrowLeft,
                      },
                      {
                        direction: 'right' as const,
                        label: '右へ移動',
                        icon: ArrowRight,
                      },
                      {
                        direction: 'down-left' as const,
                        label: '左下へ移動',
                        icon: ArrowDownLeft,
                      },
                      {
                        direction: 'down-right' as const,
                        label: '右下へ移動',
                        icon: ArrowDownRight,
                      },
                    ].map(({ direction, label, icon: Icon }) => (
                      <button
                        key={direction}
                        type="button"
                        onClick={() => handleShift(direction)}
                        aria-label={label}
                        className="flex items-center justify-center py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleShift('left')}
                      aria-label="左へ移動"
                      className="flex items-center justify-center py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShift('up')}
                      aria-label="上へ移動"
                      className="flex items-center justify-center py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShift('down')}
                      aria-label="下へ移動"
                      className="flex items-center justify-center py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShift('right')}
                      aria-label="右へ移動"
                      className="flex items-center justify-center py-1.5 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Tracing Underlay Quick Controls if loaded */}
              {underlay && (
                <div className="pt-5 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">
                      トレーシング下絵
                    </h3>
                    <button
                      type="button"
                      onClick={() => setUnderlay(null)}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      削除
                    </button>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={underlay.visible}
                      onChange={(e) =>
                        setUnderlay({ ...underlay, visible: e.target.checked })
                      }
                      className="rounded border-slate-300 text-sky-600"
                    />
                    <span>下絵を表示</span>
                  </label>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>濃さ</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(underlay.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={0.85}
                      step={0.05}
                      value={underlay.opacity}
                      onChange={(e) =>
                        setUnderlay({
                          ...underlay,
                          opacity: Number(e.target.value),
                        })
                      }
                      className="w-full accent-sky-600"
                    />
                  </div>
                </div>
              )}
            </aside>

            {/* Center Viewport: Bead Tray Canvas */}
            <main className="lg:col-span-6 xl:col-span-6 bg-slate-100/70 flex flex-col items-center justify-start overflow-auto lg:h-full lg:min-h-0 p-4">
              <BeadCanvas
                tray={tray}
                beads={beads}
                activeColorId={activeColorId}
                activeTool={activeTool}
                mirrorMode={mirrorMode}
                showCoordinates={showCoordinates}
                zoom={zoom}
                highlightedColorId={highlightedColorId}
                underlay={underlay}
                onPaintCells={handlePaintCells}
                onFloodFill={handleFloodFill}
                onPickColor={handlePickColor}
                onStrokeComplete={handleStrokeComplete}
              />
              <p className="mt-2 text-xs text-slate-500 text-center">
                左クリック・ドラッグで配置
                <span className="mx-2" aria-hidden="true">·</span>
                右クリックで消去
                <span className="mx-2" aria-hidden="true">·</span>
                印刷時は 1ビーズ = 5.0mm の実寸出力に対応
              </p>
            </main>

            {/* Right Sidebar: Live Bead Inventory & Quick Actions */}
            <aside className="lg:col-span-3 xl:col-span-3 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-5 space-y-6 lg:h-full lg:min-h-0 overflow-y-auto">
              <BeadSummaryPanel
                beads={beads}
                highlightedColorId={highlightedColorId}
                onHighlightColor={setHighlightedColorId}
                onSelectColor={(id) => {
                  setActiveColorId(id);
                  setActiveTool('pen');
                }}
              />

              <div className="pt-5 border-t border-slate-200 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-900">
                  図案の作り方ガイド
                </h3>
                <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
                  <li>
                    1. 六角配列は標準のアクアビーズトレーと同じ千鳥配置です。
                  </li>
                  <li>
                    2. 右上の「画像変換」から手持ちの写真やイラストを自動変換できます。
                  </li>
                  <li>
                    3. 完成したら「実寸印刷」で 100% 倍率印刷すると透明トレーの下敷きとしてそのまま使えます。
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    const preset = PRESET_TEMPLATES[0];
                    handleLoadTemplate(preset);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>サンプル図案（いちご）に戻す</span>
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Modals */}
      <ImageImportModal
        isOpen={isImageModalOpen}
        tray={tray}
        onClose={() => setIsImageModalOpen(false)}
        onApplyBeads={(converted) => {
          setBeads(converted);
          commitHistory(converted);
          setView('editor');
        }}
        onApplyUnderlay={(newUnderlay) => {
          setUnderlay(newUnderlay);
          setView('editor');
        }}
      />

      <PrintSheetModal
        isOpen={isPrintModalOpen}
        template={currentTemplate}
        onClose={() => setIsPrintModalOpen(false)}
      />
    </div>
  );
}
