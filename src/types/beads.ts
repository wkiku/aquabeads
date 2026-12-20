export type BeadFinish = 'solid' | 'jewel' | 'polygon' | 'star';

export type GridLayout = 'hex' | 'square';

export type DrawingTool = 'pen' | 'eraser' | 'fill' | 'eyedropper' | 'line' | 'rect';

export type MirrorMode = 'none' | 'horizontal' | 'vertical' | 'both';

export interface BeadColor {
  id: string;
  code: string;
  name: string;
  hex: string;
  hex2?: string;
  rgb: [number, number, number];
  finish: BeadFinish;
}

export interface BeadCell {
  colorId: string;
}

export type BeadMap = Record<string, BeadCell>;

export interface TrayConfig {
  cols: number;
  rows: number;
  layout: GridLayout;
}

export interface BeadTemplate {
  id: string;
  title: string;
  category: string;
  tray: TrayConfig;
  beads: BeadMap;
  createdAt: string;
  updatedAt: string;
  isPreset?: boolean;
}

export interface TracingUnderlay {
  dataUrl: string;
  opacity: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation?: number;
  visible: boolean;
}

export interface PrintSettings {
  showGridLines: boolean;
  showLegend: boolean;
  mirrorFlip: boolean;
  scaleRuler: boolean;
}
