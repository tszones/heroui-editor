import type { InlineChipId, InlineSamples } from '../../lib/inline-chips.ts';
import { heading, type Json, paragraph, text } from './ready-sample-parts.ts';

const statuses = [
  { status: 'done', name: 'Done', tone: 'success' },
  { status: 'doing', name: 'In progress', tone: 'accent' },
  { status: 'blocked', name: 'Blocked', tone: 'danger' },
];
/** Days from now: one that is over, one that is close and one far away. */
const distances = [-2, 1, 24];
const progress = [100, 60, 20];
const ratings = [5, 4, 2];

function dayFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** The first, second or third example of one of them. */
function chip(id: InlineChipId, look: string, index: number): Json {
  const type = id.slice('inline-'.length);
  const base = { type, version: 1, look };
  switch (id) {
    case 'inline-status':
      return { ...base, ...statuses[index] };
    case 'inline-date':
      return { ...base, date: dayFromNow(distances[index]) };
    case 'inline-progress':
      return { ...base, value: progress[index] };
    case 'inline-rating':
      return { ...base, value: ratings[index] };
  }
}

const line = (...children: Json[]): Json => ({ ...paragraph(), children });
const cell = (isHeader: boolean, ...children: Json[]): Json => ({
  type: 'tablecell',
  version: 1,
  colSpan: 1,
  rowSpan: 1,
  headerState: isHeader ? 1 : 0,
  children: [line(...children)],
});
const row = (children: Json[]): Json => ({
  type: 'tablerow',
  version: 1,
  children,
});
const state = (children: Json[]) =>
  JSON.stringify({ root: { type: 'root', version: 1, children } });

const wordsFor = (id: InlineChipId, copy: InlineSamples) =>
  ({
    'inline-status': copy.tasks,
    'inline-date': copy.days,
    'inline-progress': copy.parts,
    'inline-rating': copy.places,
  })[id];

export const inlineSample = (
  id: InlineChipId,
  look: string,
  copy: InlineSamples
) =>
  state(
    wordsFor(id, copy).map((words, index) =>
      line(text(`${words} `), chip(id, look, index))
    )
  );

/** One text with all of them, in a heading, a sentence and a table. */
export function inlineArticle(copy: InlineSamples) {
  const title = heading('h2', `${copy.title} `);
  return state([
    {
      ...title,
      children: [text(`${copy.title} `), chip('inline-status', 'tag', 1)],
    },
    line(
      text(`${copy.due} `),
      chip('inline-date', 'due', 2),
      text(` ${copy.done} `),
      chip('inline-progress', 'bar', 1)
    ),
    {
      type: 'table',
      version: 1,
      children: [
        row(copy.columns.map((name) => cell(true, text(name)))),
        ...copy.tasks.map((name, index) =>
          row([
            cell(false, text(name)),
            cell(false, chip('inline-status', 'dot', index)),
            cell(false, chip('inline-date', 'day', index)),
            cell(false, chip('inline-progress', 'steps', index)),
          ])
        ),
      ],
    },
    line(text(`${copy.score} `), chip('inline-rating', 'stars', 1)),
    paragraph(),
  ]);
}
