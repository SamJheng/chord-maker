import type { DiagramPalette } from './chordDiagram.types';

export const SCREEN_PALETTE: DiagramPalette = {
  label: 'var(--color-base-content, #111111)',
  mute: 'var(--color-base-content, #111111)',
  openStroke: 'var(--color-base-content, #111111)',
  nut: 'var(--color-base-content, #111111)',
  fretLabel: 'var(--color-base-content, #333333)',
  fretLine: 'color-mix(in oklab, var(--color-base-content, #111111) 35%, transparent)',
  stringLine: 'color-mix(in oklab, var(--color-base-content, #111111) 70%, transparent)',
  dot: 'var(--color-base-content, #111111)',
  finger: 'var(--color-base-100, #ffffff)',
};

export const PRINT_PALETTE: DiagramPalette = {
  label: '#111111',
  mute: '#111111',
  openStroke: '#111111',
  nut: '#111111',
  fretLabel: '#333333',
  fretLine: 'rgba(17,17,17,0.35)',
  stringLine: 'rgba(17,17,17,0.7)',
  dot: '#111111',
  finger: '#ffffff',
};

export const STRINGS = 6;
export const FRETS = 4;
export const W = 108; // SVG 總寬
export const H = 138; // SVG 總高
export const ML = 22; // 左邊距（留給品格號碼）
export const MT = 36; // 上邊距（留給和弦名稱 + 空弦標記）
export const SS = 14; // 弦間距 (string spacing)
export const FS = 16; // 品間距 (fret spacing)
export const DR = 6; // 按點半徑 (dot radius)
export const GRID_W = (STRINGS - 1) * SS;
export const GRID_H = FRETS * FS;
