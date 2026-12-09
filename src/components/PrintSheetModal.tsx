import React, { useMemo, useState } from 'react';
import { Download, FileJson, Printer, X } from 'lucide-react';
import { FINISH_LABELS, PALETTE_MAP } from '../data/palette';
import {
  BeadColor,
  BeadMap,
  BeadTemplate,
  PrintSettings,
  TrayConfig,
} from '../types/beads';
import { downloadTemplateJson, downloadTemplatePng } from '../utils/exportPng';
import {
  CELL_PITCH_MM,
  cellKey,
  getBoardDimensionsUnits,
  getCellCenterUnits,
  getRowColCount,
} from '../utils/gridMath';
import { BeadGraphic } from './BeadGraphic';

interface PrintSheetModalProps {
  isOpen: boolean;
  template: BeadTemplate;
  onClose: () => void;
}

export const PrintSheetModal: React.FC<PrintSheetModalProps> = ({
  isOpen,
  template,
  onClose,
}) => {
  const [settings, setSettings] = useState<PrintSettings>({
    showCodes: false,
    showGridLines: true,
    showLegend: true,
    mirrorFlip: false,
    scaleRuler: true,
  });

  const { tray, beads, title } = template;
  const boardUnits = useMemo(() => getBoardDimensionsUnits(tray), [tray]);

  const widthMm = boardUnits.width * CELL_PITCH_MM;
  const heightMm = boardUnits.height * CELL_PITCH_MM;

  const legendItems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cell of Object.values(beads)) {
      counts.set(cell.colorId, (counts.get(cell.colorId) ?? 0) + 1);
    }
    const list: Array<{ color: BeadColor; count: number }> = [];
    for (const [id, count] of counts.entries()) {
      const color = PALETTE_MAP[id];
      if (color) list.push({ color, count });
    }
    list.sort((a, b) => b.count - a.count);
    return list;
  }, [beads]);

  const totalCount = Object.keys(beads).length;

  if (!isOpen) return null;

  const renderSheetSvg = (t: TrayConfig, b: BeadMap, isPrintDom: boolean) => {
    const pad = 0.35;
    const vbW = boardUnits.width + pad * 2;
    const vbH = boardUnits.height + pad * 2;
    const svgWmm = vbW * CELL_PITCH_MM;
    const svgHmm = vbH * CELL_PITCH_MM;

    return (
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        style={
          isPrintDom
            ? { width: `${svgWmm}mm`, height: `${svgHmm}mm` }
            : { width: `${svgWmm}mm`, height: `${svgHmm}mm`, maxWidth: '100%' }
        }
        className="mx-auto block"
      >
        <rect
          x={pad - 0.15}
          y={pad - 0.15}
          width={boardUnits.width + 0.3}
          height={boardUnits.height + 0.3}
          rx={0.2}
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth={0.04}
        />

        {Array.from({ length: t.rows }).map((_, r) => {
          const cols = getRowColCount(r, t);
          return Array.from({ length: cols }).map((__, c) => {
            const sourceCol = settings.mirrorFlip ? cols - 1 - c : c;
            const center = getCellCenterUnits(r, c, t.layout);
            const cell = b[cellKey(r, sourceCol)];
            const color = cell ? PALETTE_MAP[cell.colorId] : undefined;

            return (
              <g key={`p-${r}-${c}`}>
                {settings.showGridLines && (
                  <circle
                    cx={center.x + pad}
                    cy={center.y + pad}
                    r={0.43}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth={0.03}
                  />
                )}
                {color && (
                  <BeadGraphic
                    cx={center.x + pad}
                    cy={center.y + pad}
                    radius={0.45}
                    color={color}
                    showCode={settings.showCodes}
                  />
                )}
              </g>
            );
          });
        })}
      </svg>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:static print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden print:border-0 print:shadow-none print:max-h-none print:rounded-none print:overflow-visible print:block">
        {/* Modal Header (Hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="print-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              実寸印刷シート・書き出し
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              1ビーズ = 5.0mm の実寸サイズ（印刷ダイアログで「倍率 100% / 実際のサイズ」を選択してください）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 print:block">
          {/* Options Sidebar (Hidden when printing) */}
          <div className="no-print lg:col-span-4 p-6 border-b lg:border-b-0 lg:border-r border-slate-200 space-y-5 bg-slate-50/60">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-700">シート表示オプション</h3>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showCodes}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showCodes: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>ビーズ内に色コード (A1, K2など) を印字</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showGridLines}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showGridLines: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>空きマスの枠線を表示</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.mirrorFlip}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, mirrorFlip: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>左右反転（裏面下敷き・フリップ用）</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showLegend}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, showLegend: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>必要なビーズ一覧表を含める</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.scaleRuler}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, scaleRuler: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>5cm 実寸確認定規を表示</span>
              </label>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="text-xs text-slate-600 space-y-1 font-mono tabular-nums">
                <div>
                  図案サイズ: {widthMm.toFixed(1)}mm × {heightMm.toFixed(1)}mm
                </div>
                <div>合計ビーズ: {totalCount} 粒</div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>実寸で印刷 / PDF保存</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadTemplatePng(title, tray, beads, {
                    showCodes: settings.showCodes,
                    mirrorFlip: settings.mirrorFlip,
                    showLegend: settings.showLegend,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>PNG画像としてダウンロード</span>
              </button>

              <button
                type="button"
                onClick={() => downloadTemplateJson(template)}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <FileJson className="w-4 h-4" />
                <span>図案JSONを書き出し</span>
              </button>
            </div>
          </div>

          {/* Printable Sheet Area */}
          <div className="lg:col-span-8 p-6 sm:p-8 bg-slate-100 overflow-auto print:p-0 print:bg-white print:overflow-visible">
            <div className="bg-white border border-slate-200 shadow-xs mx-auto p-6 sm:p-8 max-w-2xl print:border-0 print:shadow-none print:p-0 print:max-w-none">
              <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-200 mb-5">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">
                    {title || '無題の図案'}
                  </h1>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 font-mono tabular-nums">
                    <span>
                      {tray.cols}×{tray.rows}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">
                      {tray.layout === 'hex' ? '六角配列' : '四角配列'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>合計 {totalCount} 粒</span>
                    {settings.mirrorFlip && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">左右反転</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums shrink-0">
                  1粒 = 5.0mm 実寸
                </div>
              </div>

              <div className="py-2">{renderSheetSvg(tray, beads, true)}</div>

              {settings.scaleRuler && (
                <div className="mt-5 pt-3 border-t border-slate-100 flex flex-col items-center">
                  <div
                    className="h-3 border-x border-b border-slate-800 relative flex items-end justify-between text-[9px] font-mono text-slate-700"
                    style={{ width: '50mm' }}
                  >
                    <span className="absolute -top-3.5 left-0">0</span>
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      2.5cm
                    </span>
                    <span className="absolute -top-3.5 right-0">5.0cm</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    実寸確認スケール（印刷後に定規で 5.0cm かご確認ください）
                  </p>
                </div>
              )}

              {settings.showLegend && legendItems.length > 0 && (
                <div className="mt-6 pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-semibold text-slate-800 mb-3">
                    必要なビーズ一覧
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
                    {legendItems.map(({ color, count }) => (
                      <div
                        key={color.id}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-100"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-900/20 shrink-0"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span className="font-mono text-[11px] text-slate-500 shrink-0">
                            {color.code}
                          </span>
                          <span className="truncate text-slate-800">
                            {color.name}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            ({FINISH_LABELS[color.finish].replace('ビーズ', '')})
                          </span>
                        </div>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 ml-2 shrink-0">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
