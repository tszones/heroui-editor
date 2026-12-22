import { describe, expect, test } from 'bun:test';
import { code, documentOf, hr, p } from '../site/reader/json-blocks.ts';
import { renderDocumentHtml } from '../src/reader.tsx';

const html = (...blocks: Parameters<typeof documentOf>) =>
  renderDocumentHtml(documentOf(...blocks));
const named = (caption: string) => ({ $: { caption, blockStyle: 'unknown' } });
const callout = (fields: object) => ({
  type: 'callout',
  version: 1,
  children: [p('First'), p('Second')],
  ...fields,
});

describe('blocks with styles, in the reader', () => {
  test('a callout keeps its tone, icon, title and blocks', () => {
    const shown = html(callout({ tone: 'warning', ...named('Careful') }));
    expect(shown).toContain('data-callout="warning"');
    expect(shown).toContain('role="note"');
    expect(shown).toContain('Careful');
    expect(shown.match(/<svg/g)).toHaveLength(1);
    expect(shown.match(/<p[ >]/g)).toHaveLength(2);
  });

  test('a callout from elsewhere falls back, and its icon can be off', () => {
    const shown = html(callout({ tone: 'purple', icon: 'none' }));
    expect(shown).toContain('data-callout="info"');
    expect(shown).not.toContain('<svg');
  });

  test('every part of a code group is shown with its name', () => {
    const group = {
      type: 'code-group',
      version: 1,
      children: [
        { ...code('bash', 'bun add x'), ...named('Bun') },
        { ...code('bash', 'npm i x'), ...named('npm') },
      ],
    };
    const shown = html(group);
    for (const text of ['Bun', 'bun add x', 'npm', 'npm i x'])
      expect(shown).toContain(text);
  });

  test('the title of any other block is not lost', () => {
    const cell = { type: 'tablecell', version: 1, children: [p('Cell')] };
    const row = { type: 'tablerow', version: 1, children: [cell] };
    const table = { type: 'table', version: 1, children: [row] };
    expect(html({ ...table, ...named('Budget') })).toContain(
      '<caption>Budget</caption>'
    );
    expect(html({ ...hr(), ...named('Part two') })).toContain('Part two');
  });
});
