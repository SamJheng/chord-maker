import { useMemo, useState } from 'react';
import {
  AI_PROVIDER_LABELS,
  AI_PROVIDER_MODELS,
  AI_PROVIDERS,
  providerRequiresApiKey,
  type AiProvider,
} from 'shared';
import { testAiConnection } from '../api';
import {
  clearProviderKey,
  isProviderReady,
  loadAiSettings,
  maskApiKey,
  saveAiSettings,
  type AiSettings,
} from '../utils/aiSettings';

function emptyDrafts(): Record<AiProvider, string> {
  return {
    grok: '',
    gemini: '',
    claude: '',
    openai: '',
    local: '',
  };
}

function emptyVisible(): Record<AiProvider, boolean> {
  return {
    grok: false,
    gemini: false,
    claude: false,
    openai: false,
    local: false,
  };
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings());
  const [draftKeys, setDraftKeys] = useState<Record<AiProvider, string>>(emptyDrafts);
  const [visible, setVisible] = useState<Record<AiProvider, boolean>>(emptyVisible);
  const [testing, setTesting] = useState<AiProvider | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const configuredCount = useMemo(
    () => AI_PROVIDERS.filter((provider) => isProviderReady(settings, provider)).length,
    [settings],
  );

  const updateProvider = (
    provider: AiProvider,
    patch: Partial<AiSettings['providers'][AiProvider]>,
  ) => {
    setSettings((prev) => ({
      ...prev,
      providers: {
        ...prev.providers,
        [provider]: { ...prev.providers[provider], ...patch },
      },
    }));
  };

  const handleSave = () => {
    const next: AiSettings = {
      ...settings,
      providers: {
        grok: mergeKey('grok'),
        gemini: mergeKey('gemini'),
        claude: mergeKey('claude'),
        openai: mergeKey('openai'),
        local: mergeKey('local'),
      },
    };
    saveAiSettings(next);
    setSettings(next);
    setDraftKeys(emptyDrafts());
    setNotice('設定已儲存在這台瀏覽器');
    setError(null);
  };

  const mergeKey = (provider: AiProvider) => ({
    ...settings.providers[provider],
    apiKey: draftKeys[provider].trim() || settings.providers[provider].apiKey,
  });

  const handleClear = (provider: AiProvider) => {
    const next = clearProviderKey(provider);
    setSettings(next);
    setDraftKeys((prev) => ({ ...prev, [provider]: '' }));
    setNotice(`已清除 ${AI_PROVIDER_LABELS[provider]} 金鑰`);
    setError(null);
  };

  const handleTest = async (provider: AiProvider) => {
    const apiKey = draftKeys[provider].trim() || settings.providers[provider].apiKey;
    if (providerRequiresApiKey(provider) && !apiKey) {
      setError(`請先填入 ${AI_PROVIDER_LABELS[provider]} API key`);
      return;
    }
    if (provider === 'local' && !settings.providers.local.model.trim()) {
      setError('請先填入本地模型名稱');
      return;
    }

    setTesting(provider);
    setError(null);
    setNotice(null);
    try {
      const result = await testAiConnection({
        provider,
        model: settings.providers[provider].model,
        apiKey,
        baseUrl:
          provider === 'local' ? settings.providers.local.baseUrl : undefined,
      });
      if (result.ok) {
        setNotice(`${AI_PROVIDER_LABELS[provider]} ${result.message}`);
      } else {
        setError(`${AI_PROVIDER_LABELS[provider]}：${result.message}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '測試連線失敗');
    } finally {
      setTesting(null);
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">設定</h1>
          <p className="text-base-content/60 mt-1">
            管理 AI 模型與 API key。金鑰只存在這台瀏覽器，不會寫入資料庫。
          </p>
        </div>

        {notice && (
          <div className="alert alert-success">
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        <div className="card bg-base-100">
          <div className="card-body space-y-4">
            <h2 className="card-title text-base">預設供應商</h2>
            <select
              className="select w-full"
              value={settings.defaultProvider}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  defaultProvider: e.target.value as AiProvider,
                }))
              }
            >
              {AI_PROVIDERS.map((provider) => (
                <option key={provider} value={provider}>
                  {AI_PROVIDER_LABELS[provider]}
                </option>
              ))}
            </select>
            <p className="text-sm text-base-content/60">
              目前已設定 {configuredCount} 組可用供應商。共用電腦使用後請清除金鑰。
            </p>
          </div>
        </div>

        {AI_PROVIDERS.map((provider) => {
          const current = settings.providers[provider];
          const configured = isProviderReady(settings, provider);
          const needsKey = providerRequiresApiKey(provider);
          return (
            <div key={provider} className="card bg-base-100">
              <div className="card-body space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="card-title text-base">
                    {AI_PROVIDER_LABELS[provider]}
                  </h2>
                  <span className={`badge ${configured ? 'badge-success' : 'badge-ghost'}`}>
                    {configured
                      ? needsKey
                        ? `已設定 ${maskApiKey(current.apiKey)}`
                        : '已設定'
                      : '尚未設定'}
                  </span>
                </div>

                {provider === 'local' && (
                  <fieldset className="fieldset">
                    <legend className="fieldset-legend">服務位址</legend>
                    <input
                      type="text"
                      className="input w-full"
                      placeholder="http://127.0.0.1:11434/v1"
                      value={current.baseUrl}
                      onChange={(e) =>
                        updateProvider(provider, { baseUrl: e.target.value })
                      }
                    />
                    <p className="text-sm text-base-content/60">
                      使用 Ollama、LM Studio 或其他 OpenAI 相容服務。位址只能指向這台電腦。
                    </p>
                  </fieldset>
                )}

                <fieldset className="fieldset">
                  <legend className="fieldset-legend">
                    {needsKey ? 'API key' : 'API key（可省略）'}
                  </legend>
                  <div className="flex gap-2">
                    <input
                      type={visible[provider] ? 'text' : 'password'}
                      className="input w-full"
                      placeholder={
                        current.apiKey
                          ? '若要更換請輸入新的金鑰'
                          : needsKey
                            ? '貼上 API key'
                            : '本地服務若需要金鑰再填'
                      }
                      value={draftKeys[provider]}
                      onChange={(e) =>
                        setDraftKeys((prev) => ({
                          ...prev,
                          [provider]: e.target.value,
                        }))
                      }
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        setVisible((prev) => ({
                          ...prev,
                          [provider]: !prev[provider],
                        }))
                      }
                    >
                      {visible[provider] ? '隱藏' : '顯示'}
                    </button>
                  </div>
                </fieldset>

                <fieldset className="fieldset">
                  <legend className="fieldset-legend">模型</legend>
                  {provider === 'local' ? (
                    <input
                      type="text"
                      className="input w-full"
                      placeholder="例如 qwen3.5"
                      value={current.model}
                      onChange={(e) =>
                        updateProvider(provider, { model: e.target.value })
                      }
                    />
                  ) : (
                    <select
                      className="select w-full"
                      value={current.model}
                      onChange={(e) => updateProvider(provider, { model: e.target.value })}
                    >
                      {AI_PROVIDER_MODELS[provider].map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.label}
                          {model.supportsVision ? '' : '（不支援圖片）'}
                        </option>
                      ))}
                    </select>
                  )}
                </fieldset>

                {provider === 'local' && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={current.supportsVision}
                      onChange={(e) =>
                        updateProvider(provider, {
                          supportsVision: e.target.checked,
                        })
                      }
                    />
                    這個本地模型支援圖片
                  </label>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={testing === provider}
                    onClick={() => void handleTest(provider)}
                  >
                    {testing === provider ? '測試中...' : '測試連線'}
                  </button>
                  {needsKey && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={!current.apiKey}
                      onClick={() => handleClear(provider)}
                    >
                      清除此金鑰
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex justify-end">
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            儲存設定
          </button>
        </div>
      </div>
    </div>
  );
}
