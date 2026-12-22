const SHARP_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export function parseKeyRoot(key: string | null | undefined): {
  root: string;
  minor: boolean;
} | null {
  if (!key) return null;
  const match = key.trim().match(/^([A-G](?:#|b)?)(.*)$/i);
  if (!match) return null;
  const root = match[1][0].toUpperCase() + match[1].slice(1);
  const minor = /^m(?!aj)/i.test(match[2] ?? '');
  return { root, minor };
}

export function keyOptions(originalKey: string | null | undefined): string[] {
  const parsed = parseKeyRoot(originalKey);
  const scale = parsed?.root.includes('b') ? FLAT_KEYS : SHARP_KEYS;
  return scale.map((root) => (parsed?.minor ? `${root}m` : root));
}

export function transposeBetweenKeys(
  fromKey: string | null | undefined,
  toKey: string | null | undefined,
): number | null {
  const from = parseKeyRoot(fromKey);
  const to = parseKeyRoot(toKey);
  if (!from || !to) return null;

  const fromIndex = keyIndex(from.root);
  const toIndex = keyIndex(to.root);
  if (fromIndex < 0 || toIndex < 0) return null;

  let delta = toIndex - fromIndex;
  if (delta > 6) delta -= 12;
  if (delta < -6) delta += 12;
  return delta;
}

function keyIndex(root: string): number {
  const sharpIndex = SHARP_KEYS.indexOf(root);
  if (sharpIndex >= 0) return sharpIndex;
  return FLAT_KEYS.indexOf(root);
}
