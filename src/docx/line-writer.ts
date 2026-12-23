import { divider, equation } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import type { Atom, Change, TextAtom } from './atoms.ts';
import type { DocxContext } from './context.ts';
import type { Drawn } from './drawings.ts';
import type { Field } from './fields.ts';
import type { PictureLook } from './images.ts';
import { toLatex } from './math.ts';
import type { ResolvedStyle } from './styles.ts';
import { isSymbolFont, symbolOf } from './symbols.ts';
import { child, childrenOf, plainText, type XmlElement } from './xml.ts';

/** One flow of text, such as the document or a footnote. */
export interface Story {
  context: DocxContext;
  /** Comments and fields can start in one paragraph and end in another. */
  comments: string[];
  fields: Field[];
  /** Fields inside too many others. Only their end is waited for. */
  moreFields: number;
}

export interface LinePlace {
  at: string;
  room: number;
  style: ResolvedStyle;
  isPlain: boolean;
  align?: PictureLook['align'];
}

export interface Around {
  url?: string;
  change?: Change;
}

/** What a run looks like, worked out once for all its parts. */
export type Look = Pick<TextAtom, 'marks' | 'style'> & {
  hidden: boolean;
  symbolFont?: string;
};

/** Collects what stands in a line, with the marks and links around it. */
export class LineWriter {
  readonly atoms: Atom[] = [];
  readonly boxes: XmlElement[] = [];

  constructor(
    private readonly story: Story,
    private readonly place: LinePlace
  ) {}

  private latex(math: XmlElement): string {
    const { latex, unknown } = toLatex(math);
    for (const name of unknown)
      this.story.context.report.note(
        'formula changed',
        { name },
        this.place.at
      );
    return latex;
  }

  formula(math: XmlElement, around: Around) {
    this.push(equation(this.latex(math), true), around, {
      marks: [],
      style: '',
      hidden: false,
    });
  }

  private hide(value: string | JsonNode) {
    if (typeof value === 'string' && value.trim())
      this.story.context.report.note(
        'hidden-text removed',
        value,
        this.place.at
      );
  }

  push(value: string | JsonNode, around: Around, look: Look) {
    if (!value) return;
    const { fields, comments, context } = this.story;
    if (fields.some(({ inResult }) => !inResult)) {
      this.hide(value);
      return;
    }
    const contents = fields.find(({ isContents }) => isContents);
    if (contents) {
      const { command } = contents;
      context.report.note(
        'table-of-contents removed',
        command.trim(),
        this.place.at
      );
      return;
    }
    if (look.hidden) {
      this.hide(value);
      return;
    }
    const url = around.url ?? fields.findLast((field) => field.url)?.url;
    this.atoms.push({
      kind: 'text',
      value,
      marks: look.marks,
      style: look.style,
      comments: [...comments],
      ...(url ? { url } : {}),
      ...(around.change ? { change: around.change } : {}),
    });
  }

  lineEnd(type: string | undefined, look: Look, around: Around) {
    if (type === 'page') {
      const { report } = this.story.context;
      report.note('page-break changed', 'page', this.place.at);
      this.atoms.push({
        kind: 'block',
        node: divider(),
      });
    } else if (type !== 'column') this.push('\n', around, look);
  }

  draw({ blocks, boxes }: Drawn) {
    for (const node of blocks) this.atoms.push({ kind: 'block', node });
    this.boxes.push(...boxes);
  }

  notation(item: XmlElement, around: Around) {
    const { context } = this.story;
    const kind = item.name === 'w:endnoteReference' ? 'endnote' : 'footnote';
    const number = context.notations.refer(kind, item.attributes['w:id']);
    if (!number) return;
    context.report.note('footnote changed', kind, this.place.at);
    this.push(`[${number}]`, around, {
      marks: ['superscript'],
      style: '',
      hidden: false,
    });
  }

  /** Letters in a symbol font are saved as private characters. */
  private symbols(words: string, font: string | undefined): string {
    if (!font || !/[\uf000-\uf0ff]/.test(words)) return words;
    return Array.from(words, (letter) =>
      /[\uf000-\uf0ff]/.test(letter)
        ? this.symbolText(font, letter.charCodeAt(0))
        : letter
    ).join('');
  }

  private symbolText(font: string, code: number): string {
    const known = symbolOf(font, code);
    if (known) return known;
    this.story.context.report.note(
      'symbol changed',
      { font, code: (code & 0xff).toString(16) },
      this.place.at
    );
    // Other fonts keep ordinary characters at their usual place.
    return !isSymbolFont(font) && code < 0xe000
      ? String.fromCodePoint(code)
      : '□';
  }

  symbol(font: string, code: number, around: Around, look: Look) {
    if (code > 0 && code <= 0xffff)
      this.push(this.symbolText(font, code), around, look);
  }

  /** Reading aids stand behind the word, as they do in plain text. */
  ruby(item: XmlElement, look: Look, around: Around) {
    const base = plainText(child(item, 'w:rubyBase'));
    const reading = plainText(child(item, 'w:rt'));
    if (!base) return;
    const at = this.place.at;
    this.story.context.report.add(
      'text-format removed',
      { ruby: base, reading },
      at
    );
    this.push(reading ? `${base}（${reading}）` : base, around, look);
  }

  /** Words as they are saved. Spaces at the ends only count when it says so. */
  words({ attributes, text }: XmlElement, around: Around, look: Look) {
    const words = attributes['xml:space'] === 'preserve' ? text : text.trim();
    this.push(this.symbols(words, look.symbolFont), around, look);
  }

  /** Formulas on a line of their own. */
  formulas(item: XmlElement) {
    for (const math of childrenOf(item, 'm:oMath'))
      this.atoms.push({
        kind: 'block',
        node: equation(this.latex(math), false),
      });
  }
}
