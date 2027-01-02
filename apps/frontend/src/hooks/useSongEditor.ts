import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreateSongDto } from 'shared';
import { getSong, createSong, updateSong } from '../api';
import { parseChordPro, type ParseResult } from '../api';
import { consumeAiDraft } from '../utils/aiDraft';

const EMPTY_FORM: CreateSongDto = {
  title: '',
  artist: '',
  key: '',
  bpm: undefined,
  content: '',
};

export function useSongEditor(id?: string) {
  const [form, setForm] = useState<CreateSongDto>(EMPTY_FORM);
  const [preview, setPreview] = useState<ParseResult | null>(null);
  const [previewPending, setPreviewPending] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!id) {
      const draft = consumeAiDraft();
      if (draft) {
        setForm({
          title: draft.title,
          artist: draft.artist ?? '',
          key: draft.key ?? '',
          bpm: draft.bpm,
          content: draft.content,
        });
        setDirty(true);
      }
      return;
    }
    setLoading(true);
    getSong(id)
      .then((song) => {
        setForm({
          title: song.title,
          artist: song.artist ?? '',
          key: song.key ?? '',
          bpm: song.bpm,
          content: song.content,
        });
        setDirty(false);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!form.content.trim()) {
      setPreview(null);
      setPreviewPending(false);
      setPreviewError(null);
      return;
    }
    let cancelled = false;
    setPreviewPending(true);
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = setTimeout(async () => {
      try {
        const result = await parseChordPro(form.content);
        if (cancelled) return;
        setPreview(result);
        setPreviewError(null);
        setForm((prev) => ({
          ...prev,
          title: prev.title.trim() ? prev.title : (result.title ?? ''),
          artist: prev.artist?.trim() ? prev.artist : (result.artist ?? ''),
          key: prev.key?.trim() ? prev.key : (result.key ?? ''),
          bpm: prev.bpm ?? result.tempo ?? undefined,
        }));
      } catch (err) {
        if (!cancelled) {
          setPreviewError(err instanceof Error ? err.message : '預覽失敗');
        }
      } finally {
        if (!cancelled) setPreviewPending(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      if (previewTimer.current) clearTimeout(previewTimer.current);
    };
  }, [form.content]);

  const setField = useCallback(
    <K extends keyof CreateSongDto>(key: K, value: CreateSongDto[K]) => {
      setDirty(true);
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const result = id ? await updateSong(id, form) : await createSong(form);
      setDirty(false);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
      return null;
    } finally {
      setSaving(false);
    }
  }, [id, form]);

  return {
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
  };
}
