import { describe, expect, test } from 'bun:test';
import { fromQuill, type QuillOp } from '../src/migrate.ts';
import { outline } from './migrate-helpers.ts';

const convert = (...ops: QuillOp[]) => fromQuill({ ops });
const features = (result: ReturnType<typeof fromQuill>) =>
  result.notes.map((note) => note.result + ' ' + note.feature);

describe('text', () => {
  test('keeps combined formats, colors, fonts and sizes', () => {
    const { state, notes } = convert({
      insert: '合并样式\n',
      attributes: {
        bold: true,
        italic: true,
        underline: true,
        strike: true,
        script: 'super',
        color: '#e60000',
        font: 'serif',
        size: 'large',
      },
    });
    expect(state.root.children[0]).toMatchObject({
      children: [
        {
          format: 1 | 2 | 4 | 8 | 64,
          style:
            'color: #e60000; font-size: 1.5em; font-family: var(--font-serif, serif);',
        },
      ],
    });
    expect(notes).toEqual([]);
  });

  test('default black and white follow the theme, and marked text stays readable', () => {
    const { state, notes } = convert(
      { insert: 'a', attributes: { color: 'black', background: '#ffffff' } },
      { insert: 'b', attributes: { background: '#ffff00' } },
      { insert: 'c', attributes: { background: '#000066' } },
      { insert: 'd', attributes: { background: 'khaki' } },
      { insert: '\n' }
    );
    const styles = JSON.stringify(state).match(/"style":"[^"]*"/g);
    expect(styles).toEqual([
      '"style":""',
      '"style":"color: black; background-color: #ffff00;"',
      '"style":"color: white; background-color: #000066;"',
      '"style":"color: black; background-color: khaki;"',
    ]);
    expect(notes).toHaveLength(2);
  });
});

describe('unsafe values', () => {
  test('drops values that are not a color, size or font', () => {
    const attack = 'red; background-image: url(https://example.com/x)';
    const result = convert({
      insert: 'x\n',
      attributes: { color: attack, size: attack, font: attack },
    });
    expect(JSON.stringify(result.state)).not.toContain('example.com');
    expect(features(result)).toEqual([
      'removed color',
      'removed font-size',
      'removed font',
    ]);
  });

  test('joins one link, completes a bare domain and drops an unsafe one', () => {
    const result = convert(
      { insert: 'one ', attributes: { link: 'https://a.example' } },
      { insert: 'link', attributes: { link: 'https://a.example', bold: true } },
      { insert: ' ' },
      { insert: 'bare', attributes: { link: 'example.com/a' } },
      { insert: ' ' },
      { insert: 'bad', attributes: { link: 'javascript:alert(1)' } },
      { insert: ' ' },
      { insert: 'relative', attributes: { link: 'files/a' } },
      { insert: '\n' }
    );
    expect(outline(result.state)).toBe(
      'p{[one link](https://a.example) [bare](https://example.com/a) bad relative}'
    );
    expect(features(result)).toEqual([
      'changed link',
      'removed link',
      'removed link',
    ]);
  });
});
