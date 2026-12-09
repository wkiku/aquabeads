import React, { useMemo } from 'react';
import { FINISH_LABELS, PALETTE_MAP } from '../data/palette';
import { BeadColor, BeadMap } from '../types/beads';

interface BeadSummaryPanelProps {
  beads: BeadMap;
  highlightedColorId: string | null;
  onHighlightColor: (colorId: string | null) => void;
  onSelectColor: (colorId: string) => void;
}

export const BeadSummaryPanel: React.FC<BeadSummaryPanelProps> = ({
  beads,
  highlightedColorId,
  onHighlightColor,
  onSelectColor,
}) => {
  const { items, totalCount } = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    for (const cell of Object.values(beads)) {
      counts.set(cell.colorId, (counts.get(cell.colorId) ?? 0) + 1);
      total++;
    }
    const list: Array<{ color: BeadColor; count: number }> = [];
    for (const [colorId, count] of counts.entries()) {
      const color = PALETTE_MAP[colorId];
      if (color) {
        list.push({ color, count });
      }
    }
    list.sort((a, b) => b.count - a.count);
    return { items: list, totalCount: total };
  }, [beads]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between pb-2 border-b border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900">必要なビーズ数</h3>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          合計 <span className="text-sm font-semibold text-slate-900">{totalCount}</span> 粒
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{items.length} 色</span>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center leading-relaxed">
          ボードをクリックまたはドラッグして
          <br />
          ビーズを配置すると必要数が表示されます。
        </p>
      ) : (
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
          {items.map(({ color, count }) => {
            const isHighlighted = highlightedColorId === color.id;
            return (
              <button
                key={color.id}
                type="button"
                onMouseEnter={() => onHighlightColor(color.id)}
                onMouseLeave={() => onHighlightColor(null)}
                onClick={() => onSelectColor(color.id)}
                className={`w-full flex items-center justify-between gap-2 py-2 px-1.5 rounded-md text-left transition-colors cursor-pointer ${
                  isHighlighted ? 'bg-sky-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-4 h-4 rounded-full border border-slate-900/15 shrink-0"
                    style={{ backgroundColor: color.hex }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 truncate">
                      {color.name}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <span className="font-mono tabular-nums">{color.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{FINISH_LABELS[color.finish]}</span>
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold tabular-nums text-slate-800 shrink-0">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
