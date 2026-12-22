import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { SongSortField, SongSortOrder, SongSummary } from 'shared';
import { useSongs } from '../hooks/useSongs';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { createSong, parseChordPro } from '../api';
import { readTextFile, titleFromFilename } from '../utils/songFiles';

export function SongsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [sort, setSort] = useState<SongSortField>('createdAt');
  const [order, setOrder] = useState<SongSortOrder>('DESC');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword), 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  const query = useMemo(
    () => ({ q: debouncedKeyword.trim() || undefined, sort, order }),
    [debouncedKeyword, sort, order],
  );
  const { songs, loading, error, refetch, remove } = useSongs(query);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SongSummary | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeletingId(pendingDelete.id);
    try {
      await remove(pendingDelete.id);
      setPendingDelete(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '刪除失敗');
    } finally {
      setDeletingId(null);
    }
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    setImportError(null);
    try {
      const content = await readTextFile(file);
      const parsed = await parseChordPro(content);
      const song = await createSong({
        title: parsed.title || titleFromFilename(file.name) || '未命名歌譜',
        artist: parsed.artist ?? undefined,
        key: parsed.key ?? undefined,
        bpm: parsed.tempo ?? undefined,
        content,
      });
      navigate(`/songs/${song.id}`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '匯入失敗');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">我的歌譜</h1>
            <p className="text-base-content/60 mt-1">管理所有 ChordPro 吉他譜</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".cho,.chopro,.crd,.pro,.txt,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImport(file);
              }}
            />
            <button
              className="btn btn-outline"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
            >
              {importing ? '匯入中...' : '匯入 ChordPro'}
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/songs/new')}>
              + 新增歌譜
            </button>
          </div>
        </div>

        <div className="card bg-base-100">
          <div className="card-body py-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              className="input w-full md:col-span-1"
              placeholder="搜尋標題、歌手、調性、歌詞"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <select
              className="select w-full"
              value={sort}
              onChange={(e) => setSort(e.target.value as SongSortField)}
            >
              <option value="createdAt">依建立時間</option>
              <option value="updatedAt">依更新時間</option>
              <option value="title">依標題</option>
              <option value="artist">依歌手</option>
              <option value="key">依調性</option>
              <option value="bpm">依 BPM</option>
            </select>
            <select
              className="select w-full"
              value={order}
              onChange={(e) => setOrder(e.target.value as SongSortOrder)}
            >
              <option value="DESC">新到舊 / Z 到 A</option>
              <option value="ASC">舊到新 / A 到 Z</option>
            </select>
          </div>
        </div>

        {(error || importError) && (
          <div className="alert alert-error">
            <span>{error || importError}</span>
            {error && (
              <button className="btn btn-sm" onClick={() => void refetch()}>
                重試
              </button>
            )}
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-lg" />
          </div>
        )}

        {!loading && songs.length === 0 && !error && (
          <div className="card bg-base-100 text-center py-16">
            <div className="card-body items-center">
              <h2 className="card-title">
                {keyword.trim() ? '找不到符合的歌譜' : '還沒有歌譜'}
              </h2>
              <p className="text-base-content/60">
                {keyword.trim()
                  ? '試試其他關鍵字，或清除搜尋。'
                  : '新增或匯入第一首吉他譜吧！'}
              </p>
              <button className="btn btn-primary mt-4" onClick={() => navigate('/songs/new')}>
                新增歌譜
              </button>
            </div>
          </div>
        )}

        {!loading && songs.length > 0 && (
          <div className="flex flex-col gap-3">
            {songs.map((song) => (
              <div key={song.id} className="card bg-base-100 hover:shadow-md transition-shadow">
                <div className="card-body flex-col sm:flex-row sm:items-center py-4 px-5 gap-3">
                  <button
                    type="button"
                    className="flex-1 min-w-0 text-left cursor-pointer"
                    onClick={() => navigate(`/songs/${song.id}`)}
                  >
                    <h2 className="font-semibold text-base truncate hover:text-primary transition-colors">
                      {song.title}
                    </h2>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {song.artist && (
                        <span className="badge badge-ghost badge-sm">{song.artist}</span>
                      )}
                      {song.key && (
                        <span className="badge badge-primary badge-sm">{song.key}</span>
                      )}
                      {song.bpm && (
                        <span className="badge badge-ghost badge-sm">{song.bpm} BPM</span>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => navigate(`/songs/${song.id}/edit`)}
                    >
                      編輯
                    </button>
                    <button
                      className="btn btn-sm btn-error btn-outline"
                      disabled={deletingId === song.id}
                      onClick={() => setPendingDelete(song)}
                    >
                      {deletingId === song.id ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        '刪除'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="刪除歌譜"
        message={`確定要刪除「${pendingDelete?.title ?? ''}」嗎？此動作無法復原。`}
        confirmLabel="刪除"
        confirming={Boolean(deletingId)}
        onConfirm={() => void handleDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
