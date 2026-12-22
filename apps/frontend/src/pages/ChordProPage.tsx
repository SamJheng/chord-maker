import { useEffect, useState } from 'react';
import { ChordProPreview } from '@chord-maker/ui';
import { parseChordPro, type ParseResult } from '../api';

const DEFAULT_CONTENT = `{title: 讓我留在你身邊}
{artist: 陳奕迅}
{key: C}

[C]讓我[Am]留在[F]你身[G]邊
[C]就算[Am]只是[F]朋[G]友

[F]我願[G]意用[Am]盡我[Em]所有
[F]換你[G]一個[C]笑[G]容`;

export function ChordProPage() {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transpose, setTranspose] = useState(0);

  useEffect(() => {
    if (!content.trim()) {
      setResult(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await parseChordPro(content, { transpose });
        if (!cancelled) {
          setResult(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '發生錯誤');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [content, transpose]);

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">ChordPro 解析工具</h1>
          <p className="text-base-content/60 mt-1">輸入 ChordPro 格式，產生吉他譜</p>
        </div>

        <div className="card bg-base-100">
          <div className="card-body space-y-3">
            <label className="fieldset-legend">ChordPro 內容</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              className="textarea w-full font-mono text-sm"
              placeholder={`{title: 歌名}\n{key: C}\n\n[C]歌詞[Am]歌詞`}
            />
            <div className="flex items-center gap-2">
              <span className="text-sm">轉調</span>
              <button
                className="btn btn-sm"
                onClick={() => setTranspose((value) => Math.max(-12, value - 1))}
              >
                −
              </button>
              <span className="min-w-12 text-center font-mono">
                {result?.key ?? (transpose > 0 ? `+${transpose}` : transpose)}
              </span>
              <button
                className="btn btn-sm"
                onClick={() => setTranspose((value) => Math.min(12, value + 1))}
              >
                +
              </button>
              {loading && <span className="text-sm text-base-content/50">解析中...</span>}
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="card bg-base-100">
            <div className="card-body space-y-4">
              <div className="flex flex-wrap gap-3">
                {result.title && (
                  <span className="badge badge-primary">{result.title}</span>
                )}
                {result.artist && (
                  <span className="badge badge-secondary">{result.artist}</span>
                )}
                {result.key && (
                  <span className="badge badge-accent">調性：{result.key}</span>
                )}
              </div>
              <ChordProPreview preview={result} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
