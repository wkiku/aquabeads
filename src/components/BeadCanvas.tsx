import React, { useMemo, useRef, useState } from 'react';
import { PALETTE_MAP } from '../data/palette';
import {
  BeadMap,
  DrawingTool,
  MirrorMode,
  TracingUnderlay,
  TrayConfig,
} from '../types/beads';
import {
  cellKey,
  findNearestCell,
  getBoardDimensionsUnits,
  getCellCenterUnits,
  getLineCells,
  getMirroredCells,
  getRectCells,
  getRowColCount,
} from '../utils/gridMath';
import { BeadGraphic } from './BeadGraphic';

interface BeadCanvasProps {
  tray: TrayConfig;
  beads: BeadMap;
  activeColorId: string;
  activeTool: DrawingTool;
  mirrorMode: MirrorMode;
  showCoordinates: boolean;
  zoom: number;
  highlightedColorId: string | null;
  underlay: TracingUnderlay | null;
  onPaintCells: (
    cells: Array<{ row: number; col: number }>,
    colorId: string | null,
    commitHistory: boolean
  ) => void;
  onFloodFill: (row: number, col: number) => void;
  onPickColor: (colorId: string) => void;
  onStrokeComplete: () => void;
}

export const BeadCanvas: React.FC<BeadCanvasProps> = ({
  tray,
  beads,
  activeColorId,
  activeTool,
  mirrorMode,
  showCoordinates,
  zoom,
  highlightedColorId,
  underlay,
  onPaintCells,
  onFloodFill,
  onPickColor,
  onStrokeComplete,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(
    null
  );
  const [dragStart, setDragStart] = useState<{ row: number; col: number } | null>(
    null
  );
  const [isDrawing, setIsDrawing] = useState(false);
  const [eraseModeDuringDrag, setEraseModeDuringDrag] = useState(false);

  const paddingUnits = showCoordinates ? 1.1 : 0.45;
  const boardUnits = useMemo(() => getBoardDimensionsUnits(tray), [tray]);
  const viewBoxWidth = boardUnits.width + paddingUnits * 2;
  const viewBoxHeight = boardUnits.height + paddingUnits * 2;

  const basePxPerUnit = 28;
  const svgWidthPx = Math.round(viewBoxWidth * basePxPerUnit * zoom);
  const svgHeightPx = Math.round(viewBoxHeight * basePxPerUnit * zoom);

  const getCellFromPointer = (
    e: React.PointerEvent<SVGSVGElement>
  ): { row: number; col: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const ux = ((e.clientX - rect.left) / rect.width) * viewBoxWidth - paddingUnits;
    const uy = ((e.clientY - rect.top) / rect.height) * viewBoxHeight - paddingUnits;
    return findNearestCell(ux, uy, tray);
  };

  const applyWithMirror = (
    cells: Array<{ row: number; col: number }>
  ): Array<{ row: number; col: number }> => {
    if (mirrorMode === 'none') return cells;
    const expanded: Array<{ row: number; col: number }> = [];
    const seen = new Set<string>();
    for (const cell of cells) {
      for (const m of getMirroredCells(cell.row, cell.col, tray, mirrorMode)) {
        const k = cellKey(m.row, m.col);
        if (!seen.has(k)) {
          seen.add(k);
          expanded.push(m);
        }
      }
    }
    return expanded;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.button !== 2) return;
    const cell = getCellFromPointer(e);
    if (!cell) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const isRightClick = e.button === 2;

    if (activeTool === 'eyedropper' && !isRightClick) {
      const existing = beads[cellKey(cell.row, cell.col)];
      if (existing) {
        onPickColor(existing.colorId);
      }
      return;
    }

    if (activeTool === 'fill' && !isRightClick) {
      onFloodFill(cell.row, cell.col);
      return;
    }

    if ((activeTool === 'line' || activeTool === 'rect') && !isRightClick) {
      setDragStart(cell);
      setHoverCell(cell);
      setIsDrawing(true);
      return;
    }

    const erasing = isRightClick || activeTool === 'eraser';
    setEraseModeDuringDrag(erasing);
    setIsDrawing(true);
    const targets = applyWithMirror([cell]);
    onPaintCells(targets, erasing ? null : activeColorId, false);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const cell = getCellFromPointer(e);
    setHoverCell(cell);
    if (!isDrawing || !cell) return;

    if (activeTool === 'line' || activeTool === 'rect') {
      return;
    }

    const targets = applyWithMirror([cell]);
    onPaintCells(targets, eraseModeDuringDrag ? null : activeColorId, false);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if ((activeTool === 'line' || activeTool === 'rect') && dragStart && hoverCell) {
      const baseCells =
        activeTool === 'line'
          ? getLineCells(dragStart.row, dragStart.col, hoverCell.row, hoverCell.col, tray)
          : getRectCells(dragStart.row, dragStart.col, hoverCell.row, hoverCell.col, tray);
      onPaintCells(applyWithMirror(baseCells), activeColorId, true);
    } else {
      onStrokeComplete();
    }

    setIsDrawing(false);
    setDragStart(null);
    setEraseModeDuringDrag(false);
  };

  // Build preview cells for hover / shape drag
  const previewCells = useMemo(() => {
    if (!hoverCell) return [];
    if (isDrawing && dragStart && activeTool === 'line') {
      return applyWithMirror(
        getLineCells(dragStart.row, dragStart.col, hoverCell.row, hoverCell.col, tray)
      );
    }
    if (isDrawing && dragStart && activeTool === 'rect') {
      return applyWithMirror(
        getRectCells(dragStart.row, dragStart.col, hoverCell.row, hoverCell.col, tray)
      );
    }
    if (!isDrawing && (activeTool === 'pen' || activeTool === 'line' || activeTool === 'rect')) {
      return applyWithMirror([hoverCell]);
    }
    return [];
  }, [hoverCell, isDrawing, dragStart, activeTool, tray, mirrorMode]);

  const activeColor = PALETTE_MAP[activeColorId];

  // Peg grid holes
  const gridCells = useMemo(() => {
    const list: Array<{ row: number; col: number; x: number; y: number }> = [];
    for (let r = 0; r < tray.rows; r++) {
      const cols = getRowColCount(r, tray);
      for (let c = 0; c < cols; c++) {
        const center = getCellCenterUnits(r, c, tray.layout);
        list.push({
          row: r,
          col: c,
          x: center.x + paddingUnits,
          y: center.y + paddingUnits,
        });
      }
    }
    return list;
  }, [tray, paddingUnits]);

  return (
    <div className="relative flex items-start justify-center p-4 select-none">
      <svg
        ref={svgRef}
        width={svgWidthPx}
        height={svgHeightPx}
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setHoverCell(null);
          if (isDrawing && activeTool !== 'line' && activeTool !== 'rect') {
            onStrokeComplete();
            setIsDrawing(false);
          }
        }}
        className="touch-none rounded-xl bg-white border border-slate-200 shadow-sm cursor-crosshair"
        style={{ maxWidth: '100%', height: 'auto' }}
      >
        {/* Subtle tray base */}
        <rect
          x={paddingUnits - 0.2}
          y={paddingUnits - 0.2}
          width={boardUnits.width + 0.4}
          height={boardUnits.height + 0.4}
          rx={0.25}
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth={0.04}
        />

        {/* Optional Tracing Underlay Image */}
        {underlay && underlay.visible && (
          <g
            opacity={underlay.opacity}
            style={{ pointerEvents: 'none' }}
            transform={`rotate(${underlay.rotation ?? 0} ${paddingUnits + boardUnits.width / 2 + underlay.offsetX} ${paddingUnits + boardUnits.height / 2 + underlay.offsetY})`}
          >
            <image
              href={underlay.dataUrl}
              x={
                paddingUnits +
                (boardUnits.width * (1 - underlay.scale)) / 2 +
                underlay.offsetX
              }
              y={
                paddingUnits +
                (boardUnits.height * (1 - underlay.scale)) / 2 +
                underlay.offsetY
              }
              width={boardUnits.width * underlay.scale}
              height={boardUnits.height * underlay.scale}
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        )}

        {/* Mirror guide lines */}
        {(mirrorMode === 'horizontal' || mirrorMode === 'both') && (
          <line
            x1={paddingUnits + boardUnits.width / 2}
            y1={paddingUnits - 0.15}
            x2={paddingUnits + boardUnits.width / 2}
            y2={paddingUnits + boardUnits.height + 0.15}
            stroke="#0284C7"
            strokeWidth={0.05}
            strokeDasharray="0.16 0.14"
            opacity={0.65}
          />
        )}
        {(mirrorMode === 'vertical' || mirrorMode === 'both') && (
          <line
            x1={paddingUnits - 0.15}
            y1={paddingUnits + boardUnits.height / 2}
            x2={paddingUnits + boardUnits.width + 0.15}
            y2={paddingUnits + boardUnits.height / 2}
            stroke="#0284C7"
            strokeWidth={0.05}
            strokeDasharray="0.16 0.14"
            opacity={0.65}
          />
        )}

        {/* Optional coordinate labels */}
        {showCoordinates && (
          <g fill="#64748B" fontSize={0.34} fontFamily="JetBrains Mono, monospace">
            {Array.from({ length: tray.cols }).map((_, c) => (
              <text
                key={`col-${c}`}
                x={paddingUnits + 0.5 + c}
                y={paddingUnits - 0.42}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {c + 1}
              </text>
            ))}
            {Array.from({ length: tray.rows }).map((_, r) => {
              const center = getCellCenterUnits(r, 0, tray.layout);
              return (
                <text
                  key={`row-${r}`}
                  x={paddingUnits - 0.5}
                  y={paddingUnits + center.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {r + 1}
                </text>
              );
            })}
          </g>
        )}

        {/* Tray peg sockets */}
        {gridCells.map(({ row, col, x, y }) => {
          const isHovered = hoverCell?.row === row && hoverCell?.col === col;
          return (
            <g key={`peg-${row}-${col}`}>
              <circle
                cx={x}
                cy={y}
                r={0.44}
                fill={isHovered ? '#E0F2FE' : 'rgba(241, 245, 249, 0.55)'}
                stroke={isHovered ? '#38BDF8' : '#CBD5E1'}
                strokeWidth={isHovered ? 0.05 : 0.03}
              />
              <circle cx={x} cy={y} r={0.08} fill="#CBD5E1" />
            </g>
          );
        })}

        {/* Placed Beads */}
        {gridCells.map(({ row, col, x, y }) => {
          const placed = beads[cellKey(row, col)];
          if (!placed) return null;
          const color = PALETTE_MAP[placed.colorId];
          if (!color) return null;
          const isDimmed =
            highlightedColorId !== null && highlightedColorId !== color.id;
          return (
            <BeadGraphic
              key={`bead-${row}-${col}`}
              cx={x}
              cy={y}
              radius={0.46}
              color={color}
              dimmed={isDimmed}
            />
          );
        })}

        {/* Ghost Preview Beads */}
        {activeColor &&
          previewCells.map(({ row, col }) => {
            const center = getCellCenterUnits(row, col, tray.layout);
            return (
              <BeadGraphic
                key={`preview-${row}-${col}`}
                cx={center.x + paddingUnits}
                cy={center.y + paddingUnits}
                radius={0.46}
                color={activeColor}
                ghost
              />
            );
          })}
      </svg>
    </div>
  );
};
