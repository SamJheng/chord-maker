import { BadRequestException, Injectable } from '@nestjs/common';
import type { AiChatMessage } from 'shared';
import type {
  AiCompleteInput,
  AiMediaPart,
  AiProviderClient,
} from './ai-provider';
import { postJson } from './http';

const GROK_CHAT_URL = 'https://api.x.ai/v1/chat/completions';

@Injectable()
export class GrokProvider implements AiProviderClient {
  async complete(input: AiCompleteInput): Promise<string> {
    if (input.pdfs?.length) {
      throw new BadRequestException(
        'Grok 需要先把掃描 PDF 轉成圖片，請改用支援視覺的模型或 Gemini',
      );
    }

    const payload = {
      model: input.model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: input.system },
        ...toGrokMessages(input.messages, input.images ?? []),
      ],
    };

    const result = await postJson(
      GROK_CHAT_URL,
      { Authorization: `Bearer ${input.apiKey}` },
      payload,
      input.apiKey,
    );

    const content = readGrokContent(result);
    if (!content) {
      throw new BadRequestException('Grok 沒有回傳內容');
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

function toGrokMessages(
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

function readGrokContent(result: unknown): string | null {
  if (!result || typeof result !== 'object') return null;
  const choices = (result as { choices?: Array<{ message?: { content?: unknown } }> })
    .choices;
  const content = choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : null;
}
