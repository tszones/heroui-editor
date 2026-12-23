import { divider } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import type { Atom } from './atoms.ts';
import type { DocxContext } from './context.ts';
import { isContents, LineReader } from './inline.ts';
import type { Story } from './line-writer.ts';
import { type ParagraphLook, readParagraphLook, readRunLook } from './looks.ts';
import { headingLevel, isPlainStyle } from './paragraph.ts';
import { ParagraphWriter } from './paragraphs.ts';
import type { ResolvedStyle } from './styles.ts';
import { isMonospaced } from './symbols.ts';
import { readTable } from './tables.ts';
import { tidy } from './tidy.ts';
import { child, plainText, valueOf, type XmlElement } from './xml.ts';

export interface Where {
  /** Such as `block 12` or `footnote 3`. Counts up when it ends in a space. */
  at: string;
  room: number;
  /** Inside a cell or a text box, where Word needs a last empty paragraph. */
  isInner?: boolean;
}

export class BlockReader {
  private readonly writer: ParagraphWriter;
  private readonly story: Story;
  /** Text of a paragraph whose end was deleted. It runs on in the next one. */
  private carried: Atom[] = [];
  private count = 0;
  /** Word needs a paragraph behind every table. An empty one is no blank line. */
  private isAfterTable = false;

  constructor(
    private readonly context: DocxContext,
    private readonly where: Where
  ) {
    this.story = { context, comments: [], fields: [], moreFields: 0 };
    this.writer = new ParagraphWriter(context);
  }

  read(element: XmlElement) {
    for (const item of element.children) this.block(item);
  }

  block(item: XmlElement) {
    const isAfterTable = this.isAfterTable;
    this.isAfterTable = item.name === 'w:tbl';
    if (isAfterTable && isGap(item)) return;
    switch (item.name) {
      case 'w:p':
        this.paragraph(item);
        break;
      case 'w:tbl':
        this.table(item);
        break;
      case 'w:sdt':
        if (isContents(item))
          this.context.report.note(
            'table-of-contents removed',
            plainText(child(item, 'w:sdtContent')),
            this.nextPlace()
          );
        else this.read(child(item, 'w:sdtContent') ?? item);
        break;
      case 'w:customXml':
      case 'w:ins':
      case 'w:moveTo':
        this.read(item);
        break;
      case 'w:del':
      case 'w:moveFrom':
        if (this.context.suggest) this.read(item);
        break;
      case 'w:altChunk':
        this.context.report.note(
          'embedded-object removed',
          { kind: 'altChunk' },
          this.nextPlace()
        );
        break;
      default:
        // Comments can begin and end between paragraphs.
        if (/^w:commentRange/.test(item.name))
          this.lineReader(
            this.context.styles.paragraph(undefined),
            {},
            ''
          ).read({
            ...item,
            children: [item],
          });
    }
  }

  finish(): JsonNode[] {
    if (this.carried.length) {
      const atoms = this.carried;
      this.carried = [];
      const style = this.context.styles.paragraph(undefined);
      this.writer.write({ at: this.where.at, style, look: {}, atoms });
    }
    return tidy(this.writer.finish(), this.where.isInner);
  }

  private nextPlace() {
    this.count++;
    return this.where.at.endsWith(' ')
      ? this.where.at + this.count
      : this.where.at;
  }

  private lineReader(style: ResolvedStyle, look: ParagraphLook, at: string) {
    return new LineReader(this.story, {
      at,
      room: this.where.room,
      style,
      isPlain: isPlainStyle(style, look),
      align:
        look.align === 'center' || look.align === 'end'
          ? look.align
          : undefined,
    });
  }

  private paragraph(element: XmlElement) {
    const { context } = this;
    const at = this.nextPlace();
    const properties = child(element, 'w:pPr');
    const styleId = valueOf(properties, 'w:pStyle');
    const named = context.styles.paragraph(styleId);
    // WPS uses the style for code for lines of a form, in the font of the text.
    const isText = named.role === 'code' && isInTextFont(element);
    const style = isText ? { ...named, role: undefined } : named;
    const look = { ...style.paragraph, ...readParagraphLook(properties) };
    // A damaged file can leave a field open, which would hide all that follows.
    if (headingLevel(style, look)) {
      this.story.fields.length = 0;
      this.story.moreFields = 0;
    }
    const reader = this.lineReader(style, look, at);
    reader.read(element);
    // The same for a command without a result: it ends with its paragraph.
    for (const field of this.story.fields) field.inResult = true;
    const { line } = reader;
    const marks = child(properties, 'w:rPr');
    const mark = child(marks, 'w:del')
      ? 'delete'
      : child(marks, 'w:ins')
        ? 'insert'
        : undefined;
    const atoms = this.carried;
    for (const atom of line.atoms) atoms.push(atom);
    this.carried = [];
    const isDropCap = child(properties, 'w:framePr')?.attributes['w:dropCap'];
    const joins =
      (mark === 'delete' && !context.suggest) ||
      (isDropCap && isDropCap !== 'none');
    if (joins && !line.boxes.length) this.carried = atoms;
    else {
      this.writer.write({ at, style, styleId, look, atoms, mark });
      for (const box of line.boxes) this.box(box, at);
    }
    this.section(properties, at);
  }

  /** The end of a section is saved in its last paragraph. */
  private section(properties: XmlElement | undefined, at: string) {
    const section = child(properties, 'w:sectPr');
    if (!section || valueOf(section, 'w:type') === 'continuous') return;
    this.context.report.note('page-break changed', 'section', at);
    this.writer.add(divider());
  }

  private table(element: XmlElement) {
    this.writer.closeCode();
    const blocks = readTable(element, {
      context: this.context,
      at: this.nextPlace(),
      room: this.where.room,
      isInner: this.where.isInner,
      readCell: (cell, at, room) =>
        this.inner(cell, { at, room: room || this.where.room, isInner: true }),
    });
    for (const block of blocks) this.writer.add(block);
  }

  /** Comments that are open around a table also mark the text in its cells. */
  private inner(element: XmlElement, where: Where): JsonNode[] {
    const reader = new BlockReader(this.context, where);
    reader.story.comments = this.story.comments;
    reader.read(element);
    return reader.finish();
  }

  private box(element: XmlElement, at: string) {
    const words = plainText(element);
    if (!words) return;
    this.context.report.note('text-box changed', words, at);
    for (const block of this.inner(element, {
      ...this.where,
      at,
      isInner: true,
    }))
      this.writer.add(block);
  }
}

/** A paragraph with nothing in it but its settings. */
const isGap = ({ name, children }: XmlElement) =>
  name === 'w:p' &&
  children.every(
    (item) =>
      item.name === 'w:pPr' &&
      !child(item, 'w:sectPr') &&
      !child(item, 'w:pBdr')
  );

/** Whether its text was given a font by hand, and not one for code. */
function isInTextFont(paragraph: XmlElement): boolean {
  const fonts = paragraph.children
    .filter((item) => item.name === 'w:r')
    .map((run) => readRunLook(child(run, 'w:rPr')).font);
  return fonts.length > 0 && fonts.every((font) => font && !isMonospaced(font));
}
