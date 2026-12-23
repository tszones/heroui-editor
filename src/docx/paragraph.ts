import type { BlockLook } from '../migrate/types.ts';
import { type Atom, isBlank, type TextAtom } from './atoms.ts';
import type { DocxContext } from './context.ts';
import type { ParagraphLook } from './looks.ts';
import type { ResolvedStyle } from './styles.ts';
import { isMonospaced } from './symbols.ts';

/** One paragraph of the file, with everything its styles say about it. */
export interface Paragraph {
  at: string;
  style: ResolvedStyle;
  styleId?: string;
  look: ParagraphLook;
  atoms: Atom[];
  /** Tracked changes of the paragraph itself, not only of its text. */
  mark?: 'insert' | 'delete';
}

export function headingLevel(
  { heading: level, role }: ResolvedStyle,
  { outline }: ParagraphLook
): number | undefined {
  if (role === 'title') return 1;
  if (role === 'subtitle') return 2;
  if (level) return level;
  if (role) return undefined;
  return outline !== undefined && outline < 9 ? outline + 1 : undefined;
}

/** Headings, captions and quotes have a look of their own in the editor. */
export const isPlainStyle = (style: ResolvedStyle, look: ParagraphLook) =>
  headingLevel(style, look) !== undefined ||
  style.role === 'caption' ||
  style.role === 'quote' ||
  style.role === 'note';

const aligns = {
  start: 'left',
  center: 'center',
  end: 'right',
  justify: 'justify',
} as const;

const mirrored = {
  start: 'end',
  center: 'center',
  end: 'start',
  justify: 'justify',
} as const;

/** Alignment and direction, unless all text has them. */
export function blockLookOf(
  { look }: Paragraph,
  { styles }: DocxContext
): BlockLook {
  const usual = styles.paragraph(undefined).paragraph;
  const { align = 'start', rtl } = look;
  // Text that is justified everywhere is the look of the page.
  const isUsual =
    align === 'start' || (align === 'justify' && usual.align === align);
  return {
    align: isUsual ? '' : aligns[rtl ? mirrored[align] : align],
    direction: rtl ? 'rtl' : null,
  };
}

/** A line of code: by its style, or because all of it is in a font for code. */
export function isCodeLine(
  { style, look, atoms }: Paragraph,
  { bodyIsMonospaced }: DocxContext,
  /** An empty line between lines of code is part of it. */
  isInCode: boolean
): boolean {
  if (style.role === 'code')
    return isBlank(atoms)
      ? isInCode
      : atoms.every((atom) => atom.kind === 'text');
  if (bodyIsMonospaced || headingLevel(style, look)) return false;
  // Code from an editor arrives as paragraphs in a font for code.
  const words = atoms.filter(
    (atom) => atom.kind !== 'text' || !isBlank([atom])
  );
  const isWritten = words.every(
    (atom) => atom.kind === 'text' && atom.marks.includes('code')
  );
  if (words.length) return isWritten && !look.list;
  return isInCode && isMonospaced(style.run.font);
}

const plainAtom = (value: string): TextAtom => ({
  kind: 'text',
  value,
  marks: [],
  style: '',
  comments: [],
});

/** The number of a heading is part of what the reader sees. */
export function writeNumber(
  { look, atoms, styleId }: Paragraph,
  { numbering }: DocxContext
) {
  const { list, level } = look;
  if (!list || list === '0') return;
  const at = level ?? numbering.levelOfStyle(list, styleId) ?? 0;
  const place = numbering.next(list, at);
  if (place?.label && !isBlank(atoms))
    atoms.unshift(plainAtom(place.label + ' '));
}
