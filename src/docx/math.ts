import {
  accents,
  base,
  escapeText,
  fence,
  functions,
  group,
  groups,
  operators,
  script,
} from './math-names.ts';
import { mathWords } from './math-symbols.ts';
import {
  child,
  childrenOf,
  flagOf,
  plainText,
  type XmlElement,
} from './xml.ts';

const m = (element: XmlElement | undefined, name: string) =>
  child(element, name)?.attributes['m:val'];

/** On when it is there, unless it says otherwise. */
const isOn = (element: XmlElement | undefined, name: string) => {
  const found = child(element, name);
  return (
    Boolean(found) &&
    !/^(?:0|off|false)$/.test(found?.attributes['m:val'] ?? '')
  );
};

class LatexWriter {
  readonly unknown = new Set<string>();

  all(element: XmlElement | undefined): string {
    if (!element) return '';
    return element.children.map((item) => this.write(item)).join('');
  }

  private part(element: XmlElement, name: string) {
    return this.all(child(element, name)).trim();
  }

  private write(item: XmlElement): string {
    const part = (name: string) => this.part(item, name);
    switch (item.name) {
      case 'm:r':
        return this.run(item);
      case 'm:f':
        return this.fraction(item);
      case 'm:sSup':
        return `${base(part('m:e'))}${script('^', part('m:sup'))}`;
      case 'm:sSub':
        return `${base(part('m:e'))}${script('_', part('m:sub'))}`;
      case 'm:sSubSup':
        return `${base(part('m:e'))}${script('_', part('m:sub'))}${script('^', part('m:sup'))}`;
      case 'm:sPre':
        return `{}${script('_', part('m:sub'))}${script('^', part('m:sup'))}${base(part('m:e'))}`;
      case 'm:rad': {
        const degree = part('m:deg');
        const hidden = isOn(child(item, 'm:radPr'), 'm:degHide');
        return `\\sqrt${degree && !hidden ? `[${degree}]` : ''}${group(part('m:e'))}`;
      }
      case 'm:nary':
        return this.operator(item);
      case 'm:d':
        return this.brackets(item);
      case 'm:m':
        return this.matrix(item);
      case 'm:eqArr':
        return `\\begin{aligned}${childrenOf(item, 'm:e')
          .map((row) => this.all(row).trim())
          .join(' \\\\ ')}\\end{aligned}`;
      case 'm:func':
        return `${this.functionName(child(item, 'm:fName'))}${group(part('m:e'))}`;
      default:
        return this.decoration(item, part);
    }
  }

  private decoration(item: XmlElement, part: (name: string) => string): string {
    const inner = () => group(part('m:e'));
    switch (item.name) {
      case 'm:limLow': {
        const words = plainText(child(item, 'm:e')).trim();
        return functions.has(words)
          ? `\\${words}${script('_', part('m:lim'))}`
          : `\\underset${group(part('m:lim'))}${inner()}`;
      }
      case 'm:limUpp':
        return `\\overset${group(part('m:lim'))}${inner()}`;
      case 'm:acc': {
        const accent = m(child(item, 'm:accPr'), 'm:chr') ?? '\u0302';
        const name = accents[accent];
        if (!name) this.unknown.add(accent);
        return name ? `\\${name}${inner()}` : inner();
      }
      case 'm:bar':
        return `\\${m(child(item, 'm:barPr'), 'm:pos') === 'top' ? 'overline' : 'underline'}${inner()}`;
      case 'm:groupChr': {
        const letter = m(child(item, 'm:groupChrPr'), 'm:chr') ?? '⏟';
        const name = groups[letter];
        if (!name) this.unknown.add(letter);
        return name ? `\\${name}${inner()}` : inner();
      }
      case 'm:borderBox':
        return `\\boxed${inner()}`;
      case 'm:phant':
        return `\\phantom${inner()}`;
      case 'm:box':
        return part('m:e');
      default:
        // Settings, and text around formulas such as tracked changes.
        if (/^m:.*Pr$|^w:(?:rPr|del)$/.test(item.name)) return '';
        if (/^m:/.test(item.name) && !/^m:(?:e|oMath)$/.test(item.name))
          this.unknown.add(item.name.slice(2));
        return this.all(item);
    }
  }

  private run(item: XmlElement): string {
    const properties = child(item, 'm:rPr');
    const words = childrenOf(item, 'm:t')
      .map(({ text }) => text)
      .join('');
    if (isOn(properties, 'm:nor'))
      return words
        ? `\\text{${words.replace(/[\\{}$%#&_^~]/g, escapeText)}}`
        : '';
    const style = m(properties, 'm:sty');
    if (functions.has(words.trim())) return `\\${words.trim()} `;
    if (style === 'p' && /^[a-z]{2,}$/i.test(words))
      return `\\mathrm{${words}}`;
    const latex = mathWords(words);
    const bold =
      style === 'b' || style === 'bi' || flagOf(child(item, 'w:rPr'), 'w:b');
    if (bold && latex.trim())
      return `\\${style === 'b' ? 'mathbf' : 'boldsymbol'}${group(latex)}`;
    return latex;
  }

  private fraction(item: XmlElement): string {
    const top = this.part(item, 'm:num');
    const bottom = this.part(item, 'm:den');
    const type = m(child(item, 'm:fPr'), 'm:type');
    if (type === 'noBar')
      return `\\genfrac{}{}{0pt}{}${group(top)}${group(bottom)}`;
    if (type === 'lin') return `${base(top)}/${base(bottom)}`;
    return `\\frac${group(top)}${group(bottom)}`;
  }

  private operator(item: XmlElement): string {
    const properties = child(item, 'm:naryPr');
    const letter = m(properties, 'm:chr') ?? '∫';
    const name = operators[letter];
    if (!name) this.unknown.add(letter);
    const limits = m(properties, 'm:limLoc');
    const isIntegral = /int$/.test(name ?? '');
    const place =
      limits === 'undOvr' && isIntegral
        ? '\\limits'
        : limits === 'subSup' && !isIntegral
          ? '\\nolimits'
          : '';
    const below = this.part(item, 'm:sub');
    const above = this.part(item, 'm:sup');
    return `${name ? `\\${name}` : letter}${place}${below ? `${script('_', below)}` : ''}${above ? `${script('^', above)}` : ''} ${this.part(item, 'm:e')} `;
  }

  private brackets(item: XmlElement): string {
    const properties = child(item, 'm:dPr');
    const open = m(properties, 'm:begChr');
    const close = m(properties, 'm:endChr');
    const parts = childrenOf(item, 'm:e').map((part) => this.all(part).trim());
    const separator = m(properties, 'm:sepChr') ?? '|';
    const inside = parts.join(` ${fence('middle', separator, this.unknown)} `);
    const only = childrenOf(item, 'm:e')[0]?.children.filter(
      ({ name }) => name !== 'm:ctrlPr'
    );
    const [stack] = only ?? [];
    if (
      only?.length === 1 &&
      stack.name === 'm:f' &&
      m(child(stack, 'm:fPr'), 'm:type') === 'noBar' &&
      (open ?? '(') === '(' &&
      (close ?? ')') === ')'
    )
      return `\\binom${group(this.part(stack, 'm:num'))}${group(this.part(stack, 'm:den'))}`;
    // Cases: a brace on the left and rows of equations.
    if (
      open === '{' &&
      !close &&
      only?.length === 1 &&
      only[0].name === 'm:eqArr'
    )
      return inside.replace(/\{aligned\}/g, '{cases}');
    return `${fence('left', open ?? '(', this.unknown)}${inside}${fence('right', close ?? ')', this.unknown)}`;
  }

  private matrix(item: XmlElement): string {
    const rows = childrenOf(item, 'm:mr').map((row) =>
      childrenOf(row, 'm:e')
        .map((cell) => this.all(cell).trim())
        .join(' & ')
    );
    return `\\begin{matrix}${rows.join(' \\\\ ')}\\end{matrix}`;
  }

  /** The name of a function is a word, not letters that are multiplied. */
  private functionName(name: XmlElement | undefined): string {
    const words = plainText(name).trim();
    const isWord = name?.children.every((item) =>
      /^m:(?:r|ctrlPr)$/.test(item.name)
    );
    if (isWord && /^[a-z]{2,}$/i.test(words))
      return functions.has(words) ? `\\${words} ` : `\\operatorname{${words}}`;
    return this.all(name).trim() + ' ';
  }
}

/** A Word formula as LaTeX, and the parts LaTeX has no word for. */
export function toLatex(formula: XmlElement): {
  latex: string;
  unknown: string[];
} {
  const writer = new LatexWriter();
  const latex = writer.all(formula).replace(/ {2,}/g, ' ').trim();
  return { latex, unknown: [...writer.unknown] };
}
