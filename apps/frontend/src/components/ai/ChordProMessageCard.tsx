import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChordProPreview } from '@chord-maker/ui';
import type { ParseResult } from 'shared';
import { createSong, parseChordPro } from '../../api';
import { saveAiDraft } from '../../utils/aiDraft';

export interface ChordProMessageData {
  chordpro: string;
  preview: ParseResult | null;
  parseError: string | null;
}

export function ChordProMessageCard({ data }: { data: ChordProMessageData }) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<ParseResult | null>(data.preview);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(data.parseError);

  useEffect(() => {
    setPreview(data.preview);
    setError(data.parseError);
    if (data.preview || !data.chordpro.trim()) return;

    let cancelled = false;
    void parseChordPro(data.chordpro)
      .then((result) => {
        if (!cancelled) {
          setPreview(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setPreview(null);
          setError(err instanceof Error ? err.message : 'ChordPro 無法解析');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [data.chordpro, data.parseError, data.preview]);

  const handleSave = async () => {
    if (!data.chordpro.trim() || !preview) return;
    setSaving(true);
    setError(null);
    try {
      const song = await createSong({
        title: preview.title || '未命名歌譜',
        artist: preview.artist ?? undefined,
        key: preview.key ?? undefined,
        bpm: preview.tempo ?? undefined,
        content: data.chordpro,
      });
      navigate(`/songs/${song.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  const handleSendToEditor = () => {
    if (!data.chordpro.trim()) return;
    saveAiDraft({
      title: preview?.title || '未命名歌譜',
      artist: preview?.artist ?? undefined,
      key: preview?.key ?? undefined,
      bpm: preview?.tempo ?? undefined,
      content: data.chordpro,
    });
    navigate('/songs/new');
  };

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-base-300 bg-base-100 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">ChordPro 草稿</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={!data.chordpro.trim()}
            onClick={handleSendToEditor}
          >
            送到編輯器
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!data.chordpro.trim() || !preview || saving}
            onClick={() => void handleSave()}
          >
            {saving ? '儲存中...' : '存成歌譜'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-warning py-2 text-sm">
          <span>{error}</span>
        </div>
      )}

      <pre className="max-h-56 overflow-auto rounded-lg bg-base-200 p-3 font-mono text-xs whitespace-pre-wrap">
        {data.chordpro}
      </pre>

      {preview ? (
        <ChordProPreview preview={preview} />
      ) : (
        <p className="text-sm text-base-content/50">正在準備和弦預覽...</p>
      )}
    </div>
  );
}
