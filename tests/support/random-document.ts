/** Random documents for the conversion tests. One seed always gives one document. */
export interface DocumentNode {
  type: string;
  children?: DocumentNode[];
  text?: string;
  format?: number | string;
  [key: string]: unknown;
}

export function createRandom(seed: number) {
  let state = seed + 0x6d2b79f5;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const integer = (limit: number) => Math.floor(next() * limit);
  return {
    /** From 0 up to, but not including, 1. */
    number: next,
    chance: (probability: number) => next() < probability,
    integer,
    pick: <Value>(values: readonly Value[]) =>
      values[integer(values.length)] as Value,
  };
}

type Random = ReturnType<typeof createRandom>;

/** Everyday words, plus every character Markdown gives a meaning. */
const words = [
  '计划',
  '上线',
  '第一季度',
  '版本号',
  'release',
  'Notes',
  'v1.2.0',
  '2026',
  '👍',
  'é',
  '，',
  '。',
  '、',
  '*',
  '**',
  '_',
  '__',
  '~',
  '~~',
  '`',
  '``',
  '=',
  '==',
  '[',
  ']',
  '(',
  ')',
  '![',
  '](',
  '|',
  '\\',
  '#',
  '##',
  '>',
  '-',
  '+',
  '1.',
  '2)',
  '---',
  '***',
  '```',
  '\\(',
  '\\)',
  '\\(x\\)',
  '<b>',
  '&amp;',
  '&',
  '$',
  '$$',
  ':',
  '- [ ]',
  'a_b_c',
  'https://example.com/a_b?x=1&y=(2)',
  'foo@example.com',
  '"',
  "'",
  '/',
  '{',
  '}',
];

const text = (value: string, format = 0): DocumentNode => ({
  type: 'text',
  text: value,
  format,
  style: '',
  mode: 'normal',
  detail: 0,
  version: 1,
});
const element = (
  type: string,
  children: DocumentNode[],
  rest: Record<string, unknown> = {}
): DocumentNode => ({
  type,
  children,
  direction: null,
  format: '',
  indent: 0,
  version: 1,
  ...rest,
});

function randomText(random: Random): string {
  let value = random.pick(words);
  for (let count = random.integer(4); count > 0; count--)
    value += (random.chance(0.6) ? ' ' : '') + random.pick(words);
  return value;
}

/** Bold, italic, strikethrough, code and highlight: what Markdown can write. */
function randomFormat(random: Random): number {
  if (random.chance(0.55)) return 0;
  if (random.chance(0.2)) return 16;
  return [1, 2, 4, 128].reduce(
    (format, bit) => (random.chance(0.35) ? format | bit : format),
    0
  );
}

export function randomInline(random: Random, breaks = true): DocumentNode[] {
  const nodes: DocumentNode[] = [];
  for (let count = 1 + random.integer(4); count > 0; count--) {
    if (random.chance(0.12))
      nodes.push(
        element('link', [text(randomText(random), randomFormat(random))], {
          url: random.pick([
            'https://example.com/release?id=1&lang=zh',
            '/docs/a_b',
            'mailto:hi@example.com',
          ]),
          rel: null,
          target: null,
          title: null,
        })
      );
    else {
      const space = random.chance(0.4) && nodes.length > 0 ? ' ' : '';
      const format = randomFormat(random);
      const value = space + randomText(random);
      nodes.push(text(value, format));
    }
    if (breaks && count > 1 && random.chance(0.08))
      nodes.push({ type: 'linebreak', version: 1 });
  }
  return nodes;
}

function randomList(random: Random, depth = 0): DocumentNode {
  const listType = random.pick(['bullet', 'number', 'check']);
  const items: DocumentNode[] = [];
  let value = 1;
  for (let count = 1 + random.integer(3); count > 0; count--) {
    const checked = listType === 'check' ? { checked: random.chance(0.5) } : {};
    items.push(
      element('listitem', randomInline(random), { value: value++, ...checked })
    );
    if (depth < 2 && random.chance(0.25))
      items.push(
        element('listitem', [randomList(random, depth + 1)], { value })
      );
  }
  return element('list', items, {
    listType,
    start: 1,
    tag: listType === 'number' ? 'ol' : 'ul',
  });
}

function randomTable(random: Random): DocumentNode {
  const columns = 1 + random.integer(3);
  return element(
    'table',
    Array.from({ length: 1 + random.integer(3) }, (_, row) =>
      element(
        'tablerow',
        Array.from({ length: columns }, () =>
          element(
            'tablecell',
            [
              element('paragraph', randomInline(random), {
                textFormat: 0,
                textStyle: '',
              }),
            ],
            {
              headerState: row === 0 ? 1 : 0,
              colSpan: 1,
              rowSpan: 1,
              backgroundColor: null,
            }
          )
        )
      )
    )
  );
}

function randomCode(random: Random): DocumentNode {
  const count = 1 + random.integer(4);
  const lines = Array.from({ length: count }, (_, line) =>
    line < count - 1 && random.chance(0.2)
      ? ''
      : '  '.repeat(random.integer(3)) + randomText(random)
  );
  const children = lines.flatMap((line, index) => [
    ...(index > 0 ? [{ type: 'linebreak', version: 1 }] : []),
    ...(line ? [text(line)] : []),
  ]);
  return element('code', children, {
    language: random.pick(['javascript', 'python', null]),
  });
}

function randomBlock(random: Random): DocumentNode {
  const kind = random.integer(12);
  if (kind < 4)
    return element('paragraph', randomInline(random), {
      textFormat: 0,
      textStyle: '',
    });
  if (kind < 6)
    return element('heading', randomInline(random, false), {
      tag: `h${1 + random.integer(6)}`,
    });
  if (kind < 8) return randomList(random);
  if (kind === 8) return element('quote', randomInline(random));
  if (kind === 9) return randomTable(random);
  if (kind === 10) return randomCode(random);
  return random.chance(0.5)
    ? { type: 'horizontalrule', version: 1 }
    : {
        type: 'image',
        version: 1,
        src: 'https://example.com/a_(1).png',
        altText: randomText(random),
      };
}

export function randomDocument(seed: number): { root: DocumentNode } {
  const random = createRandom(seed);
  const blocks: DocumentNode[] = [];
  for (let count = 1 + random.integer(6); count > 0; count--) {
    const block = randomBlock(random);
    // Two lists in a row are one list, in Markdown and in the editor.
    if (block.type === 'list' && blocks.at(-1)?.type === 'list') continue;
    blocks.push(block);
  }
  return { root: trimLines(element('root', blocks)) };
}

const isBreak = (node?: DocumentNode) => !node || node.type === 'linebreak';

/** Markdown has no spaces at the edge of a line, so none are generated. */
function trimLines(node: DocumentNode): DocumentNode {
  if (node.type === 'code') return node;
  const children = node.children?.map(trimLines);
  if (!children) return node;
  const trimmed = children.map((child, index) => {
    if (child.text === undefined) return child;
    let value = child.text;
    if (isBreak(children[index - 1])) value = value.trimStart();
    if (isBreak(children[index + 1])) value = value.trimEnd();
    // The writer moves these spaces out of the marks around the text.
    if (child.format && child.format !== 16) value = value.trim();
    return { ...child, text: value };
  });
  return { ...node, children: trimmed.filter((child) => child.text !== '') };
}

/** Blank lines at the end of a code block are dropped, so none are made. */
const hasContent = (node: DocumentNode): boolean =>
  !node.children ||
  (node.type === 'code' && !isBreak(node.children.at(-1))) ||
  (node.type !== 'code' &&
    node.children !== undefined &&
    node.children.length > 0 &&
    !isBreak(node.children[0]) &&
    !isBreak(node.children.at(-1)) &&
    node.children.every(
      (child) => hasContent(child) && child.text?.trim() !== ''
    ));

/** Every document that is one step smaller. */
function* smaller(node: DocumentNode): Generator<DocumentNode> {
  const { children, text: value } = node;
  if (children) {
    for (let i = 0; i < children.length; i++) {
      // The first row is the header.
      const removable =
        node.type !== 'tablerow' && (node.type !== 'table' || i > 0);
      if (removable && (children.length > 1 || node.type === 'root'))
        yield { ...node, children: children.toSpliced(i, 1) };
      for (const child of smaller(children[i]))
        yield { ...node, children: children.with(i, child) };
    }
  }
  if (value !== undefined) {
    const characters = Array.from(value);
    const half = characters.length >> 1;
    if (half > 1) {
      yield { ...node, text: characters.slice(0, half).join('') };
      yield { ...node, text: characters.slice(half).join('') };
    }
    if (characters.length > 1)
      for (let i = 0; i < characters.length; i++)
        yield { ...node, text: characters.toSpliced(i, 1).join('') };
  }
  if (typeof node.format === 'number')
    for (const bit of [1, 2, 4, 16, 128])
      if (node.format & bit) yield { ...node, format: node.format & ~bit };
}

/** Repeats the smallest change that still fails until none is left. */
export function shrinkDocument(
  document: { root: DocumentNode },
  fails: (document: { root: DocumentNode }) => boolean
): { root: DocumentNode } {
  let current = document.root;
  for (;;) {
    let next: DocumentNode | null = null;
    for (const candidate of smaller(current)) {
      const root = trimLines(candidate);
      if (hasContent(root) && fails({ root })) {
        next = root;
        break;
      }
    }
    if (!next) return { root: current };
    current = next;
  }
}
