import React from 'react';
import { getContrastTextColor } from '../data/palette';
import { BeadColor } from '../types/beads';

interface BeadGraphicProps {
  cx: number;
  cy: number;
  radius: number;
  color: BeadColor;
  showCode?: boolean;
  dimmed?: boolean;
  ghost?: boolean;
}

function buildStarPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 8
): string {
  const coords: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    coords.push(`${(cx + Math.cos(angle) * r).toFixed(3)},${(cy + Math.sin(angle) * r).toFixed(3)}`);
  }
  return coords.join(' ');
}

function buildHexPoints(cx: number, cy: number, r: number): string {
  const coords: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    coords.push(`${(cx + Math.cos(angle) * r).toFixed(3)},${(cy + Math.sin(angle) * r).toFixed(3)}`);
  }
  return coords.join(' ');
}

export const BeadGraphic: React.FC<BeadGraphicProps> = React.memo(
  ({ cx, cy, radius, color, showCode = false, dimmed = false, ghost = false }) => {
    const opacity = ghost ? 0.45 : dimmed ? 0.22 : 1;
    const isLight =
      color.id === 's-white' ||
      color.id === 't-white' ||
      color.id === 'j-clear' ||
      color.id === 's-cream' ||
      color.id === 's-yellow';
    const strokeColor = isLight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(15, 23, 42, 0.16)';
    const textColor = getContrastTextColor(color.hex);

    return (
      <g opacity={opacity} style={{ pointerEvents: 'none' }}>
        {color.finish === 'star' ? (
          <>
            <polygon
              points={buildStarPoints(cx, cy, radius * 1.03, radius * 0.66, 8)}
              fill={color.hex}
              stroke={strokeColor}
              strokeWidth={radius * 0.08}
              strokeLinejoin="round"
            />
            <circle
              cx={cx - radius * 0.18}
              cy={cy - radius * 0.18}
              r={radius * 0.22}
              fill="rgba(255,255,255,0.48)"
            />
          </>
        ) : color.finish === 'jewel' ? (
          <>
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill={color.hex}
              stroke={strokeColor}
              strokeWidth={radius * 0.08}
            />
            <polygon
              points={buildHexPoints(cx, cy, radius * 0.62)}
              fill="rgba(255, 255, 255, 0.24)"
              stroke="rgba(255, 255, 255, 0.55)"
              strokeWidth={radius * 0.05}
            />
            <line
              x1={cx - radius * 0.52}
              y1={cy - radius * 0.52}
              x2={cx + radius * 0.52}
              y2={cy + radius * 0.52}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth={radius * 0.05}
            />
            <line
              x1={cx + radius * 0.52}
              y1={cy - radius * 0.52}
              x2={cx - radius * 0.52}
              y2={cy + radius * 0.52}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth={radius * 0.05}
            />
            <circle
              cx={cx - radius * 0.26}
              cy={cy - radius * 0.26}
              r={radius * 0.18}
              fill="rgba(255,255,255,0.75)"
            />
          </>
        ) : (
          <>
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill={color.hex}
              stroke={strokeColor}
              strokeWidth={radius * 0.08}
            />
            {/* Soft bottom-right inner shade */}
            <circle
              cx={cx + radius * 0.12}
              cy={cy + radius * 0.14}
              r={radius * 0.72}
              fill="none"
              stroke="rgba(0,0,0,0.08)"
              strokeWidth={radius * 0.14}
            />
            {/* Specular highlight */}
            <ellipse
              cx={cx - radius * 0.26}
              cy={cy - radius * 0.28}
              rx={radius * 0.28}
              ry={radius * 0.18}
              transform={`rotate(-35 ${cx - radius * 0.26} ${cy - radius * 0.28})`}
              fill="rgba(255, 255, 255, 0.58)"
            />
          </>
        )}

        {showCode && !ghost && (
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fill={textColor}
            fontSize={radius * 0.76}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {color.code}
          </text>
        )}
      </g>
    );
  }
);

BeadGraphic.displayName = 'BeadGraphic';
