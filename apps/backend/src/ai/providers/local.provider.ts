import { BadRequestException, Injectable } from '@nestjs/common';
import { AI_DEFAULT_LOCAL_BASE_URL } from 'shared';
import type { AiCompleteInput, AiProviderClient } from './ai-provider';
import { completeOpenAiCompatible } from './openai-compatible';

@Injectable()
export class LocalProvider implements AiProviderClient {
  async complete(input: AiCompleteInput): Promise<string> {
    if (input.pdfs?.length) {
      throw new BadRequestException(
        '本地模型需要先把掃描 PDF 轉成圖片',
      );
    }

    const baseUrl = normalizeLocalBaseUrl(input.baseUrl);
    return completeOpenAiCompatible({
      url: `${baseUrl}/chat/completions`,
      apiKey: input.apiKey,
      model: input.model,
      system: input.system,
      messages: input.messages,
      images: input.images,
      emptyMessage: '本地模型沒有回傳內容',
      tokenField: 'max_tokens',
      includeTemperature: true,
    });
  }

  async test(
    apiKey: string,
    model: string,
    baseUrl?: string,
  ): Promise<void> {
    await this.complete({
      apiKey,
      model,
      baseUrl,
      system: '只回覆 ok',
      messages: [{ role: 'user', content: '請只回覆 ok' }],
    });
  }
}

export function normalizeLocalBaseUrl(baseUrl?: string): string {
  const raw = (baseUrl?.trim() || AI_DEFAULT_LOCAL_BASE_URL).replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new BadRequestException('本地模型位址格式不正確');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new BadRequestException('本地模型位址只接受 http 或 https');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host !== 'localhost' && host !== '127.0.0.1' && host !== '::1') {
    throw new BadRequestException('本地模型位址只能指向這台電腦');
  }

  const path = parsed.pathname.replace(/\/+$/, '');
  if (!path || path === '/') {
    return `${parsed.origin}/v1`;
  }
  return `${parsed.origin}${path}`;
}
