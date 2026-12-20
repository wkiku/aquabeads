import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Layers, Sparkles, X } from 'lucide-react';
import { FINISH_LABELS, PALETTE_MAP } from '../data/palette';
import {
  BeadFinish,
  BeadMap,
  TracingUnderlay,
  TrayConfig,
} from '../types/beads';
import {
  cellKey,
  getBoardDimensionsUnits,
  getCellCenterUnits,
  getRowColCount,
} from '../utils/gridMath';
import { convertImageToBeads } from '../utils/imageConverter';
import { BeadGraphic } from './BeadGraphic';

interface ImageImportModalProps {
  isOpen: boolean;
  tray: TrayConfig;
  onClose: () => void;
  onApplyBeads: (beads: BeadMap) => void;
  onApplyUnderlay: (underlay: TracingUnderlay) => void;
}

export const ImageImportModal: React.FC<ImageImportModalProps> = ({
  isOpen,
  tray,
  onClose,
  onApplyBeads,
  onApplyUnderlay,
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [mode, setMode] = useState<'convert' | 'underlay'>('convert');
  const [allowedFinishes, setAllowedFinishes] = useState<BeadFinish[]>(['solid']);
  const [maxColors, setMaxColors] = useState<number>(10);
  const [removeWhiteBg, setRemoveWhiteBg] = useState<boolean>(true);
  const [whiteThreshold, setWhiteThreshold] = useState<number>(235);
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(10);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [underlayOpacity, setUnderlayOpacity] = useState<number>(0.45);
  const [underlayScale, setUnderlayScale] = useState<number>(1);
  const [underlayRotation, setUnderlayRotation] = useState<number>(0);
  const [underlayOffset, setUnderlayOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [previewBeads, setPreviewBeads] = useState<BeadMap>({});
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!isOpen || !imageSrc || mode !== 'convert') return;
    let cancelled = false;
    setIsProcessing(true);
    convertImageToBeads(imageSrc, {
      tray,
      allowedFinishes,
      maxColors,
      removeWhiteBg,
      whiteThreshold,
      brightness,
      contrast,
      fitMode,
      scale: underlayScale,
      offsetX: underlayOffset.x,
      offsetY: underlayOffset.y,
      rotation: underlayRotation,
    })
      .then((result) => {
        if (!cancelled) {
          setPreviewBeads(result);
        }
      })
      .finally(() => {
        if (!cancelled) setIsProcessing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    imageSrc,
    mode,
    tray,
    allowedFinishes,
    maxColors,
    removeWhiteBg,
    whiteThreshold,
    brightness,
    contrast,
    fitMode,
    underlayScale,
    underlayOffset,
    underlayRotation,
  ]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleFinish = (finish: BeadFinish) => {
    setAllowedFinishes((prev) => {
      if (prev.includes(finish)) {
        return prev.length > 1 ? prev.filter((f) => f !== finish) : prev;
      }
      return [...prev, finish];
    });
  };

  const boardUnits = getBoardDimensionsUnits(tray);
  const previewCount = Object.keys(previewBeads).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-import-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="image-import-title"
              className="text-base font-semibold text-slate-900"
            >
              画像から図案を作成
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              写真やイラストを自動でビーズ化するか、ボードの背面に下絵として配置できます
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

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Controls */}
          <div className="md:col-span-5 p-6 border-b md:border-b-0 md:border-r border-slate-200 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                1. 画像を選択
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-sky-600" />
                <span>{imageSrc ? '別の画像を選び直す' : 'PNG / JPG / SVG を選択'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                2. 画像の位置合わせ
              </span>
              <div className="space-y-3">
                <label className="block text-xs text-slate-600">表示範囲
                  <select value={fitMode} onChange={(e) => setFitMode(e.target.value as 'contain' | 'cover')} className="ml-2 text-xs border border-slate-200 rounded-md px-2 py-1 bg-white">
                    <option value="contain">全体を収める</option><option value="cover">枠いっぱいに拡大</option>
                  </select>
                </label>
                <label className="block text-xs text-slate-600">拡大率 · {Math.round(underlayScale * 100)}%
                  <input type="range" min={0.5} max={1.6} step={0.05} value={underlayScale} onChange={(e) => setUnderlayScale(Number(e.target.value))} className="w-full accent-sky-600" />
                </label>
                <label className="block text-xs text-slate-600">回転 · {underlayRotation}°
                  <input type="range" min={-179} max={180} value={underlayRotation} onChange={(e) => setUnderlayRotation(Number(e.target.value))} className="w-full accent-sky-600" />
                </label>
                <p className="text-[11px] text-slate-500">右側のプレビューをドラッグして位置を調整できます。</p>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                3. ビーズへの自動変換
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('convert')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'convert'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>自動ビーズ変換</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('underlay')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'underlay'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>下絵として配置</span>
                </button>
              </div>
            </div>

            {mode === 'convert' ? (
              <div className="space-y-4">
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    使用するビーズの種類
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['solid', 'jewel', 'polygon', 'star'] as BeadFinish[]).map((f) => {
                      const active = allowedFinishes.includes(f);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => toggleFinish(f)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-600 bg-sky-50 text-sky-900'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {FINISH_LABELS[f]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">最大色数</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {maxColors} 色
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    value={maxColors}
                    onChange={(e) => setMaxColors(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">コントラスト</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {contrast > 0 ? `+${contrast}` : contrast}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">明るさ</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {brightness > 0 ? `+${brightness}` : brightness}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeWhiteBg}
                      onChange={(e) => setRemoveWhiteBg(e.target.checked)}
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span>白い背景を自動で抜く</span>
                  </label>
                </div>

                {removeWhiteBg && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">白抜きのしきい値</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {whiteThreshold}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={190}
                      max={252}
                      value={whiteThreshold}
                      onChange={(e) => setWhiteThreshold(Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">下絵の不透明度</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {Math.round(underlayOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={0.85}
                    step={0.05}
                    value={underlayOpacity}
                    onChange={(e) => setUnderlayOpacity(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Live Preview */}
          <div className="md:col-span-7 p-6 bg-slate-50 flex flex-col items-center justify-center min-h-80">
            {!imageSrc ? (
              <div className="text-center text-xs text-slate-500 space-y-2">
                <ImagePlus className="w-8 h-8 text-slate-300 mx-auto" />
                <p>左側から画像を選択するとプレビューが表示されます</p>
              </div>
            ) : mode === 'convert' ? (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  {isProcessing
                    ? '変換中...'
                    : `プレビュー · ${tray.cols}×${tray.rows} (${tray.layout === 'hex' ? '六角配列' : '四角配列'}) · ${previewCount} 粒`}
                </div>
                <svg
                  viewBox={`0 0 ${boardUnits.width + 0.6} ${boardUnits.height + 0.6}`}
                  className="w-full max-w-sm bg-white border border-slate-200 rounded-lg shadow-xs cursor-grab active:cursor-grabbing touch-none"
                  onPointerDown={(e) => { dragRef.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
                  onPointerMove={(e) => {
                    const previous = dragRef.current;
                    if (!previous) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setUnderlayOffset((current) => ({
                      x: current.x + (e.clientX - previous.x) * (boardUnits.width + 0.6) / rect.width,
                      y: current.y + (e.clientY - previous.y) * (boardUnits.height + 0.6) / rect.height,
                    }));
                    dragRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={() => { dragRef.current = null; }}
                  onPointerCancel={() => { dragRef.current = null; }}
                >
                  {Array.from({ length: tray.rows }).map((_, r) => {
                    const cols = getRowColCount(r, tray);
                    return Array.from({ length: cols }).map((__, c) => {
                      const center = getCellCenterUnits(r, c, tray.layout);
                      const cell = previewBeads[cellKey(r, c)];
                      const color = cell ? PALETTE_MAP[cell.colorId] : undefined;
                      if (!color) {
                        return (
                          <circle
                            key={`${r}-${c}`}
                            cx={center.x + 0.3}
                            cy={center.y + 0.3}
                            r={0.12}
                            fill="#E2E8F0"
                          />
                        );
                      }
                      return (
                        <BeadGraphic
                          key={`${r}-${c}`}
                          cx={center.x + 0.3}
                          cy={center.y + 0.3}
                          radius={0.45}
                          color={color}
                        />
                      );
                    });
                  })}
                </svg>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="text-xs text-slate-600">下絵プレビュー</div>
                <svg
                  viewBox={`0 0 ${boardUnits.width + 0.6} ${boardUnits.height + 0.6}`}
                  className="w-full max-w-sm bg-white border border-slate-200 rounded-lg shadow-xs cursor-grab active:cursor-grabbing touch-none"
                  onPointerDown={(e) => {
                    dragRef.current = { x: e.clientX, y: e.clientY };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const previous = dragRef.current;
                    if (!previous) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setUnderlayOffset((current) => ({
                      x: current.x + (e.clientX - previous.x) * (boardUnits.width + 0.6) / rect.width,
                      y: current.y + (e.clientY - previous.y) * (boardUnits.height + 0.6) / rect.height,
                    }));
                    dragRef.current = { x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={() => { dragRef.current = null; }}
                  onPointerCancel={() => { dragRef.current = null; }}
                >
                  <g opacity={underlayOpacity}>
                    <image
                      href={imageSrc}
                      x={0.3 + (boardUnits.width * (1 - underlayScale)) / 2 + underlayOffset.x}
                      y={0.3 + (boardUnits.height * (1 - underlayScale)) / 2 + underlayOffset.y}
                      width={boardUnits.width * underlayScale}
                      height={boardUnits.height * underlayScale}
                      preserveAspectRatio="xMidYMid meet"
                      transform={`rotate(${underlayRotation} ${0.3 + boardUnits.width / 2 + underlayOffset.x} ${0.3 + boardUnits.height / 2 + underlayOffset.y})`}
                    />
                  </g>
                  {Array.from({ length: tray.rows }).map((_, r) => {
                    const cols = getRowColCount(r, tray);
                    return Array.from({ length: cols }).map((__, c) => {
                      const center = getCellCenterUnits(r, c, tray.layout);
                      return (
                        <circle
                          key={`${r}-${c}`}
                          cx={center.x + 0.3}
                          cy={center.y + 0.3}
                          r={0.14}
                          fill="none"
                          stroke="#94A3B8"
                          strokeWidth={0.04}
                        />
                      );
                    });
                  })}
                </svg>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            キャンセル
          </button>
          <button
            type="button"
            disabled={!imageSrc}
            onClick={() => {
              if (!imageSrc) return;
              if (mode === 'convert') {
                onApplyBeads(previewBeads);
              } else {
                onApplyUnderlay({
                  dataUrl: imageSrc,
                  opacity: underlayOpacity,
                  scale: underlayScale,
                  offsetX: underlayOffset.x,
                  offsetY: underlayOffset.y,
                  rotation: underlayRotation,
                  visible: true,
                });
              }
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {mode === 'convert' ? 'ボードに反映する' : '下絵を配置する'}
          </button>
        </div>
      </div>
    </div>
  );
};
