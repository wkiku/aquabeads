import { BEAD_PALETTE } from '../data/palette';
import { BeadColor, BeadFinish, BeadMap, TrayConfig } from '../types/beads';
import {
  cellKey,
  getBoardDimensionsUnits,
  getCellCenterUnits,
  getRowColCount,
} from './gridMath';

export interface ImageConvertOptions {
  tray: TrayConfig;
  allowedFinishes: BeadFinish[];
  maxColors: number;
  removeWhiteBg: boolean;
  whiteThreshold: number; // 200 - 255
  brightness: number; // -50 to 50
  contrast: number; // -50 to 50
  fitMode: 'contain' | 'cover';
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
}

function perceptualColorDistanceSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rmean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const wr = 2 + rmean / 256;
  const wg = 4;
  const wb = 2 + (255 - rmean) / 256;
  return wr * dr * dr + wg * dg * dg + wb * db * db;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function findClosestColor(
  r: number,
  g: number,
  b: number,
  palette: BeadColor[]
): BeadColor {
  let best = palette[0];
  let bestDist = Infinity;
  for (const color of palette) {
    const [cr, cg, cb] = color.rgb;
    const dist = perceptualColorDistanceSq(r, g, b, cr, cg, cb);
    if (dist < bestDist) {
      bestDist = dist;
      best = color;
    }
  }
  return best;
}

export async function convertImageToBeads(
  imageSrc: string,
  options: ImageConvertOptions
): Promise<BeadMap> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
    el.src = imageSrc;
  });

  const activePalette = BEAD_PALETTE.filter((c) =>
    options.allowedFinishes.includes(c.finish)
  );
  const palette = activePalette.length > 0 ? activePalette : BEAD_PALETTE;

  // Render image into high-res offscreen canvas aligned with board aspect ratio
  const boardUnits = getBoardDimensionsUnits(options.tray);
  const scalePx = 24;
  const canvasW = Math.max(1, Math.round(boardUnits.width * scalePx));
  const canvasH = Math.max(1, Math.round(boardUnits.height * scalePx));

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return {};

  ctx.clearRect(0, 0, canvasW, canvasH);

  const imgAspect = img.width / img.height;
  const boardAspect = canvasW / canvasH;

  let drawW = canvasW;
  let drawH = canvasH;
  let drawX = 0;
  let drawY = 0;

  if (options.fitMode === 'contain') {
    if (imgAspect > boardAspect) {
      drawW = canvasW;
      drawH = canvasW / imgAspect;
      drawY = (canvasH - drawH) / 2;
    } else {
      drawH = canvasH;
      drawW = canvasH * imgAspect;
      drawX = (canvasW - drawW) / 2;
    }
  } else {
    if (imgAspect > boardAspect) {
      drawH = canvasH;
      drawW = canvasH * imgAspect;
      drawX = (canvasW - drawW) / 2;
    } else {
      drawW = canvasW;
      drawH = canvasW / imgAspect;
      drawY = (canvasH - drawH) / 2;
    }
  }

  ctx.save();
  ctx.translate(canvasW / 2 + options.offsetX * scalePx, canvasH / 2 + options.offsetY * scalePx);
  ctx.rotate((options.rotation * Math.PI) / 180);
  ctx.scale(options.scale, options.scale);
  ctx.drawImage(img, drawX - canvasW / 2, drawY - canvasH / 2, drawW, drawH);
  ctx.restore();
  const imgData = ctx.getImageData(0, 0, canvasW, canvasH).data;

  const contrastFactor =
    (259 * (options.contrast + 255)) / (255 * (259 - options.contrast));

  const rawSamples: Array<{
    key: string;
    r: number;
    g: number;
    b: number;
    color: BeadColor;
  }> = [];

  for (let row = 0; row < options.tray.rows; row++) {
    const colCount = getRowColCount(row, options.tray);
    for (let col = 0; col < colCount; col++) {
      const center = getCellCenterUnits(row, col, options.tray.layout);
      const pxCenter = Math.round(center.x * scalePx);
      const pyCenter = Math.round(center.y * scalePx);

      // Average a 5x5 region around cell center for anti-aliased sampling
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let count = 0;

      for (let dy = -3; dy <= 3; dy += 2) {
        for (let dx = -3; dx <= 3; dx += 2) {
          const sx = Math.max(0, Math.min(canvasW - 1, pxCenter + dx));
          const sy = Math.max(0, Math.min(canvasH - 1, pyCenter + dy));
          const idx = (sy * canvasW + sx) * 4;
          const a = imgData[idx + 3];
          sumR += imgData[idx] * (a / 255);
          sumG += imgData[idx + 1] * (a / 255);
          sumB += imgData[idx + 2] * (a / 255);
          sumA += a;
          count++;
        }
      }

      const avgA = sumA / count;
      if (avgA < 90) continue;

      let r = sumR / count / (avgA / 255);
      let g = sumG / count / (avgA / 255);
      let b = sumB / count / (avgA / 255);

      // Brightness & Contrast adjustment
      r = clampByte(contrastFactor * (r + options.brightness - 128) + 128);
      g = clampByte(contrastFactor * (g + options.brightness - 128) + 128);
      b = clampByte(contrastFactor * (b + options.brightness - 128) + 128);

      // Optional white background removal
      if (
        options.removeWhiteBg &&
        r >= options.whiteThreshold &&
        g >= options.whiteThreshold &&
        b >= options.whiteThreshold
      ) {
        continue;
      }

      const matched = findClosestColor(r, g, b, palette);
      rawSamples.push({
        key: cellKey(row, col),
        r,
        g,
        b,
        color: matched,
      });
    }
  }

  // If maxColors is set below total matched colors, keep top N most frequent colors and remap others
  const counts = new Map<string, number>();
  for (const s of rawSamples) {
    counts.set(s.color.id, (counts.get(s.color.id) ?? 0) + 1);
  }

  let restrictedPalette = palette;
  if (counts.size > options.maxColors) {
    const topIds = new Set(
      [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, options.maxColors)
        .map(([id]) => id)
    );
    restrictedPalette = palette.filter((c) => topIds.has(c.id));
  }

  const result: BeadMap = {};
  for (const sample of rawSamples) {
    const finalColor =
      restrictedPalette === palette
        ? sample.color
        : findClosestColor(sample.r, sample.g, sample.b, restrictedPalette);
    result[sample.key] = { colorId: finalColor.id };
  }

  return result;
}
