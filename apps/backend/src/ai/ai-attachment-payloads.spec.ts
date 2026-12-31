import {
  AI_MAX_ATTACHMENTS,
  collectAiAttachmentsForRequest,
  payloadFromAttachmentContent,
  pruneAttachmentPayloads,
  resolveAttachmentPayload,
  selectAttachmentsForRequest,
  type AiAttachmentLike,
  type AiAttachmentMessageLike,
  type AiAttachmentPayload,
} from 'shared';

function makeAttachment(
  id: string,
  name: string,
  options?: {
    contentType?: string;
    content?: AiAttachmentLike['content'];
  },
): AiAttachmentLike {
  return {
    id,
    name,
    contentType: options?.contentType,
    content: options?.content,
  };
}

function makePayload(
  filename: string,
  dataBase64 = 'YmFzZTY0',
  mimeType = 'application/pdf',
): AiAttachmentPayload {
  return { filename, mimeType, dataBase64 };
}

describe('payloadFromAttachmentContent', () => {
  it('從 image data URL 還原 payload', () => {
    const attachment = makeAttachment('img-1', 'cover.png', {
      contentType: 'image/png',
      content: [
        {
          type: 'image',
          image: 'data:image/png;base64,aW1nZGF0YQ==',
          filename: 'cover.png',
        },
      ],
    });

    expect(payloadFromAttachmentContent(attachment)).toEqual({
      filename: 'cover.png',
      mimeType: 'image/png',
      dataBase64: 'aW1nZGF0YQ==',
    });
  });

  it('從 file part 還原 PDF payload', () => {
    const attachment = makeAttachment('pdf-1', 'lyrics.pdf', {
      contentType: 'application/pdf',
      content: [
        {
          type: 'file',
          filename: 'lyrics.pdf',
          data: 'cGRmZGF0YQ==',
          mimeType: 'application/pdf',
        },
      ],
    });

    expect(payloadFromAttachmentContent(attachment)).toEqual({
      filename: 'lyrics.pdf',
      mimeType: 'application/pdf',
      dataBase64: 'cGRmZGF0YQ==',
    });
  });

  it('沒有可用內容時回傳 null', () => {
    expect(
      payloadFromAttachmentContent(makeAttachment('empty', 'missing.pdf')),
    ).toBeNull();
  });
});

describe('resolveAttachmentPayload', () => {
  it('優先使用 payloads map，並以 id 對應（同檔名也不會誤刪）', () => {
    const payloads = new Map<string, AiAttachmentPayload>([
      ['a', makePayload('same.pdf', 'AAA')],
      ['b', makePayload('same.pdf', 'BBB')],
    ]);

    expect(
      resolveAttachmentPayload(makeAttachment('b', 'same.pdf'), payloads),
    ).toEqual(makePayload('same.pdf', 'BBB'));
    expect(payloads.get('a')).toEqual(makePayload('same.pdf', 'AAA'));
  });

  it('map 被清空時可從 content 還原並回寫 cache', () => {
    const payloads = new Map<string, AiAttachmentPayload>();
    const attachment = makeAttachment('pdf-1', 'lyrics.pdf', {
      content: [
        {
          type: 'file',
          filename: 'lyrics.pdf',
          data: 'cGRmZGF0YQ==',
          mimeType: 'application/pdf',
        },
      ],
    });

    const resolved = resolveAttachmentPayload(attachment, payloads);
    expect(resolved.dataBase64).toBe('cGRmZGF0YQ==');
    expect(payloads.get('pdf-1')).toEqual(resolved);
  });

  it('完全無法讀取時拋出明確錯誤', () => {
    const payloads = new Map<string, AiAttachmentPayload>();
    expect(() =>
      resolveAttachmentPayload(makeAttachment('gone', 'lost.pdf'), payloads),
    ).toThrow('附件「lost.pdf」的內容已無法讀取，請重新上傳後再試。');
  });
});

describe('selectAttachmentsForRequest', () => {
  it('最新 user 訊息有附件時只送該則附件（再生／編輯）', () => {
    const messages: AiAttachmentMessageLike[] = [
      {
        role: 'user',
        attachments: [makeAttachment('old', 'old.pdf')],
      },
      { role: 'assistant', attachments: [] },
      {
        role: 'user',
        attachments: [makeAttachment('new', 'new.pdf')],
      },
    ];

    expect(selectAttachmentsForRequest(messages).map((item) => item.id)).toEqual(
      ['new'],
    );
  });

  it('追問沒有新附件時帶回先前最近的附件', () => {
    const messages: AiAttachmentMessageLike[] = [
      {
        role: 'user',
        attachments: [
          makeAttachment('a', 'a.pdf'),
          makeAttachment('b', 'b.pdf'),
        ],
      },
      { role: 'assistant', attachments: [] },
      {
        role: 'user',
        attachments: [makeAttachment('c', 'c.pdf')],
      },
      { role: 'assistant', attachments: [] },
      { role: 'user', attachments: [] },
    ];

    // 較新的 user 訊息優先，同一則內維持原本附件順序
    expect(selectAttachmentsForRequest(messages).map((item) => item.id)).toEqual(
      ['c', 'a', 'b'].slice(0, AI_MAX_ATTACHMENTS),
    );
  });

  it('追問帶回的附件不超過上限', () => {
    const older = [
      makeAttachment('old-a', 'old-a.pdf'),
      makeAttachment('old-b', 'old-b.pdf'),
    ];
    const newer = [
      makeAttachment('new-a', 'new-a.pdf'),
      makeAttachment('new-b', 'new-b.pdf'),
    ];
    const messages: AiAttachmentMessageLike[] = [
      { role: 'user', attachments: older },
      { role: 'assistant', attachments: [] },
      { role: 'user', attachments: newer },
      { role: 'assistant', attachments: [] },
      { role: 'user', attachments: [] },
    ];

    const selected = selectAttachmentsForRequest(messages);
    expect(selected).toHaveLength(AI_MAX_ATTACHMENTS);
    expect(selected.map((item) => item.id)).toEqual(
      ['new-a', 'new-b', 'old-a', 'old-b'].slice(0, AI_MAX_ATTACHMENTS),
    );
  });
});

describe('collectAiAttachmentsForRequest', () => {
  it('再生時即使 map 被刪仍可從 content 重送附件', () => {
    const attachment = makeAttachment('pdf-1', 'lyrics.pdf', {
      content: [
        {
          type: 'file',
          filename: 'lyrics.pdf',
          data: 'cGRmZGF0YQ==',
          mimeType: 'application/pdf',
        },
      ],
    });
    const messages: AiAttachmentMessageLike[] = [
      { role: 'user', attachments: [attachment] },
      { role: 'assistant', attachments: [] },
      { role: 'user', attachments: [attachment] },
    ];
    const payloads = new Map<string, AiAttachmentPayload>();

    expect(collectAiAttachmentsForRequest(messages, payloads)).toEqual([
      {
        filename: 'lyrics.pdf',
        mimeType: 'application/pdf',
        dataBase64: 'cGRmZGF0YQ==',
      },
    ]);
  });
});

describe('pruneAttachmentPayloads', () => {
  it('只保留仍被訊息或 composer 引用的 payload', () => {
    const payloads = new Map<string, AiAttachmentPayload>([
      ['keep-msg', makePayload('keep.pdf')],
      ['keep-pending', makePayload('pending.pdf')],
      ['drop', makePayload('old.pdf')],
    ]);

    pruneAttachmentPayloads(
      [
        {
          role: 'user',
          attachments: [makeAttachment('keep-msg', 'keep.pdf')],
        },
      ],
      payloads,
      new Set(['keep-pending']),
    );

    expect([...payloads.keys()].sort()).toEqual(['keep-msg', 'keep-pending']);
  });
});
