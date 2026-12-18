import { PALETTE_MAP } from '../data/palette';
import { BeadMap, BeadTemplate, TrayConfig } from '../types/beads';
import { isValidCell } from './gridMath';

export const TRAY_MIN_SIZE = 6;
export const TRAY_MAX_SIZE = 32;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampTraySize(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(TRAY_MIN_SIZE, Math.min(TRAY_MAX_SIZE, Math.round(value)));
}

function validateTray(value: unknown): TrayConfig | null {
  if (!isPlainObject(value)) return null;
  const cols = clampTraySize(value.cols);
  const rows = clampTraySize(value.rows);
  if (cols === null || rows === null) return null;
  if (value.layout !== 'hex' && value.layout !== 'square') return null;
  return { cols, rows, layout: value.layout };
}

function validateBeads(value: unknown, tray: TrayConfig): BeadMap | null {
  if (!isPlainObject(value)) return null;
  const beads: BeadMap = {};
  for (const [key, cell] of Object.entries(value)) {
    // キー形式が不正なセル、トレー外のセル、未知の色は安全側に倒して捨てる
    const match = /^(\d+),(\d+)$/.exec(key);
    if (!match) continue;
    const row = Number(match[1]);
    const col = Number(match[2]);
    if (!isValidCell(row, col, tray)) continue;
    if (!isPlainObject(cell)) continue;
    if (typeof cell.colorId !== 'string' || !PALETTE_MAP[cell.colorId]) {
      continue;
    }
    beads[key] = { colorId: cell.colorId };
  }
  return beads;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value !== '' ? value : fallback;
}

/**
 * localStorage やインポートJSONなど、外部由来の図案データを検証・補正する。
 * 構造として成立しない場合は null を返し、部分的に壊れたセルだけを捨てる。
 * トレーサイズは 6〜32 にクランプする。
 */
export function validateBeadTemplate(value: unknown): BeadTemplate | null {
  if (!isPlainObject(value)) return null;
  const tray = validateTray(value.tray);
  if (!tray) return null;
  const beads = validateBeads(value.beads, tray);
  if (!beads) return null;
  const now = new Date().toISOString();
  return {
    id: stringOr(value.id, `custom-${Date.now()}`),
    title: stringOr(value.title, '無題の図案'),
    category: stringOr(value.category, 'カスタム'),
    tray,
    beads,
    createdAt: stringOr(value.createdAt, now),
    updatedAt: stringOr(value.updatedAt, now),
    ...(typeof value.isPreset === 'boolean'
      ? { isPreset: value.isPreset }
      : {}),
  };
}

export function validateSavedTemplates(value: unknown): BeadTemplate[] {
  if (!Array.isArray(value)) return [];
  const templates: BeadTemplate[] = [];
  for (const item of value) {
    const validated = validateBeadTemplate(item);
    if (validated) templates.push(validated);
  }
  return templates;
}
