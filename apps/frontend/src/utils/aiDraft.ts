import type { CreateSongDto } from 'shared';

const DRAFT_KEY = 'chord-maker.ai-draft';

export function saveAiDraft(draft: CreateSongDto): void {
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function consumeAiDraft(): CreateSongDto | null {
  const raw = sessionStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(DRAFT_KEY);
  try {
    const parsed = JSON.parse(raw) as Partial<CreateSongDto>;
    if (!parsed.content?.trim()) return null;
    return {
      title: parsed.title?.trim() || '未命名歌譜',
      artist: parsed.artist,
      key: parsed.key,
      bpm: parsed.bpm,
      content: parsed.content,
    };
  } catch {
    return null;
  }
}
