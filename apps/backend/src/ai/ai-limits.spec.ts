import {
  AI_HISTORY_LIMIT,
  AI_JSON_BODY_LIMIT,
  AI_JSON_BODY_LIMIT_MB,
  AI_MAX_ATTACHMENT_BYTES,
  AI_MAX_ATTACHMENTS,
  AI_MAX_MESSAGES,
  limitAiChatHistory,
} from 'shared';

describe('limitAiChatHistory', () => {
  it('短對話原樣回傳', () => {
    const messages = [
      { role: 'user', content: '1' },
      { role: 'assistant', content: '2' },
    ];
    expect(limitAiChatHistory(messages)).toEqual(messages);
  });

  it('截斷後若以 assistant 開頭會丟掉開頭直到 user', () => {
    // 9 則交錯訊息、最後是 user：slice(-8) 會從 assistant 開始
    const messages = Array.from({ length: AI_HISTORY_LIMIT + 1 }, (_, index) => ({
      role: index % 2 === 0 ? 'user' : 'assistant',
      content: String(index + 1),
    }));

    const limited = limitAiChatHistory(messages);

    expect(limited[0]?.role).toBe('user');
    expect(limited.at(-1)?.role).toBe('user');
    expect(limited.length).toBeLessThanOrEqual(AI_HISTORY_LIMIT);
    expect(limited.map((item) => item.content)).toEqual([
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ]);
  });

  it('前端／後端訊息上限一致', () => {
    expect(AI_MAX_MESSAGES).toBe(AI_HISTORY_LIMIT);
  });
});

describe('AI_JSON_BODY_LIMIT', () => {
  it('足以容納最大附件數的 base64 內容', () => {
    const base64Bytes = Math.ceil(
      (AI_MAX_ATTACHMENTS * AI_MAX_ATTACHMENT_BYTES * 4) / 3,
    );
    const limitBytes = AI_JSON_BODY_LIMIT_MB * 1024 * 1024;
    expect(limitBytes).toBeGreaterThan(base64Bytes);
    expect(AI_JSON_BODY_LIMIT).toBe(`${AI_JSON_BODY_LIMIT_MB}mb`);
  });
});
