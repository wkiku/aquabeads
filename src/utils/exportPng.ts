import { FINISH_LABELS, PALETTE_MAP } from '../data/palette';
import { BeadColor, BeadMap, BeadTemplate, TrayConfig } from '../types/beads';
import {
  cellKey,
  getBoardDimensionsUnits,
  getCellCenterUnits,
  getRowColCount,
} from './gridMath';

function drawBead2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: BeadColor
) {
  ctx.save();
  const fillStyle =
    color.hex2
      ? (() => {
          const gradient = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
          gradient.addColorStop(0.5, color.hex);
          gradient.addColorStop(0.5, color.hex2);
          return gradient;
        })()
      : color.hex;

  if (color.finish === 'star') {
    ctx.beginPath();
    const points = 8;
    for (let i = 0; i < points * 2; i++) {
      const angle = (Math.PI / points) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.03 : r * 0.66;
      const px = cx + Math.cos(angle) * rad;
      const py = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - r * 0.18, cy - r * 0.18, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.fill();
  } else if (color.finish === 'polygon') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      const px = cx + Math.cos(angle) * r * 0.96;
      const py = cy + Math.sin(angle) * r * 0.96;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.stroke();

    if (color.finish === 'jewel') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const px = cx + Math.cos(angle) * r * 0.6;
        const py = cy + Math.sin(angle) * r * 0.6;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = Math.max(0.8, r * 0.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.52, cy - r * 0.52);
      ctx.lineTo(cx + r * 0.52, cy + r * 0.52);
      ctx.moveTo(cx + r * 0.52, cy - r * 0.52);
      ctx.lineTo(cx - r * 0.52, cy + r * 0.52);
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = Math.max(0.8, r * 0.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - r * 0.26, cy - r * 0.26, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx + r * 0.12, cy + r * 0.14, r * 0.72, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1, r * 0.14);
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.stroke();
      // Glossy highlight
      ctx.beginPath();
      ctx.ellipse(
        cx - r * 0.26,
        cy - r * 0.26,
        r * 0.26,
        r * 0.16,
        -0.6,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill();
    }
  }
  ctx.restore();
}

export function downloadTemplatePng(
  title: string,
  tray: TrayConfig,
  beads: BeadMap,
  options: { mirrorFlip: boolean; showLegend: boolean }
) {
  const boardUnits = getBoardDimensionsUnits(tray);
  const pxPerUnit = 42;
  const padding = 56;
  const headerH = 86;

  // Summarize beads
  const countMap = new Map<string, number>();
  for (const cell of Object.values(beads)) {
    countMap.set(cell.colorId, (countMap.get(cell.colorId) ?? 0) + 1);
  }
  const legendItems = [...countMap.entries()]
    .map(([id, count]) => ({ color: PALETTE_MAP[id], count }))
    .filter((item): item is { color: BeadColor; count: number } => Boolean(item.color))
    .sort((a, b) => b.count - a.count);

  const legendCols = 3;
  const legendRows = options.showLegend
    ? Math.ceil(legendItems.length / legendCols)
    : 0;
  const legendH = options.showLegend && legendItems.length > 0 ? 52 + legendRows * 34 : 0;

  const boardPxW = Math.round(boardUnits.width * pxPerUnit);
  const boardPxH = Math.round(boardUnits.height * pxPerUnit);

  const width = Math.max(760, boardPxW + padding * 2);
  const height = headerH + boardPxH + padding + legendH + 36;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 24px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  ctx.fillText(title || '無題の図案', padding, 46);

  const totalBeads = Object.keys(beads).length;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  ctx.fillText(
    `${tray.cols}×${tray.rows} · ${tray.layout === 'hex' ? '六角配列' : '四角配列'} · 合計 ${totalBeads} 粒${
      options.mirrorFlip ? ' · 左右反転' : ''
    }`,
    padding,
    72
  );

  // Board container
  const boardOriginX = Math.round((width - boardPxW) / 2);
  const boardOriginY = headerH + 14;

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boardOriginX - 12, boardOriginY - 12, boardPxW + 24, boardPxH + 24, 12);
  ctx.fill();
  ctx.stroke();

  // Draw pegs and beads
  for (let r = 0; r < tray.rows; r++) {
    const colCount = getRowColCount(r, tray);
    for (let c = 0; c < colCount; c++) {
      const sourceCol = options.mirrorFlip ? colCount - 1 - c : c;
      const center = getCellCenterUnits(r, c, tray.layout);
      const cx = boardOriginX + center.x * pxPerUnit;
      const cy = boardOriginY + center.y * pxPerUnit;

      // Peg hole
      ctx.beginPath();
      ctx.arc(cx, cy, pxPerUnit * 0.43, 0, Math.PI * 2);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.stroke();

      const cell = beads[cellKey(r, sourceCol)];
      const color = cell ? PALETTE_MAP[cell.colorId] : undefined;
      if (color) {
        drawBead2D(ctx, cx, cy, pxPerUnit * 0.45, color);
      }
    }
  }

  // Legend
  if (options.showLegend && legendItems.length > 0) {
    const startY = boardOriginY + boardPxH + 44;
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 15px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
    ctx.fillText('必要なビーズ一覧', padding, startY);

    const colWidth = (width - padding * 2) / legendCols;
    legendItems.forEach((item, idx) => {
      const colIdx = idx % legendCols;
      const rowIdx = Math.floor(idx / legendCols);
      const x = padding + colIdx * colWidth;
      const y = startY + 28 + rowIdx * 34;

      drawBead2D(ctx, x + 10, y, 9, item.color);
      ctx.fillStyle = '#0F172A';
      ctx.font = '500 13px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
      ctx.fillText(
        `${item.color.name} (${FINISH_LABELS[item.color.finish]})`,
        x + 26,
        y + 4
      );
      ctx.fillStyle = '#475569';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`${item.count}粒`, x + colWidth - 52, y + 4);
    });
  }

  const link = document.createElement('a');
  link.download = `${(title || 'aquabeads-template').replace(/\s+/g, '_')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function downloadTemplateJson(template: BeadTemplate) {
  const blob = new Blob([JSON.stringify(template, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${(template.title || 'aquabeads-template').replace(/\s+/g, '_')}.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
