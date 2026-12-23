import type { ReactNode } from 'react';
import type { FootnoteLook } from './footnote-look.ts';
import type { ReaderNode } from './reader-json.ts';
import type { ReaderScope, Render } from './reader-scope.ts';

/** One reference in a saved document, numbered where it stands. */
export interface SavedFootnote {
  node: ReaderNode;
  number: number;
  note: string;
}

/** Every footnote in a saved document, in reading order. */
export function savedFootnotes(nodes: readonly ReaderNode[]): SavedFootnote[] {
  const found: SavedFootnote[] = [];
  const visit = (list: readonly ReaderNode[]) => {
    for (const node of list) {
      if (node.type === 'footnote')
        found.push({
          node,
          number: found.length + 1,
          note: typeof node.note === 'string' ? node.note : '',
        });
      else if (node.children) visit(node.children);
    }
  };
  visit(nodes);
  return found;
}

export const renderFootnote: Render = ({ node, scope }) => {
  const number = scope.footnoteNumbers.get(node) ?? 1;
  const note = typeof node.note === 'string' ? node.note : '';
  const prefix = scope.options.idPrefix ?? '';
  const copy = scope.messages.footnote;
  const shown = note.trim();
  return (
    <sup className="footnote-ref" data-footnote={number}>
      <a
        id={`${prefix}fnref-${number}`}
        href={`#${prefix}fn-${number}`}
        aria-label={copy.ref.replace('{number}', String(number))}
        data-note={shown || undefined}
      >
        {number}
      </a>
    </sup>
  );
};

export function FootnoteSection({
  entries,
  look,
  prefix,
  label,
  back,
}: {
  entries: readonly SavedFootnote[];
  look: FootnoteLook;
  prefix: string;
  label: string;
  back: string;
}): ReactNode {
  if (entries.length === 0) return null;
  return (
    <section
      className="footnote-section"
      data-footnotes={look}
      aria-label={label}
    >
      <ol className="footnote-list">
        {entries.map(({ number, note }) => (
          <li
            key={number}
            id={`${prefix}fn-${number}`}
            className="footnote-item"
          >
            <span className="footnote-number">{number}</span>
            <span className="footnote-text">{note}</span>
            <a
              className="footnote-back"
              href={`#${prefix}fnref-${number}`}
              aria-label={back.replace('{number}', String(number))}
            >
              ↩
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
