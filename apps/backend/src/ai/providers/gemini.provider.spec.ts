import { GeminiProvider } from './gemini.provider';

describe('GeminiProvider', () => {
  const provider = new GeminiProvider();
  const apiKey = 'test-secret-key';

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('用 x-goog-api-key header 傳金鑰，不放在 URL query', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () =>
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'ok' }] } }],
        }),
    } as Response);

    await provider.complete({
      apiKey,
      model: 'gemini-2.5-flash',
      system: '只回覆 ok',
      messages: [{ role: 'user', content: '請只回覆 ok' }],
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain('key=');
    expect(String(url)).not.toContain(apiKey);
    expect(init?.headers).toMatchObject({
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    });
  });

  it('錯誤訊息會遮蔽金鑰', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      text: async () =>
        JSON.stringify({ error: { message: `bad key ${apiKey}` } }),
    } as Response);

    await expect(
      provider.complete({
        apiKey,
        model: 'gemini-2.5-flash',
        system: '只回覆 ok',
        messages: [{ role: 'user', content: '請只回覆 ok' }],
      }),
    ).rejects.toThrow(/\[redacted\]/);
  });
});
