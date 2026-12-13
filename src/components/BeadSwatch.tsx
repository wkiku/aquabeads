import React from 'react';
import { BeadColor } from '../types/beads';

interface BeadSwatchProps {
  color: BeadColor;
  size?: number;
  className?: string;
}

export const BeadSwatch: React.FC<BeadSwatchProps> = ({
  color,
  size = 24,
  className = '',
}) => {
  const shapeStyle: React.CSSProperties =
    color.finish === 'star'
      ? {
          clipPath:
            'polygon(50% 0%, 63% 18%, 86% 14%, 80% 31%, 100% 50%, 80% 69%, 86% 86%, 63% 82%, 50% 100%, 37% 82%, 14% 86%, 20% 69%, 0% 50%, 20% 31%, 14% 14%, 37% 18%)',
        }
      : color.finish === 'polygon'
      ? {
          clipPath:
            'polygon(7% 26%, 50% 1%, 93% 26%, 93% 74%, 50% 99%, 7% 74%)',
        }
      : { borderRadius: '9999px' };

  return (
    <span
      className={`relative block border border-slate-900/15 shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        background: color.hex2
          ? `linear-gradient(135deg, ${color.hex} 50%, ${color.hex2} 50%)`
          : color.hex,
        ...shapeStyle,
      }}
      aria-hidden="true"
    >
      {color.finish === 'star' && (
        <span
          className="absolute rounded-full"
          style={{
            width: '22%',
            height: '22%',
            left: '20%',
            top: '20%',
            background: 'rgba(255, 255, 255, 0.48)',
          }}
        />
      )}
      {color.finish === 'jewel' && (
        <>
          <span
            className="absolute inset-[19%] block"
            style={{
              background: 'rgba(255, 255, 255, 0.24)',
              border: '1px solid rgba(255, 255, 255, 0.55)',
              clipPath:
                'polygon(7% 26%, 50% 1%, 93% 26%, 93% 74%, 50% 99%, 7% 74%)',
            }}
          />
          <span
            className="absolute block"
            style={{
              width: '74%',
              height: '5%',
              left: '13%',
              top: '47%',
              background: 'rgba(255, 255, 255, 0.42)',
              transform: 'rotate(45deg)',
            }}
          />
          <span
            className="absolute block"
            style={{
              width: '74%',
              height: '5%',
              left: '13%',
              top: '47%',
              background: 'rgba(255, 255, 255, 0.42)',
              transform: 'rotate(-45deg)',
            }}
          />
          <span
            className="absolute rounded-full"
            style={{
              width: '18%',
              height: '18%',
              left: '18%',
              top: '18%',
              background: 'rgba(255,255,255,0.75)',
            }}
          />
        </>
      )}
      {color.finish === 'solid' && (
        <>
          <span
            className="absolute rounded-full"
            style={{
              inset: '12%',
              border: '1.5px solid rgba(0,0,0,0.08)',
              boxShadow: 'inset -1px -1px 2px rgba(0,0,0,0.04)',
            }}
          />
          <span
            className="absolute rounded-full"
            style={{
              width: '28%',
              height: '18%',
              left: '20%',
              top: '16%',
              background: 'rgba(255, 255, 255, 0.58)',
              transform: 'rotate(-35deg)',
            }}
          />
        </>
      )}
    </span>
  );
};
