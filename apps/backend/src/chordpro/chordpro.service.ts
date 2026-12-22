import { Injectable, BadRequestException } from '@nestjs/common';
import {
  ChordProParser,
  HtmlDivFormatter,
  TextFormatter,
} from 'chordsheetjs';
import type { ParseChordProDto, ParseResult } from 'shared';
import {
  collectChordDefinitions,
  extractChordNames,
  rewriteChordHtml,
  rewriteChordText,
} from './chord-definitions';

type ParseOptions = Omit<ParseChordProDto, 'content'>;

interface SongMetadataPatch {
  title?: string;
  artist?: string;
  key?: string;
  bpm?: number;
}

@Injectable()
export class ChordProService {
  parse(chordproText: string, options: ParseOptions = {}): ParseResult {
    try {
      let song = new ChordProParser().parse(chordproText);
      const originalKey = this.normalize(song.key);
      const parsedCapo = this.parseCapo(song.capo);
      const capo =
        options.capo === undefined ? parsedCapo : this.parseCapo(options.capo);
      const transpose = options.transpose ?? 0;
      const applyCapo = Boolean(options.applyCapo);

      if (options.capo !== undefined) {
        song = song.setCapo(capo);
      }
      if (transpose !== 0) {
        song = song.transpose(transpose);
      }

      const formatterOptions = { decapo: applyCapo, normalizeChords: false };
      const textFormatter = new TextFormatter(formatterOptions);
      const htmlFormatter = new HtmlDivFormatter(formatterOptions);

      let chordSong = song;
      let definitionDelta = transpose;
      if (applyCapo && capo) {
        chordSong = song.transpose(-capo);
        definitionDelta = transpose - capo;
      }

      const rawHtml = htmlFormatter.format(song);
      const html = rewriteChordHtml(rawHtml);
      const text = rewriteChordText(textFormatter.format(song), rawHtml);
      const displayedChords = extractChordNames(html);

      return {
        title: this.normalize(song.title),
        artist: this.normalize(song.artist),
        key: this.normalize(song.key),
        originalKey,
        capo,
        transpose,
        tempo: this.parseTempo(song.tempo),
        text,
        html,
        definitions: collectChordDefinitions(
          displayedChords.length > 0 ? displayedChords : chordSong.getChords(),
          chordSong.chordDefinitions.withDefaults(),
          chordSong.chordDefinitions.definitions,
          definitionDelta,
        ),
      };
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException('Invalid ChordPro format');
    }
  }

  /**
   * 將表單 metadata 寫回 ChordPro 指令，並在表單缺值時用譜內指令補齊。
   * 解析失敗時原樣回傳，不阻擋儲存。
   */
  syncMetadata(
    content: string,
    patch: SongMetadataPatch,
  ): { content: string } & Required<Pick<SongMetadataPatch, 'title'>> &
    SongMetadataPatch {
    try {
      const song = new ChordProParser().parse(content);
      const title = patch.title?.trim() || this.normalize(song.title) || '';
      const artist =
        patch.artist?.trim() || this.normalize(song.artist) || undefined;
      const key = patch.key?.trim() || this.normalize(song.key) || undefined;
      const bpm = patch.bpm ?? this.parseTempo(song.tempo) ?? undefined;

      let nextContent = content;
      if (title) nextContent = upsertDirective(nextContent, ['title', 't'], 'title', title);
      if (artist) {
        nextContent = upsertDirective(nextContent, ['artist'], 'artist', artist);
      }
      if (key) nextContent = upsertDirective(nextContent, ['key'], 'key', key);
      if (bpm) {
        nextContent = upsertDirective(
          nextContent,
          ['tempo', 'bpm'],
          'tempo',
          String(bpm),
        );
      }

      return {
        content: nextContent,
        title,
        artist,
        key,
        bpm,
      };
    } catch {
      return {
        content,
        title: patch.title?.trim() || '',
        artist: patch.artist,
        key: patch.key,
        bpm: patch.bpm,
      };
    }
  }

  private normalize(
    value: string | string[] | null | undefined,
  ): string | null {
    return Array.isArray(value) ? value.join(', ') : (value ?? null);
  }

  private parseCapo(value: string | string[] | number | null | undefined): number | null {
    const raw = Array.isArray(value) ? value[0] : value;
    if (raw === null || raw === undefined || raw === '') return null;
    const capo = Number(raw);
    return Number.isFinite(capo) ? capo : null;
  }

  private parseTempo(value: string | string[] | null | undefined): number | null {
    const raw = Array.isArray(value) ? value[0] : value;
    if (!raw) return null;
    const tempo = Number(raw);
    return Number.isFinite(tempo) ? tempo : null;
  }

}

function upsertDirective(
  content: string,
  aliases: string[],
  canonical: string,
  value: string,
): string {
  const pattern = new RegExp(
    `^\\{\\s*(?:${aliases.join('|')})\\s*:\\s*[^}]*\\}\\s*$`,
    'im',
  );
  const line = `{${canonical}: ${value}}`;
  if (pattern.test(content)) {
    return content.replace(pattern, line);
  }
  return `${line}\n${content}`;
}
