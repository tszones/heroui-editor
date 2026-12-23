import type { ListNumbering } from '../list-number-style.ts';
import { formatNumber, listFormats } from './number-format.ts';
import {
  child,
  childrenOf,
  flagOf,
  pick,
  valueOf,
  type XmlElement,
} from './xml.ts';

interface Level {
  start: number;
  format: string;
  /** `%1.%2` with the number of every level filled in. */
  pattern: string;
  /** Writes the numbers of the levels above as 1, 2, 3. */
  legal: boolean;
  font: string;
  left?: number;
  /** The paragraph style that puts text in this level. */
  style?: string;
}

interface List {
  /** Lists with the same source go on counting together. */
  source: string;
  levels: (Level | undefined)[];
  /** Where a list with its own first number starts. */
  restarts: Map<number, number>;
}

/** The place of one paragraph in its list. */
export interface ListPlace {
  kind: 'bullet' | 'number' | 'check';
  checked: boolean;
  value: number;
  /** The number or bullet as Word draws it. */
  label: string;
  /** How the editor should count. Missing when it has no such numbers. */
  numbering?: ListNumbering;
  format: string;
  left?: number;
}

const integer = (value: string | undefined, fallback: number) => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/** Written once for every item. Word allows 31 letters. */
const maxPattern = 100;

function readLevel(element: XmlElement): Level {
  const indent = child(child(element, 'w:pPr'), 'w:ind')?.attributes;
  const fonts = child(child(element, 'w:rPr'), 'w:rFonts')?.attributes;
  const left = indent?.['w:left'] ?? indent?.['w:start'];
  return {
    start: integer(valueOf(element, 'w:start'), 0),
    format: (valueOf(element, 'w:numFmt') ?? 'decimal').slice(0, 60),
    pattern: (valueOf(element, 'w:lvlText') ?? '').slice(0, maxPattern),
    legal: flagOf(element, 'w:isLgl') ?? false,
    font: fonts?.['w:ascii'] ?? fonts?.['w:hAnsi'] ?? '',
    left: left === undefined ? undefined : integer(left, 0),
    style: valueOf(element, 'w:pStyle'),
  };
}

function readLevels(element: XmlElement): Level[] {
  const levels: Level[] = [];
  for (const item of childrenOf(element, 'w:lvl'))
    levels[levelIndex(item.attributes['w:ilvl'])] = readLevel(item);
  return levels;
}

export const levelIndex = (value: unknown) =>
  Math.min(8, Math.max(0, Math.trunc(Number(value)) || 0));

/** Empty and ticked boxes, in Unicode and in Word's symbol fonts. */
function boxOf({ pattern, font }: Level): 'empty' | 'ticked' | null {
  if (/^[\u2610\u25a2\u25fb]$/.test(pattern)) return 'empty';
  if (/^[\u2611\u2612\u2705]$/.test(pattern)) return 'ticked';
  if (!/^wingdings$/i.test(font)) return null;
  const code = pattern.charCodeAt(0) & 0xff;
  if (code === 0x6f || code === 0xa8 || code === 0x71) return 'empty';
  return code === 0xfe || code === 0xfd ? 'ticked' : null;
}

/** Counts list items through the document, the way Word does. */
export class Numbering {
  private readonly lists = new Map<string, List>();
  private readonly counters = new Map<string, (number | undefined)[]>();
  private readonly started = new Set<string>();

  constructor(root: XmlElement | undefined) {
    const sources = new Map(
      childrenOf(root, 'w:abstractNum').map((element) => [
        element.attributes['w:abstractNumId'] ?? '',
        element,
      ])
    );
    const read = new Map<XmlElement, Level[]>();
    const levelsOf = (element: XmlElement) => {
      const known = read.get(element) ?? readLevels(element);
      read.set(element, known);
      return [...known];
    };
    const named = new Map<string, string>();
    for (const [id, element] of sources) {
      const name = valueOf(element, 'w:styleLink');
      if (name) named.set(name, id);
    }
    for (const element of childrenOf(root, 'w:num')) {
      const id = element.attributes['w:numId'];
      let source = valueOf(element, 'w:abstractNumId') ?? '';
      // A list can point to a list style, which holds the levels.
      const linked = valueOf(sources.get(source), 'w:numStyleLink');
      source = (linked && named.get(linked)) || source;
      const base = sources.get(source);
      if (!id || !base) continue;
      const levels: List['levels'] = levelsOf(base);
      const restarts = new Map<number, number>();
      for (const item of childrenOf(element, 'w:lvlOverride')) {
        const level = levelIndex(item.attributes['w:ilvl']);
        const own = child(item, 'w:lvl');
        if (own) levels[level] = readLevel(own);
        const start = valueOf(item, 'w:startOverride');
        if (start !== undefined) restarts.set(level, integer(start, 1));
      }
      this.lists.set(id, { source, levels, restarts });
    }
  }

  /** The level a paragraph style stands for in a list. */
  levelOfStyle(list: string, style: string | undefined): number | undefined {
    const at = this.lists
      .get(list)
      ?.levels.findIndex((level) => style && level?.style === style);
    return at === undefined || at < 0 ? undefined : at;
  }

  /** Counts one paragraph. Null when its list does not exist. */
  next(id: string, at: number): ListPlace | null {
    const list = this.lists.get(id);
    const level = list?.levels[at];
    if (!list || !level) return null;
    let counters = this.counters.get(list.source);
    if (!counters) {
      counters = [];
      this.counters.set(list.source, counters);
    }
    const fresh = id + ':' + at;
    const restart = this.started.has(fresh) ? undefined : list.restarts.get(at);
    this.started.add(fresh);
    const last = counters[at];
    const value = restart ?? (last === undefined ? level.start : last + 1);
    counters[at] = value;
    counters.length = at + 1;
    const box = level.format === 'bullet' ? boxOf(level) : null;
    const isPlain = /^(?:bullet|none)$/.test(level.format);
    return {
      kind: box ? 'check' : isPlain ? 'bullet' : 'number',
      checked: box === 'ticked',
      value,
      label: isPlain ? '' : this.label(list, at, counters),
      numbering: pick(listFormats, level.format),
      format: level.format,
      left: level.left,
    };
  }

  private label(
    list: List,
    at: number,
    counters: readonly (number | undefined)[]
  ): string {
    const { pattern, legal } = list.levels[at] as Level;
    return pattern.replace(/%([1-9])/g, (_, digit) => {
      const index = Number(digit) - 1;
      const level = list.levels[index];
      const value = counters[index] ?? level?.start ?? 1;
      const format = legal && index < at ? 'decimal' : level?.format;
      return formatNumber(format ?? 'decimal', value);
    });
  }
}
