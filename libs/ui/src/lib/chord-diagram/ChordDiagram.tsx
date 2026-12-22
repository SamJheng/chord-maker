import { buildChordDiagramSvg } from './buildChordDiagramSvg';
import type { ChordDiagramProps } from './chordDiagram.types';

export type { ChordDiagramTheme } from './chordDiagram.types';

export function ChordDiagram({
  definition,
  className,
  theme = 'screen',
}: ChordDiagramProps) {
  return (
    <div
      className={className}
      title={definition.name}
      dangerouslySetInnerHTML={{ __html: buildChordDiagramSvg(definition, theme) }}
    />
  );
}
