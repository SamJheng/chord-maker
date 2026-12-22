import type { ChordDefinition } from 'shared';

export type ChordDiagramTheme = 'screen' | 'print';

export interface ChordDiagramProps {
  definition: ChordDefinition;
  className?: string;
  theme?: ChordDiagramTheme;
}

export interface DiagramPalette {
  label: string;
  mute: string;
  openStroke: string;
  nut: string;
  fretLabel: string;
  fretLine: string;
  stringLine: string;
  dot: string;
  finger: string;
}

export interface Barre {
  finger: number;
  fret: number;
  from: number;
  to: number;
}
