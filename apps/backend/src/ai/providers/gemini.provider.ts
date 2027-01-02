import { BadRequestException, Injectable } from '@nestjs/common';
import type { AiChatMessage } from 'shared';
import type {
  AiCompleteInput,
  AiMediaPart,
  AiProviderClient,
} from './ai-provider';
import { postJson } from './http';

@Injectable()
export class GeminiProvider implements AiProviderClient {
  async complete(input: AiCompleteInput): Promise<string> {
    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/` +
      `${encodeURIComponent(input.model)}:generateContent`;

    const payload = {
      systemInstruction: { parts: [{ text: input.system }] },
      contents: toGeminiContents(
        input.messages,
        input.images ?? [],
        input.pdfs ?? [],
      ),
      generationConfig: { temperature: 0.4 },
    };

    const result = await postJson(
      url,
      { 'x-goog-api-key': input.apiKey },
      payload,
      input.apiKey,
    );
    const content = readGeminiContent(result);
    if (!content) {
      throw new BadRequestException('Gemini 沒有回傳內容');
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

function toGeminiContents(
  messages: AiChatMessage[],
  images: AiMediaPart[],
  pdfs: AiMediaPart[],
) {
  return messages.map((message, index) => {
    const isLastUser =
      message.role === 'user' && index === messages.length - 1;
    const parts: Array<Record<string, unknown>> = [{ text: message.content }];

    if (isLastUser) {
      for (const pdf of pdfs) {
        parts.push({
          inline_data: { mime_type: pdf.mimeType, data: pdf.dataBase64 },
        });
      }
      for (const image of images) {
        parts.push({
          inline_data: { mime_type: image.mimeType, data: image.dataBase64 },
        });
      }
    }

    return {
      role: message.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });
}

function readGeminiContent(result: unknown): string | null {
  if (!result || typeof result !== 'object') return null;
  const candidates = (
    result as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    }
  ).candidates;
  const parts = candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((part) => part.text ?? '')
    .join('')
    .trim();
  return text || null;
}
