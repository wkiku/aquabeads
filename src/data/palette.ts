import { BeadColor, BeadFinish } from '../types/beads';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function makeColor(
  id: string,
  code: string,
  name: string,
  hex: string,
  finish: BeadFinish
): BeadColor {
  return {
    id,
    code,
    name,
    hex,
    rgb: hexToRgb(hex),
    finish,
  };
}

export const BEAD_PALETTE: BeadColor[] = [
  // まるビーズ (Solid Round Beads)
  makeColor('s-white', 'A1', 'しろ', '#F8FAFC', 'solid'),
  makeColor('s-black', 'A2', 'くろ', '#1E293B', 'solid'),
  makeColor('s-gray', 'A3', 'グレー', '#94A3B8', 'solid'),
  makeColor('s-red', 'A4', 'あか', '#E11D48', 'solid'),
  makeColor('s-pink', 'A5', 'ピンク', '#F472B6', 'solid'),
  makeColor('s-sakura', 'A6', 'さくらいろ', '#FBCFE8', 'solid'),
  makeColor('s-orange', 'A7', 'オレンジ', '#F97316', 'solid'),
  makeColor('s-peach', 'A8', 'ペールオレンジ', '#FDBA8C', 'solid'),
  makeColor('s-yellow', 'A9', 'きいろ', '#FACC15', 'solid'),
  makeColor('s-cream', 'B1', 'クリーム', '#FEF08A', 'solid'),
  makeColor('s-lime', 'B2', 'きみどり', '#84CC16', 'solid'),
  makeColor('s-green', 'B3', 'みどり', '#16A34A', 'solid'),
  makeColor('s-mint', 'B4', 'ミント', '#5EEAD4', 'solid'),
  makeColor('s-sky', 'B5', 'みずいろ', '#38BDF8', 'solid'),
  makeColor('s-blue', 'B6', 'あお', '#2563EB', 'solid'),
  makeColor('s-navy', 'B7', 'こんいろ', '#1E3A8A', 'solid'),
  makeColor('s-lavender', 'B8', 'ラベンダー', '#C4B5FD', 'solid'),
  makeColor('s-purple', 'B9', 'むらさき', '#7C3AED', 'solid'),
  makeColor('s-camel', 'C1', 'キャラメル', '#D97706', 'solid'),
  makeColor('s-brown', 'C2', 'ちゃいろ', '#78350F', 'solid'),

  // キラキラビーズ (Jewel Faceted Beads)
  makeColor('j-clear', 'K1', 'とうめい', '#E2E8F0', 'jewel'),
  makeColor('j-red', 'K2', 'キラキラあか', '#F43F5E', 'jewel'),
  makeColor('j-pink', 'K3', 'キラキラピンク', '#EC4899', 'jewel'),
  makeColor('j-orange', 'K4', 'キラキラオレンジ', '#FB923C', 'jewel'),
  makeColor('j-yellow', 'K5', 'キラキラきいろ', '#EAB308', 'jewel'),
  makeColor('j-green', 'K6', 'キラキラみどり', '#22C55E', 'jewel'),
  makeColor('j-aqua', 'K7', 'キラキラみずいろ', '#06B6D4', 'jewel'),
  makeColor('j-blue', 'K8', 'キラキラあお', '#3B82F6', 'jewel'),
  makeColor('j-purple', 'K9', 'キラキラむらさき', '#A855F7', 'jewel'),
  makeColor('j-brown', 'K0', 'キラキラちゃいろ', '#B45309', 'jewel'),

  // スタービーズ (Star Beads)
  makeColor('t-white', 'S1', 'スターしろ', '#F1F5F9', 'star'),
  makeColor('t-black', 'S2', 'スターくろ', '#334155', 'star'),
  makeColor('t-red', 'S3', 'スターあか', '#EF4444', 'star'),
  makeColor('t-pink', 'S4', 'スターピンク', '#F472B6', 'star'),
  makeColor('t-orange', 'S5', 'スターオレンジ', '#FB923C', 'star'),
  makeColor('t-yellow', 'S6', 'スターきいろ', '#FDE047', 'star'),
  makeColor('t-lime', 'S7', 'スターきみどり', '#A3E635', 'star'),
  makeColor('t-green', 'S8', 'スターみどり', '#10B981', 'star'),
  makeColor('t-sky', 'S9', 'スターみずいろ', '#22D3EE', 'star'),
  makeColor('t-blue', 'S0', 'スターあお', '#2563EB', 'star'),
  makeColor('t-purple', 'SA', 'スターむらさき', '#8B5CF6', 'star'),
  makeColor('t-brown', 'SB', 'スターちゃいろ', '#92400E', 'star'),
];

export const PALETTE_MAP: Record<string, BeadColor> = Object.fromEntries(
  BEAD_PALETTE.map((c) => [c.id, c])
);

export const FINISH_LABELS: Record<BeadFinish, string> = {
  solid: 'まるビーズ',
  jewel: 'キラキラビーズ',
  star: 'スタービーズ',
};

export function getContrastTextColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}
