import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AI_PROVIDER_LABELS,
  AI_PROVIDERS,
  type AiProvider,
} from 'shared';
import { Thread } from '@/components/assistant-ui/thread.aui';
import { ChordMakerRuntimeProvider } from '../components/ai/ChordMakerRuntimeProvider';
import { isProviderReady, loadAiSettings } from '../utils/aiSettings';

export function AiChatPage() {
  const [settings, setSettings] = useState(() => loadAiSettings());
  const [provider, setProvider] = useState<AiProvider>(settings.defaultProvider);
  const [threadKey, setThreadKey] = useState(0);
  const ready = isProviderReady(settings, provider);
  const current = settings.providers[provider];

  useEffect(() => {
    const refresh = () => setSettings(loadAiSettings());
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  return (
    <div className="ai-chat-shell flex h-full min-h-0 flex-col" data-ready={ready}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 px-4 py-3">
        <div>
          <h1 className="text-lg font-bold">AI 助手</h1>
          <p className="text-sm text-base-content/60">
            用對話產生或修改 ChordPro。結果是建議編曲，請自行確認後再存檔。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="select select-sm"
            value={provider}
            onChange={(event) => setProvider(event.target.value as AiProvider)}
          >
            {AI_PROVIDERS.map((item) => (
              <option key={item} value={item}>
                {AI_PROVIDER_LABELS[item]} · {settings.providers[item].model}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setThreadKey((value) => value + 1)}
          >
            新對話
          </button>
          <Link to="/settings" className="btn btn-ghost btn-sm">
            設定金鑰
          </Link>
        </div>
      </div>

      {!ready && (
        <div className="alert alert-warning rounded-none">
          <span>
            {provider === 'local'
              ? '尚未設定本地模型位址或名稱，請先到'
              : `尚未設定 ${AI_PROVIDER_LABELS[provider]} API key，請先到`}
            <Link to="/settings" className="link mx-1">
              設定頁
            </Link>
            填寫。目前模型：{current.model}
          </span>
        </div>
      )}

      <div className="min-h-0 flex-1">
        <ChordMakerRuntimeProvider key={`${threadKey}-${provider}`} provider={provider}>
          <Thread />
        </ChordMakerRuntimeProvider>
      </div>
    </div>
  );
}
