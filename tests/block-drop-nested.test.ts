import { describe, expect, test } from 'bun:test';
import { editorWith } from './block-doc.ts';
import { aim, drop } from './block-layout.ts';

const list = `
  A
  - One
    - Deep
  - Two
  B`;

describe('lists', () => {
  test('moving an item sideways picks its level', () => {
    const three = '- One\n- Two\n- Three';
    drop(three, ['Three'], 'Two', { y: 0.2 }, '- One\n- Three\n- Two');
    drop(
      three,
      ['Three'],
      'Two',
      { y: 0.2, edge: 22 },
      '- One\n  - Three\n- Two'
    );
    drop(
      three,
      ['Two'],
      'Two',
      { y: 0.5, edge: 22 },
      '- One\n  - Two\n- Three'
    );
    drop(
      '- One\n  - Two\n- Three',
      ['Two'],
      'Two',
      { y: 0.5, edge: -20 },
      three
    );
  });

  test('an item takes along what is nested under it', () => {
    drop(list, ['One'], 'Two', { y: 0.8 }, 'A\n- Two\n- One\n  - Deep\nB');
    drop(list, ['One'], 'B', { y: 0.8 }, 'A\n- Two\nB\n- One\n  - Deep');
    const editor = editorWith(list);
    expect(aim(editor, ['One'], 'Deep', { y: 0.5 })).toBeNull();
  });

  test('a paragraph between items becomes one of them', () => {
    drop(list, ['B'], 'Two', { y: 0.2 }, 'A\n- One\n  - Deep\n- B\n- Two');
    drop(list, ['B'], 'Deep', { y: 0.2 }, 'A\n- One\n  - B\n  - Deep\n- Two');
    drop(list, ['B'], 'One', { y: 0.2 }, 'A\nB\n- One\n  - Deep\n- Two');
    drop(list, ['A'], 'Two', { y: 0.8 }, '- One\n  - Deep\n- Two\nA\nB');
  });

  test('other blocks split the list', () => {
    drop(
      `
      # Title
      1. One
      2. Two`,
      ['Title'],
      'Two',
      { y: 0.2 },
      `
      1. One
      # Title
      2. Two`
    );
  });
});

const sections = `
  A
  <toggle> Title
    Inside
  > Quote
  B`;

describe('sections and quotes', () => {
  test('a block goes into an open section, before or after it', () => {
    const into = (first: string, second: string) =>
      `<toggle> Title\n  ${first}\n  ${second}\n> Quote\nB`;
    drop(sections, ['A'], 'Inside', { y: 0.2 }, into('A', 'Inside'));
    drop(sections, ['A'], 'Inside', { y: 0.8 }, into('Inside', 'A'));
    drop(sections, ['A'], '<toggle>', { y: 0.35 }, into('A', 'Inside'));
    drop(
      sections,
      ['B'],
      '<toggle>',
      { y: 0.05 },
      'A\nB\n<toggle> Title\n  Inside\n> Quote'
    );
    drop(
      sections,
      ['A'],
      '<toggle>',
      { y: 0.99 },
      '<toggle> Title\n  Inside\nA\n> Quote\nB'
    );
  });

  test('the last block of a section leaves an empty line behind', () => {
    drop(
      sections,
      ['Inside'],
      'A',
      { y: 0.2 },
      'Inside\nA\n<toggle> Title\n  _\n> Quote\nB'
    );
    drop(
      'A\n<toggle> Title\n  _\nB',
      ['A'],
      '',
      { y: 0.5 },
      '<toggle> Title\n  A\nB'
    );
  });
});

const callout = `
  A
  <callout>
    Note
  B`;

describe('callouts', () => {
  test('blocks go in, before or after what is there', () => {
    drop(callout, ['A'], 'Note', { y: 0.2 }, '<callout>\n  A\n  Note\nB');
    drop(callout, ['B'], 'Note', { y: 0.8 }, 'A\n<callout>\n  Note\n  B');
  });

  test('and out again, and the last one takes the callout along', () => {
    drop(callout, ['Note'], 'B', { y: 0.8 }, 'A\nB\nNote');
    drop(callout, ['Note'], 'A', { y: 0.2 }, 'Note\nA\nB');
    const two = '<callout>\n  Note\n  More\nB';
    drop(two, ['Note'], 'B', { y: 0.8 }, '<callout>\n  More\nB\nNote');
  });

  test('a whole one moves with its text', () => {
    drop(callout, ['<callout>'], 'A', { y: 0.2 }, '<callout>\n  Note\nA\nB');
  });
});

describe('quotes and columns around', () => {
  test('a quote takes a block that is moved in', () => {
    drop(
      sections,
      ['B'],
      'Quote',
      { y: 0.8, edge: 40 },
      'A\n<toggle> Title\n  Inside\n>\n  Quote\n  B'
    );
    drop('>\n  Quote\n  B\nA', ['B'], 'A', { y: 0.8 }, '> Quote\nA\nB');
  });

  test('columns fit into a section, but not into a column or a quote', () => {
    drop(
      sections,
      ['A'],
      'Inside',
      { y: 0.5, x: 0.95 },
      `
      <toggle> Title
        <sideBySide>
          |
            Inside
          |
            A
      > Quote
      B`
    );
    drop(
      'A\n>\n  One\n  Two',
      ['A'],
      'One',
      { y: 0.5, x: 0.95 },
      `
      <sideBySide>
        |
          >
            One
            Two
        |
          A`
    );
  });
});

const columns = `
  <columns>
    |
      One
    |
      Two
    |
      Three
  A`;

describe('columns', () => {
  test('a column without blocks goes away', () => {
    drop(
      columns,
      ['Two'],
      'A',
      { y: 0.8 },
      `
      <columns>
        |
          One
        |
          Three
      A
      Two`
    );
  });

  test('a single column left over dissolves', () => {
    drop(
      `
      <sideBySide>
        |
          One
          More
        |
          Two
      A`,
      ['Two'],
      'A',
      { y: 0.8 },
      'One\nMore\nA\nTwo'
    );
    drop(
      columns,
      ['One', 'Two', 'Three'],
      'A',
      { y: 0.8 },
      'A\nOne\nTwo\nThree'
    );
  });
});

describe('into columns', () => {
  test('a block goes into a column and between columns', () => {
    drop(
      columns,
      ['A'],
      'Two',
      { y: 0.8 },
      `
      <columns>
        |
          One
        |
          Two
          A
        |
          Three`
    );
    drop(
      columns,
      ['Three'],
      'One',
      { y: 0.8 },
      `
      <columns>
        |
          One
          Three
        |
          Two
      A`
    );
  });

  test('the front and the back of a card always stay two', () => {
    drop(
      `
      <split>
        |
          Front
        |
          Back
      A`,
      ['Back'],
      'A',
      { y: 0.8 },
      `
      <split>
        |
          Front
        |
          _
      A
      Back`
    );
  });
});
