import { BadRequestException } from '@nestjs/common';
import { AI_REQUEST_TIMEOUT_MS } from '../ai.constants';
import { redactSecret } from '../redact';

export async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  apiKey: string,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const raw = await response.text();
    let parsed: unknown = null;
    if (raw) {
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = raw;
      }
    }

    if (!response.ok) {
      throw new BadRequestException(
        redactSecret(providerErrorMessage(response.status, parsed), apiKey),
      );
    }

    return parsed;
  } catch (err) {
    if (err instanceof BadRequestException) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new BadRequestException('AI 請求逾時，請稍後再試');
    }
    if (isConnectionError(err)) {
      throw new BadRequestException('無法連上 AI 服務，請確認網路或本地模型已啟動');
    }
    const message = err instanceof Error ? err.message : 'AI 請求失敗';
    throw new BadRequestException(redactSecret(message, apiKey));
  } finally {
    clearTimeout(timer);
  }
}

function isConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.message === 'fetch failed') return true;
  const cause = 'cause' in err ? err.cause : undefined;
  if (!cause || typeof cause !== 'object') return false;
  const code = 'code' in cause ? String(cause.code) : '';
  return code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'ECONNRESET';
}

function providerErrorMessage(status: number, parsed: unknown): string {
  const detail = extractErrorDetail(parsed);
  if (status === 401 || status === 403) {
    return detail || 'API 金鑰無效或沒有權限';
  }
  if (status === 429) {
    return detail || 'AI 請求次數過多，請稍後再試';
  }
  return detail || `AI 服務回應錯誤（${status}）`;
}

function extractErrorDetail(parsed: unknown): string | null {
  if (!parsed || typeof parsed !== 'object') {
    return typeof parsed === 'string' && parsed.trim() ? parsed : null;
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.error === 'string') return record.error;
  if (record.error && typeof record.error === 'object') {
    const nested = record.error as Record<string, unknown>;
    if (typeof nested.message === 'string') return nested.message;
  }
  if (typeof record.message === 'string') return record.message;
  return null;
}
