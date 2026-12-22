import { BadRequestException } from '@nestjs/common';
import { ChordProService } from './chordpro.service';

const SAMPLE = `{title: 讓我留在你身邊}
{artist: 陳奕迅}
{key: C}
{capo: 2}
{tempo: 80}

[C]讓我[Am]留在[F]你身[G]邊`;

describe('ChordProService', () => {
  let service: ChordProService;

  beforeEach(() => {
    service = new ChordProService();
  });

  describe('parse()', () => {
    it('解析 metadata 與內建和弦指法', () => {
      const result = service.parse(SAMPLE);

      expect(result.title).toBe('讓我留在你身邊');
      expect(result.artist).toBe('陳奕迅');
      expect(result.key).toBe('C');
      expect(result.originalKey).toBe('C');
      expect(result.capo).toBe(2);
      expect(result.tempo).toBe(80);
      expect(result.definitions.map((d) => d.name)).toEqual(
        expect.arrayContaining(['C', 'Am', 'F', 'G']),
      );
      expect(result.definitions[0].frets).toHaveLength(6);
    });

    it('轉調後更新和弦與調性', () => {
      const result = service.parse(SAMPLE, { transpose: 2 });

      expect(result.originalKey).toBe('C');
      expect(result.key).toBe('D');
      expect(result.transpose).toBe(2);
      expect(result.html).toContain('>D<');
      expect(result.definitions.map((d) => d.name)).toEqual(
        expect.arrayContaining(['D', 'Bm', 'G', 'A']),
      );
    });

    it('轉調後仍保留自訂指法，並對上譜上的和弦名', () => {
      const source = `{key: G}
{define: Cadd9 base-fret 0 frets x 3 2 0 3 3}
{define: D base-fret 0 frets x x 0 2 3 2}
[Cadd9]Wake [D]up`;

      const original = service.parse(source);
      expect(original.html).toContain('>Cadd9<');
      expect(original.definitions.map((d) => d.name)).toEqual(['Cadd9', 'D']);
      expect(original.definitions[0].frets).toEqual(['x', 3, 2, 0, 3, 3]);

      const transposed = service.parse(source, { transpose: 1 });
      expect(transposed.html).toContain('>C#add9<');
      expect(transposed.html).not.toContain('E#');
      expect(transposed.definitions.map((d) => d.name)).toEqual(
        expect.arrayContaining(['C#add9', 'D#']),
      );
      const cSharpAdd9 = transposed.definitions.find((d) => d.name === 'C#add9');
      expect(cSharpAdd9?.frets).toEqual(['x', 4, 3, 1, 4, 4]);
    });

    it('轉調後把理論音名改成可讀和弦，並讓指法對上譜面', () => {
      const source = `{key: G}
{define: Em7 base-fret 0 frets 0 2 2 0 3 0}
{define: Bm base-fret 2 frets 1 3 3 2 1 1}
[Em7]Here [Bm]comes`;

      const result = service.parse(source, { transpose: 1 });
      expect(result.html).toContain('>Fm7<');
      expect(result.html).toContain('>Cm<');
      expect(result.html).not.toContain('E#m7');
      expect(result.html).not.toContain('B#m');
      expect(result.definitions.map((d) => d.name)).toEqual(['Fm7', 'Cm']);
      expect(result.definitions[0].frets).toEqual([1, 3, 3, 1, 4, 1]);
    });

    it('高把位自訂指法的 0 會畫成橫按，而不是空弦', () => {
      const result = service.parse(`{key: E}
{define: B base-fret 8 frets 0 2 2 1 0 0}
{define: A base-fret 6 frets 0 2 2 1 0 0}
[B]you [A]are`);

      const bChord = result.definitions.find((d) => d.name === 'B');
      const aChord = result.definitions.find((d) => d.name === 'A');
      expect(bChord).toMatchObject({
        baseFret: 7,
        frets: [1, 3, 3, 2, 1, 1],
      });
      expect(aChord).toMatchObject({
        baseFret: 5,
        frets: [1, 3, 3, 2, 1, 1],
      });
    });

    it('applyCapo 時顯示指法和弦', () => {
      const result = service.parse('{key: C}\n{capo: 2}\n\n[C]歌詞[G]尾', {
        applyCapo: true,
      });

      expect(result.html).toContain('>Bb<');
      expect(result.html).toContain('>F<');
    });

    it('未閉合指令時拋出 BadRequestException', () => {
      expect(() => service.parse('{title: 壞掉')).toThrow(BadRequestException);
    });
  });

  describe('syncMetadata()', () => {
    it('把表單欄位寫入 ChordPro 指令', () => {
      const result = service.syncMetadata('[C]只有歌詞', {
        title: '新歌',
        artist: '某人',
        key: 'G',
        bpm: 90,
      });

      expect(result.title).toBe('新歌');
      expect(result.content).toContain('{title: 新歌}');
      expect(result.content).toContain('{artist: 某人}');
      expect(result.content).toContain('{key: G}');
      expect(result.content).toContain('{tempo: 90}');
    });

    it('表單缺值時從譜內指令補齊', () => {
      const result = service.syncMetadata(SAMPLE, { title: '' });

      expect(result.title).toBe('讓我留在你身邊');
      expect(result.artist).toBe('陳奕迅');
      expect(result.key).toBe('C');
      expect(result.bpm).toBe(80);
    });
  });
});
