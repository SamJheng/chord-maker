import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChordProService } from '../chordpro/chordpro.service';
import { AiService } from './ai.service';
import { ClaudeProvider } from './providers/claude.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { GrokProvider } from './providers/grok.provider';
import { LocalProvider } from './providers/local.provider';
import { OpenAiProvider } from './providers/openai.provider';

const VALID_CHORDPRO = `{title: 測試歌}
{artist: 測試歌手}
{key: C}

[C]你好[G]世界`;

describe('AiService', () => {
  let service: AiService;
  const grok = { complete: jest.fn(), test: jest.fn() };
  const gemini = { complete: jest.fn(), test: jest.fn() };
  const claude = { complete: jest.fn(), test: jest.fn() };
  const openai = { complete: jest.fn(), test: jest.fn() };
  const local = { complete: jest.fn(), test: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        ChordProService,
        { provide: GrokProvider, useValue: grok },
        { provide: GeminiProvider, useValue: gemini },
        { provide: ClaudeProvider, useValue: claude },
        { provide: OpenAiProvider, useValue: openai },
        { provide: LocalProvider, useValue: local },
      ],
    }).compile();

    service = module.get(AiService);
  });

  it('對話成功時抽出 ChordPro 並解析預覽', async () => {
    grok.complete.mockResolvedValue(
      `已配好建議和弦。\n\n\`\`\`chordpro\n${VALID_CHORDPRO}\n\`\`\``,
    );

    const result = await service.chat({
      provider: 'grok',
      model: 'grok-4',
      apiKey: 'secret-key',
      messages: [{ role: 'user', content: '幫我配和弦' }],
    });

    expect(result.chordpro).toBe(VALID_CHORDPRO);
    expect(result.preview?.title).toBe('測試歌');
    expect(result.parseError).toBeNull();
    expect(result.message).toContain('已配好建議和弦');
    expect(grok.complete).toHaveBeenCalledTimes(1);
  });

  it('解析失敗時會再請模型修正一次', async () => {
    grok.complete
      .mockResolvedValueOnce('```chordpro\n{title: 壞掉\n```')
      .mockResolvedValueOnce(`\`\`\`chordpro\n${VALID_CHORDPRO}\n\`\`\``);

    const result = await service.chat({
      provider: 'grok',
      model: 'grok-4',
      apiKey: 'secret-key',
      messages: [{ role: 'user', content: '幫我配和弦' }],
    });

    expect(grok.complete).toHaveBeenCalledTimes(2);
    expect(result.chordpro).toBe(VALID_CHORDPRO);
    expect(result.preview?.key).toBe('C');
  });

  it('測試連線失敗時不回傳金鑰', async () => {
    grok.test.mockRejectedValue(new BadRequestException('invalid key secret-key'));

    const result = await service.test({
      provider: 'grok',
      model: 'grok-4',
      apiKey: 'secret-key',
    });

    expect(result.ok).toBe(false);
    expect(result.message).not.toContain('secret-key');
    expect(result.message).toContain('[redacted]');
  });

  it('本地模型不必提供金鑰', async () => {
    local.complete.mockResolvedValue(
      `已配好建議和弦。\n\n\`\`\`chordpro\n${VALID_CHORDPRO}\n\`\`\``,
    );

    const result = await service.chat({
      provider: 'local',
      model: 'qwen3.5',
      apiKey: '',
      baseUrl: 'http://127.0.0.1:11434/v1',
      messages: [{ role: 'user', content: '幫我配和弦' }],
    });

    expect(result.chordpro).toBe(VALID_CHORDPRO);
    expect(local.complete).toHaveBeenCalledTimes(1);
  });

  it('不支援的模型會拒絕', async () => {
    await expect(
      service.chat({
        provider: 'grok',
        model: 'unknown-model',
        apiKey: 'secret-key',
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('長對話截斷後仍以 user 開頭再送給供應商', async () => {
    grok.complete.mockResolvedValue(
      `已配好建議和弦。\n\n\`\`\`chordpro\n${VALID_CHORDPRO}\n\`\`\``,
    );

    // 9 則交錯訊息、最後是 user：naive slice(-8) 會從 assistant 開始
    const messages = Array.from({ length: 9 }, (_, index) => ({
      role: (index % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      content: `msg-${index}`,
    }));

    await service.chat({
      provider: 'grok',
      model: 'grok-4',
      apiKey: 'secret-key',
      messages,
    });

    const sent = grok.complete.mock.calls[0][0].messages as Array<{
      role: string;
      content: string;
    }>;
    expect(sent[0]?.role).toBe('user');
    expect(sent.length).toBeLessThanOrEqual(8);
    expect(sent.at(-1)?.role).toBe('user');
  });
});
