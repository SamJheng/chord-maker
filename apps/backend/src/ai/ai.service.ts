import { BadRequestException, Injectable } from '@nestjs/common';
import {
  AI_PROVIDER_MODELS,
  providerRequiresApiKey,
  providerUsesNativePdf,
  type AiChatMessage,
  type AiChatResponse,
  type AiExtractResult,
  type AiProvider,
  type AiTestResponse,
} from 'shared';
import { ChordProService } from '../chordpro/chordpro.service';
import {
  AI_ALLOWED_MIME_TYPES,
  AI_HISTORY_LIMIT,
  AI_MAX_ATTACHMENT_BYTES,
  AI_MAX_ATTACHMENTS,
} from './ai.constants';
import { extractChordPro, stripChordProFence } from './chordpro-extract';
import { AiChatDto } from './dto/ai-chat.dto';
import { AiExtractDto } from './dto/ai-extract.dto';
import { AiTestDto } from './dto/ai-test.dto';
import { extractPdfText, renderPdfPages } from './pdf-extract';
import { ClaudeProvider } from './providers/claude.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { GrokProvider } from './providers/grok.provider';
import { LocalProvider } from './providers/local.provider';
import { OpenAiProvider } from './providers/openai.provider';
import type { AiMediaPart, AiProviderClient } from './providers/ai-provider';
import { decodeBase64Payload, redactSecret } from './redact';
import { AI_SYSTEM_PROMPT, buildRepairPrompt } from './system-prompt';

interface PreparedAttachments {
  contextText: string;
  images: AiMediaPart[];
  pdfs: AiMediaPart[];
}

@Injectable()
export class AiService {
  constructor(
    private readonly chordProService: ChordProService,
    private readonly grokProvider: GrokProvider,
    private readonly geminiProvider: GeminiProvider,
    private readonly claudeProvider: ClaudeProvider,
    private readonly openAiProvider: OpenAiProvider,
    private readonly localProvider: LocalProvider,
  ) {}

  async extract(dto: AiExtractDto): Promise<AiExtractResult> {
    const buffer = this.readAttachmentBuffer(dto.mimeType, dto.dataBase64);

    if (dto.mimeType.startsWith('image/')) {
      return {
        filename: dto.filename,
        mimeType: dto.mimeType,
        extractedText: null,
        needsVision: true,
        pageCount: 1,
      };
    }

    const extracted = await extractPdfText(buffer);
    return {
      filename: dto.filename,
      mimeType: dto.mimeType,
      extractedText: extracted.extractedText,
      needsVision: extracted.needsVision,
      pageCount: extracted.pageCount,
    };
  }

  async test(dto: AiTestDto): Promise<AiTestResponse> {
    this.assertModel(dto.provider, dto.model);
    this.assertCredentials(dto.provider, dto.apiKey);
    try {
      await this.getProvider(dto.provider).test(
        dto.apiKey ?? '',
        dto.model,
        dto.baseUrl,
      );
      return { ok: true, message: '連線成功' };
    } catch (err) {
      return { ok: false, message: readErrorMessage(err, dto.apiKey ?? '') };
    }
  }

  async chat(dto: AiChatDto): Promise<AiChatResponse> {
    this.assertModel(dto.provider, dto.model);
    this.assertCredentials(dto.provider, dto.apiKey);
    this.assertLastMessageIsUser(dto.messages);

    const prepared = await this.prepareAttachments(dto);
    const history = this.limitHistory(dto.messages);
    const userMessages = this.injectContext(history, dto.draft, prepared.contextText);
    const provider = this.getProvider(dto.provider);

    let assistantText = await provider.complete({
      apiKey: dto.apiKey ?? '',
      model: dto.model,
      system: AI_SYSTEM_PROMPT,
      messages: userMessages,
      images: prepared.images,
      pdfs: prepared.pdfs,
      baseUrl: dto.baseUrl,
    });

    let chordpro = extractChordPro(assistantText);
    let parseError: string | null = null;
    let preview = null;

    if (chordpro) {
      try {
        preview = this.chordProService.parse(chordpro);
      } catch (err) {
        parseError = err instanceof Error ? err.message : 'Invalid ChordPro format';
        const repaired = await provider.complete({
          apiKey: dto.apiKey ?? '',
          model: dto.model,
          baseUrl: dto.baseUrl,
          system: AI_SYSTEM_PROMPT,
          messages: [
            ...userMessages,
            { role: 'assistant', content: assistantText },
            { role: 'user', content: buildRepairPrompt(chordpro, parseError) },
          ],
        });
        assistantText = repaired;
        chordpro = extractChordPro(repaired);
        parseError = null;
        preview = null;
        if (chordpro) {
          try {
            preview = this.chordProService.parse(chordpro);
          } catch (repairErr) {
            parseError =
              repairErr instanceof Error
                ? repairErr.message
                : 'Invalid ChordPro format';
          }
        } else {
          parseError = 'AI 修正後仍沒有產出 ChordPro';
        }
      }
    }

    return {
      message: stripChordProFence(assistantText) || assistantText,
      chordpro,
      parseError,
      preview,
    };
  }

  private getProvider(provider: AiProvider): AiProviderClient {
    switch (provider) {
      case 'gemini':
        return this.geminiProvider;
      case 'claude':
        return this.claudeProvider;
      case 'openai':
        return this.openAiProvider;
      case 'local':
        return this.localProvider;
      default:
        return this.grokProvider;
    }
  }

  private assertModel(provider: AiProvider, model: string) {
    if (provider === 'local') {
      if (!/^[\w.:/-]{1,120}$/.test(model)) {
        throw new BadRequestException('本地模型名稱不正確');
      }
      return;
    }

    const allowed = AI_PROVIDER_MODELS[provider].some((item) => item.id === model);
    if (!allowed) {
      throw new BadRequestException('不支援的模型');
    }
  }

  private assertCredentials(provider: AiProvider, apiKey?: string) {
    if (providerRequiresApiKey(provider) && !apiKey?.trim()) {
      throw new BadRequestException('請先填入 API key');
    }
  }

  private assertLastMessageIsUser(messages: AiChatMessage[]) {
    if (messages[messages.length - 1]?.role !== 'user') {
      throw new BadRequestException('最後一則訊息必須是使用者輸入');
    }
  }

  private limitHistory(messages: AiChatMessage[]): AiChatMessage[] {
    if (messages.length <= AI_HISTORY_LIMIT) return messages;
    return messages.slice(-AI_HISTORY_LIMIT);
  }

  private injectContext(
    messages: AiChatMessage[],
    draft: string | undefined,
    attachmentText: string,
  ): AiChatMessage[] {
    const extras: string[] = [];
    if (draft?.trim()) {
      extras.push(`目前草稿 ChordPro：\n${draft.trim()}`);
    }
    if (attachmentText.trim()) {
      extras.push(attachmentText.trim());
    }
    if (extras.length === 0) return messages;

    const next = [...messages];
    const last = next[next.length - 1];
    next[next.length - 1] = {
      ...last,
      content: `${extras.join('\n\n')}\n\n使用者訊息：\n${last.content}`,
    };
    return next;
  }

  private async prepareAttachments(dto: AiChatDto): Promise<PreparedAttachments> {
    const attachments = dto.attachments ?? [];
    if (attachments.length > AI_MAX_ATTACHMENTS) {
      throw new BadRequestException(`一次最多 ${AI_MAX_ATTACHMENTS} 個附件`);
    }

    const images: AiMediaPart[] = [];
    const pdfs: AiMediaPart[] = [];
    const texts: string[] = [];
    const supportsVision =
      dto.provider === 'local'
        ? Boolean(dto.supportsVision)
        : Boolean(
            AI_PROVIDER_MODELS[dto.provider].find((item) => item.id === dto.model)
              ?.supportsVision,
          );

    for (const attachment of attachments) {
      const buffer = this.readAttachmentBuffer(
        attachment.mimeType,
        attachment.dataBase64,
      );

      if (attachment.mimeType.startsWith('image/')) {
        if (!supportsVision) {
          throw new BadRequestException('目前模型不支援圖片，請改選其他模型');
        }
        images.push({
          mimeType: attachment.mimeType,
          dataBase64: buffer.toString('base64'),
        });
        texts.push(`使用者附上圖片：${attachment.filename}`);
        continue;
      }

      const extracted = await extractPdfText(buffer);
      if (!extracted.needsVision && extracted.extractedText) {
        texts.push(
          `PDF「${attachment.filename}」抽出的歌詞／文字：\n${extracted.extractedText}`,
        );
        continue;
      }

      if (!supportsVision) {
        throw new BadRequestException(
          '這份 PDF 看起來是掃描件，請改用支援視覺的模型',
        );
      }

      if (providerUsesNativePdf(dto.provider)) {
        pdfs.push({
          mimeType: 'application/pdf',
          dataBase64: buffer.toString('base64'),
        });
        texts.push(
          `使用者附上掃描 PDF：${attachment.filename}。請直接閱讀內容並整理歌詞。`,
        );
        continue;
      }

      const pages = await renderPdfPages(buffer);
      images.push(...pages);
      texts.push(
        `使用者附上掃描 PDF：${attachment.filename}，已轉成 ${pages.length} 頁圖片。`,
      );
    }

    return {
      contextText: texts.join('\n\n'),
      images,
      pdfs,
    };
  }

  private readAttachmentBuffer(mimeType: string, dataBase64: string): Buffer {
    if (!AI_ALLOWED_MIME_TYPES.includes(mimeType as (typeof AI_ALLOWED_MIME_TYPES)[number])) {
      throw new BadRequestException('只接受 PDF、JPEG、PNG、WEBP、GIF');
    }

    const buffer = decodeBase64Payload(dataBase64);
    if (!buffer.length) {
      throw new BadRequestException('附件內容是空的');
    }
    if (buffer.length > AI_MAX_ATTACHMENT_BYTES) {
      throw new BadRequestException('附件太大，請小於 8MB');
    }
    return buffer;
  }
}

function readErrorMessage(err: unknown, apiKey: string): string {
  if (err instanceof BadRequestException) {
    const response = err.getResponse();
    if (typeof response === 'string') return redactSecret(response, apiKey);
    if (response && typeof response === 'object' && 'message' in response) {
      const message = (response as { message: string | string[] }).message;
      const text = Array.isArray(message) ? message.join('、') : message;
      return redactSecret(text, apiKey);
    }
  }
  if (err instanceof Error) return redactSecret(err.message, apiKey);
  return '連線失敗';
}
