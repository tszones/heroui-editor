import { childrenOf, type XmlElement } from './xml.ts';

/** A footnote or an endnote, waiting to be written at the end. */
export interface Notation {
  number: number;
  kind: 'footnote' | 'endnote';
  element: XmlElement;
}

/** Numbers notes in the order the text refers to them. */
export class Notations {
  readonly list: Notation[] = [];
  private readonly sources: Record<Notation['kind'], Map<string, XmlElement>>;
  private readonly numbers = new Map<string, number>();

  constructor(
    footnotes: XmlElement | undefined,
    endnotes: XmlElement | undefined
  ) {
    const read = (root: XmlElement | undefined, name: string) =>
      new Map(
        childrenOf(root, name)
          // The lines Word draws above notes are stored as notes too.
          .filter(
            ({ attributes }) => (attributes['w:type'] ?? 'normal') === 'normal'
          )
          .map((element) => [element.attributes['w:id'] ?? '', element])
      );
    this.sources = {
      footnote: read(footnotes, 'w:footnote'),
      endnote: read(endnotes, 'w:endnote'),
    };
  }

  refer(kind: Notation['kind'], id: string | undefined): number | null {
    const element = this.sources[kind].get(id ?? '');
    if (!element) return null;
    const key = `${kind} ${id}`;
    const known = this.numbers.get(key);
    if (known) return known;
    const number = this.list.length + 1;
    this.numbers.set(key, number);
    this.list.push({ number, kind, element });
    return number;
  }
}
