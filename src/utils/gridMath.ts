import { BeadMap, GridLayout, MirrorMode, TrayConfig } from '../types/beads';

export const CELL_PITCH_MM = 5.0; // Standard Aquabeads diameter is 5mm
export const HEX_ROW_HEIGHT_RATIO = Math.sqrt(3) / 2; // ~0.866025

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseCellKey(key: string): [number, number] {
  const [r, c] = key.split(',').map(Number);
  return [r, c];
}

export function isValidCell(row: number, col: number, tray: TrayConfig): boolean {
  if (row < 0 || row >= tray.rows || col < 0) return false;
  if (tray.layout === 'hex') {
    const maxCols = row % 2 === 1 ? tray.cols - 1 : tray.cols;
    return col < maxCols;
  }
  return col < tray.cols;
}

export function getRowColCount(row: number, tray: TrayConfig): number {
  if (tray.layout === 'hex' && row % 2 === 1) {
    return Math.max(1, tray.cols - 1);
  }
  return tray.cols;
}

/**
 * Returns the center position (x, y) in "bead pitch units" (where 1 unit = 1 bead diameter = 5mm).
 * Padding is added by caller.
 */
export function getCellCenterUnits(
  row: number,
  col: number,
  layout: GridLayout
): { x: number; y: number } {
  if (layout === 'hex') {
    const xOffset = row % 2 === 1 ? 0.5 : 0;
    return {
      x: 0.5 + col + xOffset,
      y: 0.5 + row * HEX_ROW_HEIGHT_RATIO,
    };
  }
  return {
    x: 0.5 + col,
    y: 0.5 + row,
  };
}

export function getBoardDimensionsUnits(tray: TrayConfig): {
  width: number;
  height: number;
} {
  if (tray.layout === 'hex') {
    return {
      width: tray.cols,
      height: 1 + Math.max(0, tray.rows - 1) * HEX_ROW_HEIGHT_RATIO,
    };
  }
  return {
    width: tray.cols,
    height: tray.rows,
  };
}

/**
 * Finds the closest grid cell (row, col) from coordinates in bead pitch units.
 */
export function findNearestCell(
  ux: number,
  uy: number,
  tray: TrayConfig
): { row: number; col: number } | null {
  if (tray.layout === 'square') {
    const col = Math.floor(ux);
    const row = Math.floor(uy);
    if (isValidCell(row, col, tray)) {
      return { row, col };
    }
    return null;
  }

  // Hex staggered grid: check candidate rows around uy
  const approxRow = Math.round((uy - 0.5) / HEX_ROW_HEIGHT_RATIO);
  let bestCell: { row: number; col: number } | null = null;
  let bestDistSq = 0.52 * 0.52; // max snap radius slightly above 0.5

  for (let r = approxRow - 1; r <= approxRow + 1; r++) {
    if (r < 0 || r >= tray.rows) continue;
    const xOffset = r % 2 === 1 ? 0.5 : 0;
    const approxCol = Math.round(ux - 0.5 - xOffset);
    for (let c = approxCol - 1; c <= approxCol + 1; c++) {
      if (!isValidCell(r, c, tray)) continue;
      const center = getCellCenterUnits(r, c, 'hex');
      const dx = ux - center.x;
      const dy = uy - center.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        bestCell = { row: r, col: c };
      }
    }
  }

  return bestCell;
}

export function getMirroredCells(
  row: number,
  col: number,
  tray: TrayConfig,
  mirror: MirrorMode
): Array<{ row: number; col: number }> {
  const results: Array<{ row: number; col: number }> = [{ row, col }];

  const getMirrorCol = (r: number, c: number) => {
    const count = getRowColCount(r, tray);
    return count - 1 - c;
  };

  if (mirror === 'horizontal' || mirror === 'both') {
    const mc = getMirrorCol(row, col);
    if (isValidCell(row, mc, tray)) {
      results.push({ row, col: mc });
    }
  }

  if (mirror === 'vertical' || mirror === 'both') {
    const mr = tray.rows - 1 - row;
    if (isValidCell(mr, col, tray)) {
      // On hex grid, if parity differs between row and mr, adjust col to align visually
      if (tray.layout === 'hex' && row % 2 !== mr % 2) {
        const altCol = row % 2 === 1 ? col : col - 1;
        if (isValidCell(mr, altCol, tray)) {
          results.push({ row: mr, col: altCol });
        }
      } else {
        results.push({ row: mr, col });
      }
    }
  }

  if (mirror === 'both') {
    const mr = tray.rows - 1 - row;
    if (mr >= 0 && mr < tray.rows) {
      const baseCol =
        tray.layout === 'hex' && row % 2 !== mr % 2
          ? row % 2 === 1
            ? col
            : col - 1
          : col;
      const mc = getMirrorCol(mr, baseCol);
      if (isValidCell(mr, mc, tray)) {
        results.push({ row: mr, col: mc });
      }
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  return results.filter((cell) => {
    const k = cellKey(cell.row, cell.col);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function getNeighbors(
  row: number,
  col: number,
  tray: TrayConfig
): Array<{ row: number; col: number }> {
  const candidates: Array<[number, number]> =
    tray.layout === 'square'
      ? [
          [row - 1, col],
          [row + 1, col],
          [row, col - 1],
          [row, col + 1],
        ]
      : row % 2 === 0
      ? [
          [row, col - 1],
          [row, col + 1],
          [row - 1, col - 1],
          [row - 1, col],
          [row + 1, col - 1],
          [row + 1, col],
        ]
      : [
          [row, col - 1],
          [row, col + 1],
          [row - 1, col],
          [row - 1, col + 1],
          [row + 1, col],
          [row + 1, col + 1],
        ];

  return candidates
    .filter(([r, c]) => isValidCell(r, c, tray))
    .map(([r, c]) => ({ row: r, col: c }));
}

export function floodFillBeads(
  beads: BeadMap,
  startRow: number,
  startCol: number,
  targetColorId: string | null,
  tray: TrayConfig
): BeadMap {
  const startKey = cellKey(startRow, startCol);
  const originalColorId = beads[startKey]?.colorId ?? null;
  if (originalColorId === targetColorId) return beads;

  const next = { ...beads };
  const queue: Array<{ row: number; col: number }> = [
    { row: startRow, col: startCol },
  ];
  const visited = new Set<string>([startKey]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const key = cellKey(current.row, current.col);
    if (targetColorId === null) {
      delete next[key];
    } else {
      next[key] = { colorId: targetColorId };
    }

    for (const neighbor of getNeighbors(current.row, current.col, tray)) {
      const nKey = cellKey(neighbor.row, neighbor.col);
      if (visited.has(nKey)) continue;
      const nColor = beads[nKey]?.colorId ?? null;
      if (nColor === originalColorId) {
        visited.add(nKey);
        queue.push(neighbor);
      }
    }
  }

  return next;
}

export function getLineCells(
  startRow: number,
  startCol: number,
  endRow: number,
  endCol: number,
  tray: TrayConfig
): Array<{ row: number; col: number }> {
  const start = getCellCenterUnits(startRow, startCol, tray.layout);
  const end = getCellCenterUnits(endRow, endCol, tray.layout);
  const dist = Math.hypot(end.x - start.x, end.y - start.y);
  const steps = Math.max(1, Math.ceil(dist * 2.5));
  const seen = new Set<string>();
  const cells: Array<{ row: number; col: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ux = start.x + (end.x - start.x) * t;
    const uy = start.y + (end.y - start.y) * t;
    const nearest = findNearestCell(ux, uy, tray);
    if (nearest) {
      const k = cellKey(nearest.row, nearest.col);
      if (!seen.has(k)) {
        seen.add(k);
        cells.push(nearest);
      }
    }
  }
  return cells;
}

export function getRectCells(
  startRow: number,
  startCol: number,
  endRow: number,
  endCol: number,
  tray: TrayConfig
): Array<{ row: number; col: number }> {
  const minR = Math.min(startRow, endRow);
  const maxR = Math.max(startRow, endRow);
  const minC = Math.min(startCol, endCol);
  const maxC = Math.max(startCol, endCol);
  const cells: Array<{ row: number; col: number }> = [];

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (r === minR || r === maxR || c === minC || c === maxC) {
        if (isValidCell(r, c, tray)) {
          cells.push({ row: r, col: c });
        }
      }
    }
  }
  return cells;
}

export function shiftBeads(
  beads: BeadMap,
  direction:
    | 'left'
    | 'right'
    | 'up'
    | 'down'
    | 'up-left'
    | 'up-right'
    | 'down-left'
    | 'down-right',
  tray: TrayConfig
): BeadMap {
  const next: BeadMap = {};
  for (const [k, val] of Object.entries(beads)) {
    const [r, c] = parseCellKey(k);
    let nr = r;
    let nc = c;

    if (tray.layout === 'square') {
      if (direction === 'left') nc -= 1;
      if (direction === 'right') nc += 1;
      if (direction === 'up') nr -= 1;
      if (direction === 'down') nr += 1;
    } else if (direction === 'left') {
      nc -= 1;
    } else if (direction === 'right') {
      nc += 1;
    } else if (direction === 'up-left') {
      nr -= 1;
      nc += r % 2 === 1 ? 0 : -1;
    } else if (direction === 'up-right') {
      nr -= 1;
      nc += r % 2 === 1 ? 1 : 0;
    } else if (direction === 'down-left') {
      nr += 1;
      nc += r % 2 === 1 ? 0 : -1;
    } else if (direction === 'down-right') {
      nr += 1;
      nc += r % 2 === 1 ? 1 : 0;
    }

    if (isValidCell(nr, nc, tray)) {
      next[cellKey(nr, nc)] = val;
    }
  }
  return next;
}

export function resizeBeadMap(beads: BeadMap, nextTray: TrayConfig): BeadMap {
  const next: BeadMap = {};
  for (const [k, val] of Object.entries(beads)) {
    const [r, c] = parseCellKey(k);
    if (isValidCell(r, c, nextTray)) {
      next[k] = val;
    }
  }
  return next;
}
