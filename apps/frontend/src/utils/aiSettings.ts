import {
  AI_DEFAULT_LOCAL_BASE_URL,
  AI_DEFAULT_MODELS,
  AI_PROVIDER_MODELS,
  AI_PROVIDERS,
  providerRequiresApiKey,
  type AiProvider,
} from 'shared';

const STORAGE_KEY = 'chord-maker.ai-settings';

export interface AiProviderSettings {
  apiKey: string;
  model: string;
  baseUrl: string;
  supportsVision: boolean;
}

export interface AiSettings {
  defaultProvider: AiProvider;
  providers: Record<AiProvider, AiProviderSettings>;
}

export const EMPTY_AI_SETTINGS: AiSettings = {
  defaultProvider: 'gemini',
  providers: {
    grok: emptyProvider('grok'),
    gemini: emptyProvider('gemini'),
    claude: emptyProvider('claude'),
    openai: emptyProvider('openai'),
    local: emptyProvider('local'),
  },
};

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(EMPTY_AI_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return normalizeSettings(parsed);
  } catch {
    return structuredClone(EMPTY_AI_SETTINGS);
  }
}

export function saveAiSettings(settings: AiSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeSettings(settings)));
}

export function clearProviderKey(provider: AiProvider): AiSettings {
  const current = loadAiSettings();
  current.providers[provider] = {
    ...current.providers[provider],
    apiKey: '',
  };
  saveAiSettings(current);
  return current;
}

export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-4)}`;
}

export function hasProviderKey(
  settings: AiSettings,
  provider: AiProvider,
): boolean {
  return Boolean(settings.providers[provider]?.apiKey.trim());
}

export function isProviderReady(
  settings: AiSettings,
  provider: AiProvider,
): boolean {
  const current = settings.providers[provider];
  if (!current?.model.trim()) return false;
  if (provider === 'local') return Boolean(current.baseUrl.trim());
  return hasProviderKey(settings, provider);
}

function emptyProvider(provider: AiProvider): AiProviderSettings {
  return {
    apiKey: '',
    model: AI_DEFAULT_MODELS[provider],
    baseUrl: provider === 'local' ? AI_DEFAULT_LOCAL_BASE_URL : '',
    supportsVision: provider !== 'local',
  };
}

function normalizeSettings(input: Partial<AiSettings>): AiSettings {
  const defaultProvider = AI_PROVIDERS.includes(input.defaultProvider as AiProvider)
    ? (input.defaultProvider as AiProvider)
    : EMPTY_AI_SETTINGS.defaultProvider;

  return {
    defaultProvider,
    providers: {
      grok: normalizeProvider('grok', input.providers?.grok),
      gemini: normalizeProvider('gemini', input.providers?.gemini),
      claude: normalizeProvider('claude', input.providers?.claude),
      openai: normalizeProvider('openai', input.providers?.openai),
      local: normalizeProvider('local', input.providers?.local),
    },
  };
}

function normalizeProvider(
  provider: AiProvider,
  value?: Partial<AiProviderSettings>,
): AiProviderSettings {
  const fallback = emptyProvider(provider);
  const model = value?.model?.trim() || fallback.model;
  const allowed = providerRequiresApiKey(provider);
  return {
    apiKey: value?.apiKey?.trim() ?? '',
    model: allowed && !isKnownModel(provider, model) ? fallback.model : model,
    baseUrl:
      provider === 'local'
        ? value?.baseUrl?.trim() || fallback.baseUrl
        : '',
    supportsVision:
      provider === 'local' ? Boolean(value?.supportsVision) : true,
  };
}

function isKnownModel(provider: AiProvider, model: string): boolean {
  if (provider === 'local') return true;
  return AI_PROVIDER_MODELS[provider].some((item) => item.id === model);
}
