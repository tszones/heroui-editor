import type { BlockList } from '../migrate/block-list.ts';
import type { ListEntry } from '../migrate/list.ts';
import { lineBreak } from '../migrate/nodes.ts';
import { type Atom, isBlank, type TextAtom, toRuns, trimEnd } from './atoms.ts';
import type { DocxContext } from './context.ts';
import { levelIndex } from './numbering.ts';
import type { Paragraph } from './paragraph.ts';

interface Item {
  entry: Omit<ListEntry, 'children'>;
  /** Where its text starts, in twentieths of a point. */
  left: number;
}

/** The last item of each level, to see whether the next one goes on from it. */
interface Last {
  list: string;
  value: number;
}

export class ListReader {
  private last: (Last | undefined)[] = [];
  /** Where the text of the last item starts, for paragraphs that belong to it. */
  private left: number | null = null;
  /** Where check boxes without a list start, one for each level. */
  private boxes: number[] = [];

  constructor(
    private readonly context: DocxContext,
    private readonly list: BlockList
  ) {}

  /** False when the paragraph is not part of a list. */
  take(item: Paragraph): boolean {
    const found = this.numbered(item) ?? this.checked(item);
    if (found) {
      this.add(item, found);
      this.left = found.left;
      return true;
    }
    this.boxes = [];
    if (this.goesOn(item)) return true;
    this.left = null;
    return false;
  }

  /** A second paragraph in an item starts where the text of the item starts. */
  private goesOn({ look, atoms, at }: Paragraph): boolean {
    const { lastItem } = this.list;
    const starts = look.left ?? 0;
    if (this.left === null || !lastItem || starts <= 0) return false;
    if (Math.abs(starts - this.left) > 60 || isBlank(atoms)) return false;
    const runs = toRuns(trimEnd(atoms), { context: this.context, at });
    const [first] = runs;
    if (runs.length !== 1 || !first || !('inline' in first)) return false;
    lastItem.children.push(lineBreak(), ...first.inline);
    return true;
  }

  private numbered(item: Paragraph): Item | null {
    const { look, styleId, at } = item;
    const { numbering, report } = this.context;
    if (!look.list || look.list === '0') return null;
    const level = levelIndex(
      look.level ?? numbering.levelOfStyle(look.list, styleId)
    );
    const place = numbering.next(look.list, level);
    if (!place) return null;
    if (
      place.kind === 'number' &&
      (!place.numbering || /%.*%/.test(place.label))
    )
      report.note('list-number changed', place.format, at);
    const before = this.last[level];
    const isNext =
      before?.list === look.list && before.value + 1 === place.value;
    this.last.length = level;
    this.last[level] = { list: look.list, value: place.value };
    return {
      entry: {
        kind: place.kind,
        level,
        checked: place.checked,
        ...(place.kind === 'number' && !isNext ? { start: place.value } : {}),
        ...(place.numbering ? { numbering: place.numbering } : {}),
      },
      left: look.left ?? place.left ?? 0,
    };
  }

  /** A box you can click at the start of a line, in or outside a list. */
  private checked({ atoms, look }: Paragraph): Item | null {
    const box = atoms.find((atom) => atom.kind !== 'text' || !isBlank([atom]));
    if (box?.kind !== 'check') return null;
    if (atoms.filter(({ kind }) => kind === 'check').length > 1) return null;
    const left = look.left ?? 0;
    while (this.boxes.length && (this.boxes.at(-1) ?? 0) > left + 40)
      this.boxes.pop();
    if (!this.boxes.length || (this.boxes.at(-1) ?? 0) < left - 40)
      this.boxes.push(left);
    return {
      entry: { kind: 'check', level: this.boxes.length - 1 },
      left,
    };
  }

  private add(item: Paragraph, { entry }: Item) {
    const { atoms, checked } = takeBox(item.atoms, entry.checked === true);
    const kind =
      entry.kind === 'bullet' &&
      atoms.length < item.atoms.length &&
      checked !== null
        ? ('check' as const)
        : entry.kind;
    const isDone = checked === true;
    const runs = toRuns(trimEnd(isDone ? withoutStrike(atoms) : atoms), {
      context: this.context,
      at: item.at,
    });
    const make = (children: ListEntry['children']): ListEntry => ({
      ...entry,
      kind,
      checked: isDone,
      children,
      ...(item.look.rtl ? { direction: 'rtl' as const } : {}),
    });
    const first = runs.findIndex((run) => 'inline' in run);
    if (first < 0) this.list.item(make([]));
    runs.forEach((run, index) => {
      if ('block' in run) this.list.add(run.block);
      else if (index === first) this.list.item(make(run.inline));
      else this.list.item({ ...make(run.inline), start: undefined });
    });
  }
}

/** The box becomes the box of the item. The space behind it goes too. */
function takeBox(
  atoms: readonly Atom[],
  checked: boolean
): { atoms: Atom[]; checked: boolean | null } {
  const at = atoms.findIndex((atom) => atom.kind === 'check');
  const box = atoms[at];
  if (box?.kind !== 'check' || !isBlank(atoms.slice(0, at)))
    return { atoms: [...atoms], checked };
  const rest = atoms.slice(at + 1);
  while (rest.length && isBlank([rest[0]])) rest.shift();
  const [first] = rest;
  if (first?.kind === 'text' && typeof first.value === 'string')
    rest[0] = { ...first, value: first.value.trimStart() };
  return { atoms: rest, checked: box.checked };
}

/** The editor strikes finished items itself. */
function withoutStrike(atoms: Atom[]): Atom[] {
  const words = atoms.filter(
    (atom): atom is TextAtom => atom.kind === 'text' && !isBlank([atom])
  );
  if (!words.every(({ marks }) => marks.includes('strike'))) return atoms;
  return atoms.map((atom) =>
    atom.kind === 'text'
      ? {
          ...atom,
          style: '',
          marks: atom.marks.filter((mark) => mark !== 'strike'),
        }
      : atom
  );
}
