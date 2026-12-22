import type { ParseResult } from 'shared';
import { ChordDiagram } from '@chord-maker/ui';

export interface SongPdfMeta {
  title: string;
  artist?: string;
  key?: string;
  bpm?: number;
}

interface Props {
  meta: SongPdfMeta;
  preview: ParseResult;
}

export function SongPdfDocument({ meta, preview }: Props) {
  const details = [
    meta.artist?.trim() ? `演唱者：${meta.artist.trim()}` : null,
    meta.key?.trim() ? `調性：${meta.key.trim()}` : null,
    meta.bpm ? `BPM：${meta.bpm}` : null,
  ].filter((item): item is string => Boolean(item));

  return (
    <article className="song-pdf-document">
      <header className="song-pdf-header">
        <h1>{meta.title.trim() || '未命名歌譜'}</h1>
        {details.length > 0 && <p>{details.join('　')}</p>}
      </header>

      {preview.definitions.length > 0 && (
        <section className="song-pdf-diagrams">
          <h2>和弦指法</h2>
          <div className="song-pdf-diagram-list">
            {preview.definitions.map((def) => (
              <ChordDiagram key={def.name} definition={def} theme="print" />
            ))}
          </div>
        </section>
      )}

      <div
        className="chord-sheet song-pdf-sheet"
        dangerouslySetInnerHTML={{ __html: preview.html }}
      />
    </article>
  );
}
