import type { ParseChordProDto, ParseResult } from 'shared';
import { apiClient } from './client';

export type { ParseResult };

export type ParseChordProOptions = Omit<ParseChordProDto, 'content'>;

/** 解析 ChordPro 格式字串 */
export async function parseChordPro(
  content: string,
  options: ParseChordProOptions = {},
): Promise<ParseResult> {
  const { data } = await apiClient.post<ParseResult>('/chordpro/parse', {
    content,
    ...options,
  });
  return data;
}
