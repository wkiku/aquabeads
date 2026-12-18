import React, { useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { PALETTE_MAP } from '../data/palette';
import { BeadTemplate } from '../types/beads';
import {
  cellKey,
  getBoardDimensionsUnits,
  getCellCenterUnits,
  getRowColCount,
} from '../utils/gridMath';
import { validateBeadTemplate } from '../utils/templateValidation';
import { BeadGraphic } from './BeadGraphic';

interface PresetGalleryProps {
  presets: BeadTemplate[];
  savedTemplates: BeadTemplate[];
  onLoadTemplate: (template: BeadTemplate) => void;
  onDeleteSaved: (id: string) => void;
  onImportJson: (template: BeadTemplate) => void;
}

const TemplateMiniPreview: React.FC<{ template: BeadTemplate }> = ({
  template,
}) => {
  const board = getBoardDimensionsUnits(template.tray);
  return (
    <svg
      viewBox={`0 0 ${board.width + 0.8} ${board.height + 0.8}`}
      className="w-full h-40 bg-slate-50 rounded-lg border border-slate-200/80"
    >
      {Array.from({ length: template.tray.rows }).map((_, r) => {
        const cols = getRowColCount(r, template.tray);
        return Array.from({ length: cols }).map((__, c) => {
          const cell = template.beads[cellKey(r, c)];
          if (!cell) return null;
          const color = PALETTE_MAP[cell.colorId];
          if (!color) return null;
          const center = getCellCenterUnits(r, c, template.tray.layout);
          return (
            <BeadGraphic
              key={`${r}-${c}`}
              cx={center.x + 0.4}
              cy={center.y + 0.4}
              radius={0.45}
              color={color}
            />
          );
        });
      })}
    </svg>
  );
};

export const PresetGallery: React.FC<PresetGalleryProps> = ({
  presets,
  savedTemplates,
  onLoadTemplate,
  onDeleteSaved,
  onImportJson,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'presets' | 'saved'>('all');
  const [importError, setImportError] = useState<string | null>(null);

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const validated = validateBeadTemplate(
          JSON.parse(String(reader.result))
        );
        if (!validated) {
          throw new Error('無効なファイル形式です');
        }
        onImportJson({
          ...validated,
          id: `custom-${Date.now()}`,
          isPreset: false,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        setImportError('図案JSONファイルの読み込みに失敗しました。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const showSaved = filterTab === 'all' || filterTab === 'saved';
  const showPresets = filterTab === 'all' || filterTab === 'presets';

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            図案ギャラリー
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            サンプル図案をベースに編集したり、保存したマイ図案を呼び出せます
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'すべて' },
                { id: 'presets', label: 'サンプル' },
                { id: 'saved', label: `マイ保存 (${savedTemplates.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>JSON読込</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleJsonUpload}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {importError && (
        <div className="px-4 py-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
          {importError}
        </div>
      )}

      {showSaved && (
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            保存したマイ図案
          </h2>
          {savedTemplates.length === 0 ? (
            <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
              まだ保存された図案はありません。エディタで作成した図案を「保存」するとここに並びます。
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {savedTemplates.map((tpl) => {
                const count = Object.keys(tpl.beads).length;
                return (
                  <div
                    key={tpl.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
                  >
                    <TemplateMiniPreview template={tpl} />
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 truncate">
                          {tpl.title}
                        </h3>
                        <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          {tpl.tray.cols}×{tpl.tray.rows}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-sans">
                            {tpl.tray.layout === 'hex' ? '六角配列' : '四角配列'}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{count}粒</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteSaved(tpl.id)}
                        aria-label={`${tpl.title}を削除`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadTemplate(tpl)}
                      className="w-full py-2 px-4 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
                    >
                      エディタで開く
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {showPresets && (
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            サンプル図案コレクション
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {presets.map((tpl) => {
              const count = Object.keys(tpl.beads).length;
              return (
                <div
                  key={tpl.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
                >
                  <TemplateMiniPreview template={tpl} />
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {tpl.title}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span>{tpl.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {tpl.tray.cols}×{tpl.tray.rows}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {tpl.tray.layout === 'hex' ? '六角配列' : '四角配列'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{count}粒</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadTemplate(tpl)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>この図案を読み込む</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
