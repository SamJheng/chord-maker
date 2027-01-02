import type { ParseResult } from './chordpro.model';

/** AI 供應商 */
export const AI_PROVIDERS = [
  'grok',
  'gemini',
  'claude',
  'openai',
  'local',
] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export interface AiModelOption {
  id: string;
  label: string;
  supportsVision: boolean;
}

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  grok: 'Grok',
  gemini: 'Gemini',
  claude: 'Claude',
  openai: 'OpenAI',
  local: '本地模型',
};

export const AI_PROVIDER_MODELS: Record<AiProvider, AiModelOption[]> = {
  grok: [
    { id: 'grok-4', label: 'Grok 4', supportsVision: true },
    { id: 'grok-4-fast', label: 'Grok 4 Fast', supportsVision: true },
    { id: 'grok-3', label: 'Grok 3', supportsVision: true },
    { id: 'grok-3-mini', label: 'Grok 3 Mini', supportsVision: false },
  ],
  gemini: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', supportsVision: true },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', supportsVision: true },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', supportsVision: true },
  ],
  claude: [
    { id: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6', supportsVision: true },
    { id: 'claude-opus-5-6', label: 'Claude Opus 5.6', supportsVision: true },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', supportsVision: true },
    { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', supportsVision: true },
  ],
  openai: [
    { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', supportsVision: true },
    { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra', supportsVision: true },
    { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', supportsVision: true },
    { id: 'gpt-6-luna', label: 'GPT-6 Luna', supportsVision: true },
  ],
  local: [],
};

export const AI_DEFAULT_MODELS: Record<AiProvider, string> = {
  grok: 'grok-4',
  gemini: 'gemini-2.5-flash',
  claude: 'claude-sonnet-5-6',
  openai: 'gpt-6.2-sol',
  local: 'qwen3.5',
};

export const AI_DEFAULT_LOCAL_BASE_URL = 'http://127.0.0.1:11434/v1';

export function providerRequiresApiKey(provider: AiProvider): boolean {
  return provider !== 'local';
}

export function providerUsesNativePdf(provider: AiProvider): boolean {
  return provider === 'gemini' || provider === 'claude';
}

export type AiChatRole = 'user' | 'assistant';

export interface AiChatMessage {
  role: AiChatRole;
  content: string;
}

/** 對話附件：PDF 或圖片，內容以 base64 傳送 */
export interface AiAttachmentPayload {
  filename: string;
  mimeType: string;
  dataBase64: string;
}

export interface AiChatRequest {
  provider: AiProvider;
  model: string;
  apiKey: string;
  /** 本地模型的 OpenAI 相容位址，例如 http://127.0.0.1:11434/v1 */
  baseUrl?: string;
  /** 本地模型是否接受圖片 */
  supportsVision?: boolean;
  messages: AiChatMessage[];
  /** 目前右側預覽中的 ChordPro 草稿 */
  draft?: string;
  attachments?: AiAttachmentPayload[];
}

export interface AiChatResponse {
  message: string;
  chordpro: string | null;
  parseError: string | null;
  preview: ParseResult | null;
}

export interface AiTestRequest {
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseUrl?: string;
}

export interface AiTestResponse {
  ok: boolean;
  message: string;
}

export interface AiExtractRequest {
  filename: string;
  mimeType: string;
  dataBase64: string;
}

export interface AiExtractResult {
  filename: string;
  mimeType: string;
  extractedText: string | null;
  needsVision: boolean;
  pageCount: number | null;
}
