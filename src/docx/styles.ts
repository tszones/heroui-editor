import {
  type ParagraphLook,
  type RunLook,
  readParagraphLook,
  readRunLook,
} from './looks.ts';
import { child, childrenOf, valueOf, type XmlElement } from './xml.ts';

interface Style {
  id: string;
  name: string;
  type: string;
  basedOn?: string;
  run: RunLook;
  paragraph: ParagraphLook;
  element: XmlElement;
}

/** What the name of a style says about the text. Built-in names are English. */
export type StyleRole =
  | 'title'
  | 'subtitle'
  | 'quote'
  | 'code'
  | 'caption'
  | 'contents'
  | 'list'
  | 'note';

const roles: [RegExp, StyleRole][] = [
  [/^title$/, 'title'],
  [/^subtitle$/, 'subtitle'],
  [/^(?:intense )?quote$|^quotations$|^block ?(?:text|quotation)$/, 'quote'],
  [
    /^(?:source ?code|code(?: ?block)?|html preformatted|preformatted text|html code|verbatim|代码块?)$/,
    'code',
  ],
  [/^(?:caption|image caption|table caption|figure|题注)$/, 'caption'],
  [/^(?:toc \d|contents \d|toc heading|contents heading)$/, 'contents'],
  [/^(?:list paragraph|list continue(?: \d)?|列出段落\d*)$/, 'list'],
  [/^(?:footnote|endnote) text$|^(?:footnote|endnote)$/, 'note'],
];

export interface ResolvedStyle {
  name: string;
  run: RunLook;
  paragraph: ParagraphLook;
  role?: StyleRole;
  /** 1 to 9 for the built-in heading styles. */
  heading?: number;
}

/** Word itself stops at eleven. */
const maxChain = 50;

export class Styles {
  private readonly styles = new Map<string, Style>();
  private readonly resolved = new Map<string, ResolvedStyle>();
  private readonly tables = new Map<string, ReadonlySet<string>>();
  private readonly defaults: ResolvedStyle;
  private defaultParagraph = '';

  constructor(root: XmlElement | undefined) {
    const defaults = child(root, 'w:docDefaults');
    this.defaults = {
      name: '',
      run: readRunLook(child(child(defaults, 'w:rPrDefault'), 'w:rPr')),
      paragraph: readParagraphLook(
        child(child(defaults, 'w:pPrDefault'), 'w:pPr')
      ),
    };
    for (const element of childrenOf(root, 'w:style')) {
      const { attributes } = element;
      const id = attributes['w:styleId'];
      if (!id) continue;
      const type = attributes['w:type'] ?? 'paragraph';
      this.styles.set(id, {
        id,
        type,
        name: (valueOf(element, 'w:name') ?? id).toLowerCase(),
        basedOn: valueOf(element, 'w:basedOn'),
        run: readRunLook(child(element, 'w:rPr')),
        paragraph: readParagraphLook(child(element, 'w:pPr')),
        element,
      });
      if (
        type === 'paragraph' &&
        /^(?:1|true|on)$/.test(attributes['w:default'] ?? '')
      )
        this.defaultParagraph = id;
    }
  }

  /** The style with everything it takes over from the styles below it. */
  paragraph(id: string | undefined): ResolvedStyle {
    const known = id && this.styles.has(id) ? id : this.defaultParagraph;
    return this.resolve(known, this.defaults);
  }

  /** Only what the character style itself says. */
  character(id: string | undefined): ResolvedStyle {
    return this.resolve(id ?? '', { name: '', run: {}, paragraph: {} });
  }

  /** The parts of a table its style draws in another way, like `firstRow`. */
  tableParts(id = ''): ReadonlySet<string> {
    const known = this.tables.get(id);
    if (known) return known;
    const parts = new Set(
      this.chain(id).flatMap(({ element }) =>
        childrenOf(element, 'w:tblStylePr')
          .filter(({ children }) => children.some((it) => it.children.length))
          .map(({ attributes }) => attributes['w:type'] ?? '')
      )
    );
    this.tables.set(id, parts);
    return parts;
  }

  private chain(id: string): Style[] {
    const chain: Style[] = [];
    let style = this.styles.get(id);
    while (style && chain.length < maxChain && !chain.includes(style)) {
      chain.unshift(style);
      style = this.styles.get(style.basedOn ?? '');
    }
    return chain;
  }

  private resolve(id: string, base: ResolvedStyle): ResolvedStyle {
    const known = this.resolved.get(id);
    if (known) return known;
    const chain = this.chain(id);
    const result: ResolvedStyle = {
      name: chain.at(-1)?.name ?? '',
      run: Object.assign({}, base.run, ...chain.map(({ run }) => run)),
      paragraph: Object.assign(
        {},
        base.paragraph,
        ...chain.map(({ paragraph }) => paragraph)
      ),
    };
    // A style of your own that builds on "Quote" is a quote too.
    for (const { name } of chain) {
      const role = roles.find(([pattern]) => pattern.test(name))?.[1];
      if (role) result.role = role;
      const heading = /^heading (\d)$/.exec(name)?.[1];
      if (heading) result.heading = Number(heading);
    }
    this.resolved.set(id, result);
    return result;
  }
}
