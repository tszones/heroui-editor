import type { Change } from './atoms.ts';
import { readDrawing, readOldDrawing } from './drawings.ts';
import { linkOfField } from './fields.ts';
import {
  type Around,
  type LinePlace,
  LineWriter,
  type Look,
  type Story,
} from './line-writer.ts';
import { lookOf } from './look.ts';
import { readRunLook } from './looks.ts';
import { isSymbolFont } from './symbols.ts';
import { child, find, flagOf, valueOf, type XmlElement } from './xml.ts';

const maxComments = 30;
const maxFields = 50;

/** Reads the runs of a paragraph, and everything Word wraps around them. */
export class LineReader {
  readonly line: LineWriter;

  constructor(
    private readonly story: Story,
    private readonly place: LinePlace
  ) {
    this.line = new LineWriter(story, place);
  }

  read(element: XmlElement, around: Around = {}) {
    const { context, comments } = this.story;
    for (const item of element.children) {
      const { name, attributes } = item;
      switch (name) {
        case 'w:r':
          this.run(item, around);
          break;
        case 'w:hyperlink':
          this.read(item, { ...around, url: this.linkOf(item) });
          break;
        case 'w:ins':
        case 'w:moveTo':
          this.changed(item, 'insert', around);
          break;
        case 'w:del':
        case 'w:moveFrom':
          this.changed(item, 'delete', around);
          break;
        case 'w:commentRangeStart': {
          const id = attributes['w:id'] ?? '';
          // More at one place than anybody can read. The rest gets a note.
          if (comments.length < maxComments && context.comments.has(id))
            comments.push(id);
          break;
        }
        case 'w:commentRangeEnd': {
          const at = comments.indexOf(attributes['w:id'] ?? '');
          if (at >= 0) comments.splice(at, 1);
          break;
        }
        case 'w:sdt':
          this.control(item, around);
          break;
        case 'w:fldSimple':
          this.read(item, {
            ...around,
            url: linkOfField(attributes['w:instr'] ?? '') ?? around.url,
          });
          break;
        case 'm:oMath':
          this.line.formula(item, around);
          break;
        case 'm:oMathPara':
          this.line.formulas(item);
          break;
        case 'w:pPr':
        case 'w:sdtPr':
          break;
        default:
          this.read(item, around);
      }
    }
  }

  private linkOf({ attributes }: XmlElement): string | undefined {
    const relation = this.story.context.relations.get(attributes['r:id'] ?? '');
    const url = relation?.external ? relation.target : '';
    const part = attributes['w:anchor'];
    return url + (part && !url.includes('#') ? '#' + part : '') || undefined;
  }

  private changed(item: XmlElement, kind: Change['kind'], around: Around) {
    const { context } = this.story;
    const author = item.attributes['w:author'] ?? '';
    context.report.note('revision changed', { author }, this.place.at);
    if (context.suggest)
      this.read(item, { ...around, change: { kind, author } });
    else if (kind === 'insert') this.read(item, around);
  }

  private control(item: XmlElement, around: Around) {
    const box = child(child(item, 'w:sdtPr'), 'w14:checkbox');
    if (!box) {
      this.read(item, around);
      return;
    }
    const state = child(box, 'w14:checked')?.attributes['w14:val'];
    this.line.atoms.push({
      kind: 'check',
      checked: /^(?:1|true)$/.test(state ?? ''),
    });
  }

  private lookOf(run: XmlElement, around: Around): Look {
    const { context, fields } = this.story;
    const properties = child(run, 'w:rPr');
    const direct = readRunLook(properties);
    const character = context.styles.character(valueOf(properties, 'w:rStyle'));
    return {
      ...lookOf(
        direct,
        character,
        {
          ...this.place,
          isLink: Boolean(around.url ?? fields.find((field) => field.url)),
        },
        context
      ),
      symbolFont: isSymbolFont(direct.font) ? direct.font : undefined,
    };
  }

  private run(run: XmlElement, around: Around) {
    const look = this.lookOf(run, around);
    for (const item of run.children) this.part(item, look, around);
  }

  private part(item: XmlElement, look: Look, around: Around) {
    const { name, attributes, text } = item;
    switch (name) {
      case 'w:t':
      case 'w:delText':
        this.line.words(item, around, look);
        break;
      case 'w:tab':
      case 'w:ptab':
        this.line.push('\t', around, look);
        break;
      case 'w:br':
        this.line.lineEnd(attributes['w:type'], look, around);
        break;
      case 'w:cr':
        this.line.push('\n', around, look);
        break;
      case 'w:noBreakHyphen':
        this.line.push('\u2011', around, look);
        break;
      case 'w:softHyphen':
        this.line.push('\u00ad', around, look);
        break;
      case 'w:sym':
        this.line.symbol(
          attributes['w:font'] ?? '',
          Number.parseInt(attributes['w:char'] ?? '', 16),
          around,
          look
        );
        break;
      case 'w:fldChar':
        this.field(item);
        break;
      case 'w:instrText': {
        const field = this.story.fields.at(-1);
        if (field && !field.inResult) field.command += text;
        break;
      }
      case 'w:footnoteReference':
      case 'w:endnoteReference':
        this.line.notation(item, around);
        break;
      case 'w:drawing':
        this.line.draw(readDrawing(item, this.story.context, this.place));
        break;
      case 'w:pict':
      case 'w:object':
        this.line.draw(readOldDrawing(item, this.story.context, this.place));
        break;
      case 'w:ruby':
        this.line.ruby(item, look, around);
        break;
      default:
    }
  }

  private field(item: XmlElement) {
    const type = item.attributes['w:fldCharType'];
    const { fields } = this.story;
    const field = fields.at(-1);
    if (type === 'begin') {
      const box = child(child(item, 'w:ffData'), 'w:checkBox');
      if (box)
        this.line.atoms.push({
          kind: 'check',
          checked:
            flagOf(box, 'w:checked') ?? flagOf(box, 'w:default') ?? false,
        });
      if (fields.length < maxFields)
        fields.push({ command: '', inResult: false });
      else this.story.moreFields++;
    } else if (this.story.moreFields) {
      if (type === 'end') this.story.moreFields--;
    } else if (type === 'separate' && field) {
      field.inResult = true;
      field.url = linkOfField(field.command);
      field.isContents = /^\s*TOC\b/i.test(field.command);
    } else if (type === 'end') fields.pop();
  }
}

/** The contents list Word makes from the headings. */
export const isContents = (control: XmlElement) =>
  /table of contents/i.test(
    valueOf(
      find(child(control, 'w:sdtPr'), 'w:docPartObj'),
      'w:docPartGallery'
    ) ?? ''
  );
