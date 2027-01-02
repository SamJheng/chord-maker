const FENCED_CHORDPRO =
  /```(?:chordpro|cho|chopro|crd|pro)?\s*([\s\S]*?)```/i;

export function extractChordPro(text: string): string | null {
  const fenced = text.match(FENCED_CHORDPRO);
  if (fenced?.[1]?.trim()) {
    return fenced[1].trim();
  }

  const trimmed = text.trim();
  if (!trimmed) return null;

  const looksLikeChordPro =
    /\{title\s*:/i.test(trimmed) ||
    /\{key\s*:/i.test(trimmed) ||
    /\[[A-G][#b]?[^\]]*\]/.test(trimmed);

  return looksLikeChordPro ? trimmed : null;
}

export function stripChordProFence(text: string): string {
  return text.replace(FENCED_CHORDPRO, '').trim();
}
