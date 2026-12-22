import { useEffect, useMemo, useRef, useState } from 'react';
import type { ParseResult } from 'shared';
import { ChordDiagram } from '../chord-diagram';

interface Props {
  preview: ParseResult;
  className?: string;
}

/**
 * 渲染 ChordPro 解析結果：
 * - 和弦指法圖可橫向捲動，點歌譜上的和弦會對到對應指法
 * - 歌譜主體（chord-sheet HTML）
 */
export function ChordProPreview({ preview, className }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const selectedChipRef = useRef<HTMLButtonElement>(null);
  const [selectedChord, setSelectedChord] = useState<string | null>(null);
  const definitionNames = useMemo(
    () => new Set(preview.definitions.map((definition) => definition.name)),
    [preview.definitions],
  );

  useEffect(() => {
    setSelectedChord(null);
  }, [preview.html]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const chordEl = target?.closest('.chord');
      const chord = chordEl?.textContent?.trim();
      if (!chord) return;
      setSelectedChord(chord);
    };

    sheet.addEventListener('click', handleClick);
    return () => sheet.removeEventListener('click', handleClick);
  }, [preview.html]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.querySelectorAll('.chord').forEach((node) => {
      const chord = node.textContent?.trim() ?? '';
      node.classList.toggle('is-selected', Boolean(selectedChord) && chord === selectedChord);
      node.classList.toggle('has-diagram', definitionNames.has(chord));
    });
  }, [preview.html, selectedChord, definitionNames]);

  useEffect(() => {
    selectedChipRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: 'smooth',
    });
  }, [selectedChord]);

  return (
    <div className={['chord-pro-preview', className].filter(Boolean).join(' ')}>
      {preview.definitions.length > 0 && (
        <div className="chord-diagram-strip mb-5">
          <p className="text-xs text-base-content/50 mb-2 uppercase tracking-wider">
            和弦指法
            {selectedChord ? ` · ${selectedChord}` : ' · 點歌譜上的和弦可對照'}
          </p>
          <div className="chord-diagram-strip-list">
            {preview.definitions.map((def) => (
              <button
                key={def.name}
                ref={selectedChord === def.name ? selectedChipRef : undefined}
                type="button"
                className={`chord-diagram-chip ${selectedChord === def.name ? 'is-selected' : ''}`}
                onClick={() => setSelectedChord(def.name)}
              >
                <ChordDiagram definition={def} />
              </button>
            ))}
          </div>
          <div className="divider my-3" />
        </div>
      )}

      <div
        ref={sheetRef}
        className="chord-sheet font-mono text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: preview.html }}
      />
    </div>
  );
}
