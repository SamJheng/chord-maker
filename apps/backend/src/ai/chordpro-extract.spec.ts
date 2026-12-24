import { extractChordPro, stripChordProFence } from './chordpro-extract';

describe('extractChordPro', () => {
  it('抽出 chordpro 程式碼區塊', () => {
    const text = `這是建議編曲。

\`\`\`chordpro
{title: 測試}
{key: C}

[C]你好
\`\`\`
`;
    expect(extractChordPro(text)).toBe('{title: 測試}\n{key: C}\n\n[C]你好');
    expect(stripChordProFence(text)).toBe('這是建議編曲。');
  });

  it('沒有區塊時若內容像 ChordPro 就整段回傳', () => {
    const text = '{title: 測試}\n{key: G}\n\n[G]歌詞';
    expect(extractChordPro(text)).toBe(text);
  });

  it('一般說明文字回傳 null', () => {
    expect(extractChordPro('請先告訴我調性')).toBeNull();
  });
});
