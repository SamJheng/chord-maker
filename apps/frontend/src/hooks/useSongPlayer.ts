import { useCallback, useEffect, useState } from 'react';
import type { Song } from 'shared';
import { getSong, parseChordPro, type ParseResult } from '../api';

export function useSongPlayer(id?: string) {
  const [song, setSong] = useState<Song | null>(null);
  const [preview, setPreview] = useState<ParseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transpose, setTranspose] = useState(0);
  const [capo, setCapo] = useState<number | null>(null);
  const [applyCapo, setApplyCapo] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const full = await getSong(id);
      setSong(full);
      const parsed = await parseChordPro(full.content);
      setPreview(parsed);
      setTranspose(0);
      setCapo(parsed.capo);
      setApplyCapo(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '載入失敗');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!song) return;
    let cancelled = false;
    parseChordPro(song.content, {
      transpose,
      capo,
      applyCapo,
    })
      .then((result) => {
        if (!cancelled) {
          setPreview(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '解析失敗');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [song, transpose, capo, applyCapo]);

  return {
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
    reload: load,
  };
}
