import { Chord } from 'chordsheetjs';
import type { ChordDefinition } from 'shared';

interface RawChordDefinition {
  name: string;
  baseFret: number;
  frets: Array<number | string>;
  fingers?: number[];
}

interface ChordDefinitionLookup {
  get(chord: string): RawChordDefinition | null;
}

const SHARP_TO_FLAT: Array<[string, string]> = [
  ['C#', 'Db'],
  ['D#', 'Eb'],
  ['F#', 'Gb'],
  ['G#', 'Ab'],
  ['A#', 'Bb'],
];

export function collectChordDefinitions(
  chords: string[],
  lookup: ChordDefinitionLookup,
  customDefinitions: Record<string, RawChordDefinition>,
  transposeDelta: number,
): ChordDefinition[] {
  const remappedCustom = remapCustomDefinitions(customDefinitions, transposeDelta);
  const seen = new Set<string>();
  const definitions: ChordDefinition[] = [];

  for (const chord of chords) {
    if (!chord || seen.has(chord) || isNonChord(chord)) continue;
    seen.add(chord);

    const custom = findDefinition(remappedCustom, chord);
    if (custom) {
      definitions.push(toChordDefinition(chord, custom));
      continue;
    }

    const dictionary = findLookupDefinition(lookup, chord);
    if (!dictionary || dictionary.frets.length !== 6) continue;
    definitions.push(toChordDefinition(chord, normalizeDictionary(dictionary)));
  }

  return definitions;
}

export function displayChordName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || isNonChord(trimmed)) return trimmed;
  const parsed = Chord.parse(trimmed);
  if (!parsed) return trimmed;
  return parsed.normalize(null, { normalizeSuffix: false }).toString();
}

export function rewriteChordHtml(html: string): string {
  return html.replace(/<div class="chord">([^<]*)<\/div>/g, (_full, raw: string) => {
    const name = raw.trim();
    if (!name) return `<div class="chord">${raw}</div>`;
    const next = displayChordName(name);
    const rendered = raw.replace(name, next);
    return `<div class="chord">${rendered}</div>`;
  });
}

export function rewriteChordText(text: string, html: string): string {
  const replacements = new Map<string, string>();
  for (const name of extractChordNames(html)) {
    const next = displayChordName(name);
    if (next !== name) replacements.set(name, next);
  }

  return text
    .split(/(\s+)/)
    .map((part) => replacements.get(part) ?? part)
    .join('');
}

export function extractChordNames(html: string): string[] {
  const names: string[] = [];
  const pattern = /class="chord">([^<]*)</g;
  let match = pattern.exec(html);
  while (match) {
    const name = match[1].trim();
    if (name && names.indexOf(name) === -1) names.push(name);
    match = pattern.exec(html);
  }
  return names;
}

export function chordAliases(name: string): string[] {
  const aliases = new Set<string>([name.trim()]);
  const parsed = Chord.parse(name);

  if (parsed) {
    aliases.add(parsed.toString());
    aliases.add(parsed.normalize().toString());
    aliases.add(displayChordName(parsed.toString()));
  }

  for (const alias of [...aliases]) {
    aliases.add(alias.replace(/add9/gi, '9'));
    aliases.add(alias.replace(/add9/gi, '(9)'));
    aliases.add(alias.replace(/\(9\)/g, 'add9'));
    aliases.add(alias.replace(/\(9\)/g, '9'));
    aliases.add(alias.replace(/-([0-9])/g, 'm$1'));
    aliases.add(alias.replace(/m([0-9])/g, '-$1'));
    aliases.add(toSharps(alias));
    aliases.add(toFlats(alias));
  }

  return [...aliases].filter(Boolean);
}

function remapCustomDefinitions(
  customDefinitions: Record<string, RawChordDefinition>,
  transposeDelta: number,
): Record<string, RawChordDefinition> {
  const remapped: Record<string, RawChordDefinition> = {};

  for (const definition of Object.values(customDefinitions)) {
    const next =
      transposeDelta === 0
        ? toPlayableCustom(definition)
        : transposeCustomDefinition(definition, transposeDelta);
    if (!next) continue;
    remapped[next.name] = next;
    for (const alias of chordAliases(next.name)) {
      remapped[alias] = next;
    }
  }

  return remapped;
}

function findDefinition(
  definitions: Record<string, RawChordDefinition>,
  chord: string,
): RawChordDefinition | null {
  for (const alias of chordAliases(chord)) {
    if (definitions[alias]) return definitions[alias];
  }
  return null;
}

function findLookupDefinition(
  lookup: ChordDefinitionLookup,
  chord: string,
): RawChordDefinition | null {
  for (const alias of chordAliases(chord)) {
    const definition = lookup.get(alias);
    if (definition) return definition;
  }
  return null;
}

function toPlayableCustom(definition: RawChordDefinition): RawChordDefinition {
  const diagram = compactDiagram(toAbsoluteFrets(definition, true));
  return {
    name: displayChordName(definition.name),
    baseFret: diagram.baseFret,
    frets: diagram.frets,
    fingers: definition.fingers ?? [],
  };
}

function transposeCustomDefinition(
  definition: RawChordDefinition,
  delta: number,
): RawChordDefinition | null {
  const moved = toAbsoluteFrets(definition, true).map((fret) =>
    fret === 'x' ? 'x' : fret + delta,
  );
  if (moved.some((fret) => fret !== 'x' && fret < 0)) {
    return null;
  }

  const diagram = compactDiagram(moved);
  return {
    name: displayChordName(transposeChordName(definition.name, delta)),
    baseFret: diagram.baseFret,
    frets: diagram.frets,
    fingers: definition.fingers ?? [],
  };
}

function normalizeDictionary(definition: RawChordDefinition): RawChordDefinition {
  return {
    name: definition.name,
    baseFret: definition.baseFret || 1,
    frets: definition.frets.map((fret) => normalizeFret(fret)),
    fingers: definition.fingers ?? [],
  };
}

function toChordDefinition(
  name: string,
  raw: RawChordDefinition,
): ChordDefinition {
  return {
    name,
    baseFret: raw.baseFret || 1,
    frets: raw.frets.map((fret) => normalizeFret(fret)),
    fingers: raw.fingers ?? [],
  };
}

function toAbsoluteFrets(
  definition: RawChordDefinition,
  customShape: boolean,
): Array<number | 'x'> {
  return definition.frets.map((fret) =>
    toAbsoluteFret(fret, definition.baseFret, customShape),
  );
}

function toAbsoluteFret(
  fret: number | string,
  baseFret: number,
  customShape: boolean,
): number | 'x' {
  if (isMuted(fret)) return 'x';
  const numeric = Number(fret);
  if (!Number.isFinite(numeric)) return 'x';
  const base = baseFret > 0 ? baseFret : 1;
  // 自訂高把位常用 0 表示橫按起點；官方字典的 0 仍是空弦。
  if (numeric === 0 && !(customShape && base > 1)) return 0;
  return base - 1 + numeric;
}

function compactDiagram(absolute: Array<number | 'x'>): {
  baseFret: number;
  frets: Array<number | 'x'>;
} {
  const pressed = absolute.filter((fret): fret is number => fret !== 'x' && fret > 0);
  const hasOpen = absolute.some((fret) => fret === 0);

  if (pressed.length === 0) {
    return {
      baseFret: 1,
      frets: absolute.map((fret) => (fret === 'x' ? 'x' : 0)),
    };
  }

  const min = Math.min(...pressed);
  if (hasOpen && min <= 4) {
    return { baseFret: 1, frets: absolute };
  }

  return {
    baseFret: min,
    frets: absolute.map((fret) => {
      if (fret === 'x') return 'x';
      if (fret === 0) return 0;
      return fret - min + 1;
    }),
  };
}

function transposeChordName(name: string, delta: number): string {
  const parsed = Chord.parse(name);
  return parsed ? parsed.transpose(delta).toString() : name;
}

function toSharps(name: string): string {
  return SHARP_TO_FLAT.reduce(
    (current, [sharp, flat]) => current.split(flat).join(sharp),
    name,
  );
}

function toFlats(name: string): string {
  return SHARP_TO_FLAT.reduce(
    (current, [sharp, flat]) => current.split(sharp).join(flat),
    name,
  );
}

function isMuted(fret: number | string): boolean {
  return fret === 'x' || fret === 'N' || fret === '-1' || fret === -1;
}

function normalizeFret(fret: number | string): number | 'x' {
  if (isMuted(fret)) return 'x';
  return Number(fret);
}

function isNonChord(chord: string): boolean {
  return /^(n\.?c\.?|nc)$/i.test(chord.trim());
}
