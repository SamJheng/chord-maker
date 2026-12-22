import { useNavigate, useParams } from 'react-router-dom';
import { ChordProPreview } from '@chord-maker/ui';
import { useSongPlayer } from '../hooks/useSongPlayer';
import { useSongPdfExport } from '../hooks/useSongPdfExport';
import { chordProFilename, downloadTextFile } from '../utils/songFiles';
import { keyOptions, transposeBetweenKeys } from '../utils/musicKeys';

export function SongPlayPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    song,
    preview,
    loading,
    error,
    transpose,
    setTranspose,
    capo,
    setCapo,
    applyCapo,
    setApplyCapo,
  } = useSongPlayer(id);
  const { exporting, exportError, exportPdf } = useSongPdfExport();

  const handleExportPdf = () => {
    if (!song || !preview) return;
    void exportPdf({
      title: song.title,
      artist: song.artist,
      key: preview.key ?? song.key,
      bpm: song.bpm,
      preview,
    });
  };

  const handleExportChordPro = () => {
    if (!song) return;
    downloadTextFile(chordProFilename(song.title), song.content);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (error && !song) {
    return (
      <div className="p-6">
        <div className="max-w-3xl mx-auto alert alert-error">
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!song) return null;

  return (
    <div className="p-6 print-root">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex flex-wrap items-start gap-3 no-print">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/songs')}>
            ← 返回
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold truncate">{song.title}</h1>
            <div className="flex flex-wrap gap-2 mt-2">
              {song.artist && (
                <span className="badge badge-secondary badge-sm">🎤 {song.artist}</span>
              )}
              {preview?.originalKey && (
                <span className="badge badge-ghost badge-sm">
                  原調 {preview.originalKey}
                </span>
              )}
              {preview?.key && (
                <span className="badge badge-primary badge-sm">現調 {preview.key}</span>
              )}
              {song.bpm && (
                <span className="badge badge-ghost badge-sm">{song.bpm} BPM</span>
              )}
              {capo ? (
                <span className="badge badge-accent badge-sm">Capo {capo}</span>
              ) : null}
            </div>
          </div>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate(`/songs/${song.id}/edit`)}
          >
            編輯
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}>
            列印
          </button>
          <button className="btn btn-outline btn-sm" onClick={handleExportChordPro}>
            匯出 ChordPro
          </button>
          <button
            className="btn btn-outline btn-sm"
            onClick={handleExportPdf}
            disabled={!preview || exporting}
          >
            {exporting ? '匯出中...' : '匯出 PDF'}
          </button>
        </div>

        <div className="card bg-base-100 no-print">
          <div className="card-body py-4 flex flex-row flex-wrap items-end gap-4">
            <fieldset className="fieldset">
              <legend className="fieldset-legend">轉調</legend>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className="btn btn-sm"
                  onClick={() => setTranspose((value) => Math.max(-12, value - 1))}
                >
                  −
                </button>
                <span className="min-w-16 text-center font-mono">
                  {preview?.key ?? (transpose > 0 ? `+${transpose}` : transpose)}
                </span>
                <button
                  className="btn btn-sm"
                  onClick={() => setTranspose((value) => Math.min(12, value + 1))}
                >
                  +
                </button>
                {preview?.originalKey && (
                  <select
                    className="select select-sm w-28"
                    value={preview.key ?? preview.originalKey}
                    onChange={(e) => {
                      const delta = transposeBetweenKeys(
                        preview.originalKey,
                        e.target.value,
                      );
                      if (delta !== null) setTranspose(delta);
                    }}
                  >
                    {keyOptions(preview.originalKey).map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setTranspose(0)}
                  disabled={transpose === 0}
                >
                  重設
                </button>
              </div>
            </fieldset>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">Capo</legend>
              <input
                type="number"
                min={0}
                max={12}
                className="input input-sm w-24"
                value={capo ?? 0}
                onChange={(e) => setCapo(Number(e.target.value) || 0)}
              />
            </fieldset>

            <label className="label cursor-pointer gap-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={applyCapo}
                onChange={(e) => setApplyCapo(e.target.checked)}
              />
              <span className="label-text">顯示夾 capo 指法</span>
            </label>
          </div>
        </div>

        {error && (
          <div className="alert alert-error no-print">
            <span>{error}</span>
          </div>
        )}
        {exportError && (
          <div className="alert alert-error no-print">
            <span>{exportError}</span>
          </div>
        )}

        <div className="card bg-base-100">
          <div className="card-body">
            <div className="hidden print:block mb-4">
              <h1 className="text-2xl font-bold">{song.title}</h1>
              <p className="text-sm text-base-content/70">
                {[song.artist, preview?.key, song.bpm ? `${song.bpm} BPM` : null]
                  .filter(Boolean)
                  .join('　')}
              </p>
            </div>
            {preview && (
              <div className="play-sheet">
                <ChordProPreview preview={preview} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
