import { BadRequestException, Injectable } from '@nestjs/common';
import type { AiCompleteInput, AiProviderClient } from './ai-provider';
import { completeOpenAiCompatible } from './openai-compatible';

const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions';

@Injectable()
export class OpenAiProvider implements AiProviderClient {
  async complete(input: AiCompleteInput): Promise<string> {
    if (input.pdfs?.length) {
      throw new BadRequestException(
        'OpenAI 需要先把掃描 PDF 轉成圖片，請改用支援視覺的模型',
      );
    }

    return completeOpenAiCompatible({
      url: OPENAI_CHAT_URL,
      apiKey: input.apiKey,
      model: input.model,
      system: input.system,
      messages: input.messages,
      images: input.images,
      emptyMessage: 'OpenAI 沒有回傳內容',
      tokenField: 'max_completion_tokens',
    });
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
