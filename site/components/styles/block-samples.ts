import type { StyledBlock } from 'heroui-editor';
import { version } from '../../../package.json';
import type { blockSamples } from '../../i18n/messages/en/component-blocks.ts';
import { change, query, terminal, words } from './sample-code.ts';

const sampleImage = '/samples/hills.webp';
const sampleVideo = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';

type Copy = typeof blockSamples;
type Json = { type: string; [key: string]: unknown };
interface Look {
  options?: Record<string, boolean>;
  caption?: string;
}

const element = { direction: null, format: '', indent: 0, version: 1 };
const text = (value: string, type = 'text'): Json => ({
  type,
  version: 1,
  text: value,
  detail: 0,
  format: 0,
  mode: 'normal',
  style: '',
});
const paragraph = (value = ''): Json => ({
  ...element,
  type: 'paragraph',
  textFormat: 0,
  textStyle: '',
  children: value ? [text(value)] : [],
});

const table = (rows: readonly (readonly string[])[]): Json => ({
  ...element,
  type: 'table',
  children: rows.map((cells, row) => ({
    ...element,
    type: 'tablerow',
    children: cells.map((value) => ({
      ...element,
      type: 'tablecell',
      headerState: row ? 0 : 1,
      colSpan: 1,
      rowSpan: 1,
      children: [paragraph(value)],
    })),
  })),
});

const code = (source: string, language?: string): Json => ({
  ...element,
  type: 'code',
  language,
  children: source
    .split('\n')
    .flatMap((line, index) => [
      ...(index ? [{ type: 'linebreak', version: 1 }] : []),
      ...(line ? [text(line, 'code-highlight')] : []),
    ]),
});

const list = (
  items: readonly string[],
  type: 'check' | 'number',
  done: readonly number[] = []
): Json => ({
  ...element,
  type: 'list',
  listType: type,
  start: 1,
  tag: type === 'number' ? 'ol' : 'ul',
  children: items.map((item, index) => ({
    ...element,
    type: 'listitem',
    value: index + 1,
    ...(type === 'check' ? { checked: done.includes(index) } : {}),
    children: [text(item)],
  })),
});

const lane = (name: 'first' | 'second', lines: readonly string[]): Json => ({
  ...element,
  type: 'split-lane',
  lane: name,
  children: lines.map((line) => paragraph(line)),
});
const section = (
  [title, ...answer]: readonly string[],
  open = false
): Json => ({
  ...element,
  type: 'split',
  layout: 'collapsible',
  open,
  children: [lane('first', [title]), lane('second', answer)],
});

const group = (...parts: Json[]): Json => ({
  ...element,
  type: 'code-group',
  children: parts,
});
const look = (node: Json, blockStyle: string, more: Look = {}): Json => ({
  ...node,
  $: {
    ...(blockStyle ? { blockStyle } : {}),
    ...(more.options ? { blockOptions: more.options } : {}),
    ...(more.caption ? { caption: more.caption } : {}),
  },
});
const named = (node: Json, caption: string) => look(node, '', { caption });

const codeSamples: Record<string, (id: string) => Json> = {
  plain: (id) =>
    look(code(query, 'typescript'), id, { options: { lineNumbers: true } }),
  filename: (id) =>
    look(code(query, 'typescript'), id, { caption: 'src/latest-posts.ts' }),
  tabs: (id) =>
    look(
      group(
        named(code('bun add heroui-editor', 'bash'), 'Bun'),
        named(code(`pnpm add heroui-editor@${version}`, 'bash'), 'pnpm'),
        named(code('npm install heroui-editor', 'bash'), 'npm')
      ),
      id
    ),
  terminal: (id) => look(code(terminal, 'bash'), id),
  diff: (id) =>
    look(code(change, 'typescript'), id, { caption: 'src/latest-posts.ts' }),
  result: (id) => look(group(code(words, 'javascript'), code('4')), id),
  bare: (id) => look(code(query, 'typescript'), id),
};

const withoutOwner = (rows: Copy['budget']) =>
  rows.map(([item, , ...costs]) => [item, ...costs]);

const tableSamples: Record<string, (id: string, copy: Copy) => Json[]> = {
  zebra: (id, copy) => [look(table(copy.ferries), id)],
  'card-wall': (id, copy) => [look(table(copy.budget), id)],
  'card-rows': (id, copy) => [look(table(copy.budget), id)],
  'three-line': (id, copy) => [
    look(table(copy.budget), id, {
      options: { totals: true },
      caption: copy.budgetTitle,
    }),
  ],
  focus: (id, copy) => [
    look(table(copy.plans), id, { options: { sideHeader: true } }),
  ],
};

function calloutSample(id: string, copy: Copy): Json[] {
  const { soft, titled, label, banner, aside } = copy.notes;
  const callout = (tone: string, words: string, caption?: string) =>
    look(
      { ...element, type: 'callout', tone, children: [paragraph(words)] },
      id,
      { caption }
    );
  if (id === 'titled') return [callout('warning', titled[1], titled[0])];
  if (id === 'label') return [callout('success', label)];
  if (id === 'banner') return [callout('danger', banner)];
  if (id === 'aside') return [callout('info', aside[1], aside[0])];
  return [paragraph(copy.noteAbove), callout('info', soft)];
}

/** A block of the kind in the given style, with text around it if it needs any. */
const samples: Record<
  StyledBlock,
  (id: string, copy: Copy) => readonly Json[]
> = {
  table: (id, copy) =>
    tableSamples[id]?.(id, copy) ?? [
      look(table(withoutOwner(copy.budget)), id, {
        options: { totals: id === 'grid' },
      }),
    ],
  code: (id) => [codeSamples[id](id)],
  callout: calloutSample,
  quote: (id, copy) => [
    look({ ...element, type: 'quote', children: [text(copy.quote)] }, id, {
      caption: id === 'line' ? undefined : copy.quoteSource,
    }),
  ],
  check: (id, copy) => [look(list(copy.todo, 'check', [0, 2]), id)],
  number: (id, copy) => [look(list(copy.steps, 'number'), id)],
  divider: (id, copy) => [
    paragraph(copy.story[0]),
    look({ type: 'horizontalrule', version: 1 }, id, {
      caption: id === 'title' ? copy.chapter : undefined,
    }),
    paragraph(copy.story[1]),
  ],
  collapsible: (id, copy) =>
    id === 'question'
      ? copy.questions.map((lines, index) => look(section(lines, !index), id))
      : [look(section(copy.questions[0], id === 'box'), id)],
  image: (id, copy) => [
    look(
      { type: 'image', version: 1, src: sampleImage, altText: copy.imageAlt },
      id,
      { caption: id === 'plain' ? undefined : copy.imageCaption }
    ),
    ...(id === 'side' ? copy.story.map((line) => paragraph(line)) : []),
  ],
  embed: (id, copy) => [
    look({ type: 'media-embed', version: 1, url: sampleVideo }, id, {
      caption: id === 'button' ? copy.videoLabel : undefined,
    }),
  ],
};

/** The saved document a sample starts from. */
export function sampleState(block: StyledBlock, id: string, copy: Copy) {
  return JSON.stringify({
    root: {
      ...element,
      type: 'root',
      children: samples[block](id, copy),
    },
  });
}
