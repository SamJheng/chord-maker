import { BadRequestException } from '@nestjs/common';
import type { AiChatMessage } from 'shared';
import type { AiMediaPart } from './ai-provider';
import { postJson } from './http';

export async function completeOpenAiCompatible(input: {
  url: string;
  apiKey: string;
  model: string;
  system: string;
  messages: AiChatMessage[];
  images?: AiMediaPart[];
  emptyMessage: string;
  tokenField?: 'max_tokens' | 'max_completion_tokens';
  includeTemperature?: boolean;
}): Promise<string> {
  const headers: Record<string, string> = {};
  if (input.apiKey) {
    headers.Authorization = `Bearer ${input.apiKey}`;
  }

  const payload: Record<string, unknown> = {
    model: input.model,
    messages: [
      { role: 'system', content: input.system },
      ...toVisionMessages(input.messages, input.images ?? []),
    ],
  };

  if (input.includeTemperature) {
    payload.temperature = 0.4;
  }
  if (input.tokenField) {
    payload[input.tokenField] = 8192;
  }

  const result = await postJson(input.url, headers, payload, input.apiKey);
  const content = readChatContent(result);
  if (!content) {
    throw new BadRequestException(input.emptyMessage);
  }
  return content;
}

export function toVisionMessages(
  messages: AiChatMessage[],
  images: AiMediaPart[],
): Array<{ role: string; content: unknown }> {
  return messages.map((message, index) => {
    const isLastUser =
      message.role === 'user' &&
      index === messages.length - 1 &&
      images.length > 0;

    if (!isLastUser) {
      return { role: message.role, content: message.content };
    }

    return {
      role: 'user',
      content: [
        { type: 'text', text: message.content },
        ...images.map((image) => ({
          type: 'image_url',
          image_url: {
            url: `data:${image.mimeType};base64,${image.dataBase64}`,
          },
        })),
      ],
    };
  });
}

function readChatContent(result: unknown): string | null {
  if (!result || typeof result !== 'object') return null;
  const choices = (result as { choices?: Array<{ message?: { content?: unknown } }> })
    .choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content === 'string') return content.trim() || null;
  if (!Array.isArray(content)) return null;
  const text = content
    .map((part) =>
      part && typeof part === 'object' && 'text' in part
        ? String((part as { text?: unknown }).text ?? '')
        : '',
    )
    .join('')
    .trim();
  return text || null;
}
