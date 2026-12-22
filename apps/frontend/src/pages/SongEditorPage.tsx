import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChordProPreview } from '@chord-maker/ui';
import { useSongEditor } from '../hooks/useSongEditor';
import { useSongPdfExport } from '../hooks/useSongPdfExport';
import {
  chordProFilename,
  downloadTextFile,
  readTextFile,
  titleFromFilename,
} from '../utils/songFiles';

export function SongEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    form,
    setField,
    preview,
    previewPending,
    previewError,
    loading,
    saving,
    error,
    dirty,
    save,
  } = useSongEditor(id);
  const { exporting, exportError, exportPdf } = useSongPdfExport();

  const isEdit = Boolean(id);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const leaveEditor = () => {
    if (dirty && !window.confirm('尚有未儲存的變更，確定要離開嗎？')) return;
    navigate(id ? `/songs/${id}` : '/songs');
  };

  const handleSave = async () => {
    const result = await save();
    if (result) navigate(`/songs/${result.id}`);
  };

  const handleExport = () => {
    if (!preview) return;
    void exportPdf({
      title: form.title,
      artist: form.artist,
      key: form.key,
      bpm: form.bpm,
      preview,
    });
  };

  const handleImport = async (file: File) => {
    const content = await readTextFile(file);
    setField('content', content);
    if (!form.title.trim()) {
      setField('title', titleFromFilename(file.name));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-ghost btn-sm" onClick={leaveEditor}>
            ← 返回
          </button>
          <h1 className="text-2xl font-bold flex-1">
            {isEdit ? '編輯歌譜' : '新增歌譜'}
          </h1>
          <input
            ref={fileInputRef}
            type="file"
            accept=".cho,.chopro,.crd,.pro,.txt,text/plain"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImport(file);
              e.target.value = '';
            }}
          />
          <button
            className="btn btn-outline"
            onClick={() => fileInputRef.current?.click()}
          >
            匯入檔案
          </button>
          <button
            className="btn btn-outline"
            onClick={() => downloadTextFile(chordProFilename(form.title), form.content)}
            disabled={!form.content.trim()}
          >
            匯出 ChordPro
          </button>
          <button
            className="btn btn-outline"
            onClick={handleExport}
            disabled={!preview || previewPending || exporting}
          >
            {exporting ? '匯出中...' : '匯出 PDF'}
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving || !form.title.trim() || !form.content.trim()}
          >
            {saving ? '儲存中...' : '儲存'}
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        {exportError && (
          <div className="alert alert-error">
            <span>{exportError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card bg-base-100">
            <div className="card-body space-y-4">
              <h2 className="card-title text-base">基本資訊</h2>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">歌曲名稱 *</legend>
                <input
                  type="text"
                  className="input w-full"
                  placeholder="例：讓我留在你身邊"
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                />
              </fieldset>

              <div className="grid grid-cols-2 gap-3">
                <fieldset className="fieldset">
                  <legend className="fieldset-legend">演唱者</legend>
                  <input
                    type="text"
                    className="input w-full"
                    placeholder="例：陳奕迅"
                    value={form.artist ?? ''}
                    onChange={(e) => setField('artist', e.target.value)}
                  />
                </fieldset>

                <fieldset className="fieldset">
                  <legend className="fieldset-legend">調性</legend>
                  <input
                    type="text"
                    className="input w-full"
                    placeholder="例：C、Am"
                    value={form.key ?? ''}
                    onChange={(e) => setField('key', e.target.value)}
                  />
                </fieldset>
              </div>

              <fieldset className="fieldset">
                <legend className="fieldset-legend">BPM</legend>
                <input
                  type="number"
                  className="input w-full"
                  placeholder="例：80"
                  min={1}
                  value={form.bpm ?? ''}
                  onChange={(e) =>
                    setField('bpm', e.target.value ? Number(e.target.value) : undefined)
                  }
                />
              </fieldset>

              <fieldset className="fieldset flex-1">
                <legend className="fieldset-legend">ChordPro 內容 *</legend>
                <textarea
                  className="textarea w-full font-mono text-sm"
                  rows={16}
                  placeholder={`{title: 歌名}\n{artist: 歌手}\n{key: C}\n\n[C]歌詞[Am]歌詞[F]歌詞[G]歌詞`}
                  value={form.content}
                  onChange={(e) => setField('content', e.target.value)}
                />
              </fieldset>
            </div>
          </div>

          <div className="card bg-base-100">
            <div className="card-body">
              <h2 className="card-title text-base">即時預覽</h2>

              {previewPending && (
                <p className="text-sm text-base-content/50">解析中...</p>
              )}

              {previewError && (
                <div className="alert alert-error">
                  <span>{previewError}</span>
                </div>
              )}

              {!preview && !previewError && (
                <div className="flex flex-col items-center justify-center h-64 text-base-content/40 text-sm">
                  <p>輸入 ChordPro 內容即可預覽</p>
                </div>
              )}

              {preview && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {preview.title && (
                      <span className="badge badge-primary">{preview.title}</span>
                    )}
                    {preview.artist && (
                      <span className="badge badge-secondary">{preview.artist}</span>
                    )}
                    {preview.key && (
                      <span className="badge badge-accent">{preview.key}</span>
                    )}
                    {preview.capo ? (
                      <span className="badge badge-ghost">Capo {preview.capo}</span>
                    ) : null}
                  </div>

                  <ChordProPreview preview={preview} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
