import React, { useEffect, useState } from 'react';
import { BEAD_PALETTE, FINISH_LABELS, PALETTE_MAP } from '../data/palette';
import { BeadFinish } from '../types/beads';

interface ColorPalettePanelProps {
  activeColorId: string;
  onSelectColor: (colorId: string) => void;
}

const FINISH_ORDER: BeadFinish[] = ['solid', 'jewel', 'star'];

export const ColorPalettePanel: React.FC<ColorPalettePanelProps> = ({
  activeColorId,
  onSelectColor,
}) => {
  const currentColor = PALETTE_MAP[activeColorId] ?? BEAD_PALETTE[0];
  const [selectedFinish, setSelectedFinish] = useState<BeadFinish>(
    currentColor.finish
  );

  useEffect(() => {
    setSelectedFinish(currentColor.finish);
  }, [currentColor.finish]);

  const visibleColors = BEAD_PALETTE.filter((c) => c.finish === selectedFinish);

  return (
    <div className="flex flex-col gap-4">
      {/* Active color readout */}
      <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
        <div
          className="w-9 h-9 rounded-full border border-slate-300 shrink-0 shadow-xs"
          style={{ backgroundColor: currentColor.hex }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 truncate">
            {currentColor.name}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5 font-mono tabular-nums">
            <span>{currentColor.code}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{FINISH_LABELS[currentColor.finish]}</span>
          </div>
        </div>
      </div>

      {/* Finish segmented tabs */}
      <div
        role="tablist"
        aria-label="ビーズの種類"
        className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
      >
        {FINISH_ORDER.map((finish) => {
          const isActive = selectedFinish === finish;
          const shortLabel =
            finish === 'solid'
              ? 'まる'
              : finish === 'jewel'
              ? 'キラキラ'
              : 'スター';
          return (
            <button
              key={finish}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedFinish(finish)}
              className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {shortLabel}
            </button>
          );
        })}
      </div>

      {/* Swatch grid */}
      <div className="grid grid-cols-5 gap-2">
        {visibleColors.map((color) => {
          const isSelected = color.id === activeColorId;
          return (
            <button
              key={color.id}
              type="button"
              title={`${color.code} ${color.name} (${FINISH_LABELS[color.finish]})`}
              aria-label={`${color.name} (${FINISH_LABELS[color.finish]})`}
              aria-pressed={isSelected}
              onClick={() => onSelectColor(color.id)}
              className={`group relative flex flex-col items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer ${
                isSelected
                  ? 'border-sky-600 bg-sky-50/70 ring-2 ring-sky-600/20'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <span
                className="w-6 h-6 rounded-full border border-slate-900/15 block transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: color.hex,
                  clipPath:
                    color.finish === 'star'
                      ? 'polygon(50% 0%, 63% 30%, 98% 35%, 71% 58%, 79% 93%, 50% 75%, 21% 93%, 29% 58%, 2% 35%, 37% 30%)'
                      : undefined,
                }}
              />
              <span className="mt-1 text-[10px] font-mono tabular-nums text-slate-500 leading-none">
                {color.code}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
