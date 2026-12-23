import type { LexicalEditor } from 'lexical';

/** Every format a menu can offer, by the id used in `formats`. */
export const formatIds = [
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'code',
  'highlight',
  'subscript',
  'superscript',
  'link',
  'fontFamily',
  'fontSize',
  'color',
  'backgroundColor',
  'alignment',
  /** Paragraphs and headings. Lists always nest. */
  'indent',
  /** Letters or roman numbers, and going on from the list before. */
  'listNumbering',
  /** Merged cells, widths, cell colors, header or frozen columns, blocks in cells. */
  'tableLayout',
  /** Width and alignment of images, and images side by side. */
  'imageLayout',
  /** Icons of your choice and the neutral tone of callouts. */
  'calloutStyle',
] as const;

export type FormatId = (typeof formatIds)[number];

export const isFormatId = (type: string): type is FormatId =>
  (formatIds as readonly string[]).includes(type);

const access = new WeakMap<LexicalEditor, ReadonlySet<string>>();

/** Undefined lifts the limit. */
export function setAllowedFormats(
  editor: LexicalEditor,
  formats: readonly FormatId[] | undefined
): void {
  if (!formats) {
    access.delete(editor);
    return;
  }
  const unknown = formats.filter((id) => !isFormatId(id));
  if (unknown.length > 0)
    console.error(
      `[heroui-editor] \`formats\` has unknown ids: ${unknown.join(', ')}. Use any of: ${formatIds.join(', ')}.`
    );
  access.set(editor, new Set<string>(formats));
}

export const hasFormatLimits = (editor: LexicalEditor): boolean =>
  access.has(editor);

export function isFormatAllowed(editor: LexicalEditor, id: FormatId): boolean {
  return access.get(editor)?.has(id) ?? true;
}

/** The ones a control can offer. Ids that are no format always stay. */
export const allowedFormats = <Id extends FormatId>(
  editor: LexicalEditor,
  ids: readonly Id[]
): Id[] => ids.filter((id) => isFormatAllowed(editor, id));
