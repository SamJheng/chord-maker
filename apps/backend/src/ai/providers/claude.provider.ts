import { BadRequestException, Injectable } from '@nestjs/common';
import type { AiChatMessage } from 'shared';
import type {
  AiCompleteInput,
  AiMediaPart,
  AiProviderClient,
} from './ai-provider';
import { postJson } from './http';

const CLAUDE_MESSAGES_URL = 'https://api.anthropic.com/v1/messages';

@Injectable()
export class ClaudeProvider implements AiProviderClient {
  async complete(input: AiCompleteInput): Promise<string> {
    const payload = {
      model: input.model,
      max_tokens: 8192,
      system: input.system,
      messages: toClaudeMessages(
        input.messages,
        input.images ?? [],
        input.pdfs ?? [],
      ),
    };

    const result = await postJson(
      CLAUDE_MESSAGES_URL,
      {
        'x-api-key': input.apiKey,
        'anthropic-version': '2023-06-01',
      },
      payload,
      input.apiKey,
    );

    const content = readClaudeContent(result);
    if (!content) {
      throw new BadRequestException('Claude 沒有回傳內容');
    }
    return content;
  }

  async test(apiKey: string, model: string): Promise<void> {
    await this.complete({
      apiKey,
      model,
      system: '只回覆 ok',
      messages: [{ role: 'user', content: '請只回覆 ok' }],
    });
  }
}

function toClaudeMessages(
  messages: AiChatMessage[],
  images: AiMediaPart[],
  pdfs: AiMediaPart[],
) {
  return messages.map((message, index) => {
    const isLastUser =
      message.role === 'user' && index === messages.length - 1;
    if (!isLastUser || (images.length === 0 && pdfs.length === 0)) {
      return { role: message.role, content: message.content };
    }

    return {
      role: 'user',
      content: [
        { type: 'text', text: message.content },
        ...pdfs.map((pdf) => ({
          type: 'document',
          source: {
            type: 'base64',
            media_type: pdf.mimeType,
            data: pdf.dataBase64,
          },
        })),
        ...images.map((image) => ({
          type: 'image',
          source: {
            type: 'base64',
            media_type: image.mimeType,
            data: image.dataBase64,
          },
        })),
      ],
    };
  });
}

function readClaudeContent(result: unknown): string | null {
  if (!result || typeof result !== 'object') return null;
  const content = (result as { content?: Array<{ type?: string; text?: string }> })
    .content;
  if (!Array.isArray(content)) return null;
  const text = content
    .filter((part) => part.type === 'text')
    .map((part) => part.text ?? '')
    .join('')
    .trim();
  return text || null;
}
