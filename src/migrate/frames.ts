import type { CalloutTone } from '../callout-tones.ts';
import { laneIds } from '../region-dom.ts';
import { element, paragraph, text } from './nodes.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

/** Blocks that hold other blocks. */
export type FrameKind = 'callout' | 'columns' | 'section';
type Settings = Record<string, unknown>;

const plain = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '');
const generic =
  /^(?:custom)?(?:callout|admonition|alert|infobox|notice|panel|highlight(?=b))(?:block|box|container)?$/;
const frames: [FrameKind, RegExp][] = [
  ['callout', generic],
  [
    'callout',
    /^(?:note|tip|hint|info|important|warning|caution|danger|success)(?:block|box)?$/,
  ],
  [
    'columns',
    /^(?:two|three|multi)?col(?:umn)?s?(?:group|list|block|layout|container|section)?$|^(?:layout|grid)$/,
  ],
  [
    'section',
    /^(?:details|toggle|collaps(?:e|ible)|accordion(?:item|panel)|expand(?:able)?)(?:block|section|listitem)?$/,
  ],
];

export const frameKind = (name: string): FrameKind | undefined =>
  frames.find(([, names]) => names.test(plain(name)))?.[0];
export const isColumn = (name: string) =>
  /^(?:layout|grid)?(?:col(?:umn)?|cell)(?:block|item)?$/.test(plain(name));
export const isTitle = (name: string) =>
  /(?:summary|title|header|trigger|label)$/.test(plain(name));
export const isBody = (name: string) =>
  /(?:content|body|panel)$/.test(plain(name));

/** The names GitHub gives its alerts, and the ones other editors use. */
const tones: Record<string, CalloutTone> = {
  note: 'info',
  info: 'info',
  hint: 'info',
  tip: 'success',
  success: 'success',
  warning: 'warning',
  warn: 'warning',
  caution: 'danger',
  danger: 'danger',
  error: 'danger',
  neutral: 'neutral',
};
const emojiTones: Record<string, CalloutTone> = {
  ℹ: 'info',
  '✅': 'success',
  '⚠': 'warning',
  '🚨': 'danger',
  '🛑': 'danger',
  '⛔': 'danger',
  '❌': 'danger',
};
const emojiIcons: Record<string, string> = {
  '💡': 'lightbulb',
  '📝': 'note',
  '📌': 'pin',
  '⭐': 'star',
  '❤': 'heart',
  '🔥': 'flame',
  '🚀': 'rocket',
  '🔔': 'bell',
  '⏰': 'clock',
  '📖': 'book',
  '📚': 'book',
  '💬': 'message',
  '🔗': 'link',
  '🔒': 'lock',
};

const isQuiet = ([name, value]: [string, unknown]) =>
  /^_?(?:id|key|uuid)$/.test(name) ||
  value === null ||
  value === undefined ||
  value === '' ||
  value === false ||
  value === 'default' ||
  (typeof value === 'object' && Object.keys(value).length === 0);
const loud = (settings: Settings): Settings =>
  Object.fromEntries(Object.entries(settings).filter((one) => !isQuiet(one)));

const filled = (blocks: JsonNode[]) =>
  blocks.length ? blocks : [paragraph([])];

function note(
  type: string,
  rest: Settings,
  at: string,
  { report }: MigrationContext
) {
  if (Object.keys(rest).length)
    report.add('frame changed', { [type]: rest }, at);
}

/** The tone comes from a setting, else from the name of the block. */
export function callout(
  type: string,
  { title, ...settings }: Settings,
  blocks: JsonNode[],
  at: string,
  context: MigrationContext
): JsonNode {
  const hasTitle = typeof title === 'string' && title.trim() !== '';
  const head = hasTitle ? [paragraph(text(title))] : [];
  const rest: Settings = {};
  let tone: CalloutTone | undefined;
  let icon: string | undefined;
  for (const [name, value] of Object.entries(loud(settings))) {
    const word = typeof value === 'string' ? value.replace(/\uFE0F/g, '') : '';
    const named = tones[plain(word)];
    if (named) tone = named;
    else if (emojiTones[word]) tone ??= emojiTones[word];
    else if (emojiIcons[word]) icon = emojiIcons[word];
    else rest[name] = value;
  }
  const own = tones[plain(type).replace(/(?:block|box)$/, '')];
  if (!tone && !own && !generic.test(plain(type))) rest.type = type;
  note(type, rest, at, context);
  return {
    ...element('callout', filled([...head, ...blocks])),
    tone: tone ?? own ?? 'info',
    ...(icon ? { icon } : {}),
  };
}

export interface Lane {
  settings: Settings;
  blocks: JsonNode[];
}

/** Settings that are the same for every column say nothing about the widths. */
function laneSettings(lanes: readonly Lane[]): Settings {
  const names = new Set(lanes.flatMap(({ settings }) => Object.keys(settings)));
  const rest: Settings = {};
  for (const name of names) {
    const values = lanes.map(({ settings }) => settings[name] ?? null);
    if (!isEven(values)) rest[name] = values;
  }
  return loud(rest);
}
/** A third is saved as 33.333% twice and 33.334% once. */
const rounded = (value: unknown) => {
  const width = typeof value === 'string' ? Number.parseFloat(value) : value;
  return typeof width === 'number' && !Number.isNaN(width)
    ? width.toFixed(1)
    : JSON.stringify(value);
};
const isEven = (values: readonly unknown[]) =>
  new Set(values.map(rounded)).size < 2;

/** Two to five columns. One column is no column, a sixth joins the fifth. */
export function columns(
  type: string,
  settings: Settings,
  lanes: readonly Lane[],
  at: string,
  context: MigrationContext
): JsonNode[] {
  if (lanes.length < 2) return lanes.flatMap(({ blocks }) => blocks);
  const most = laneIds.length;
  const kept = lanes.slice(0, most).map(({ blocks }) => [...blocks]);
  for (const { blocks } of lanes.slice(most)) kept[most - 1].push(...blocks);
  const own = Object.entries(loud(settings)).filter(
    ([, value]) =>
      Number(value) !== lanes.length &&
      value !== 'equal' &&
      !(Array.isArray(value) && isEven(value))
  );
  const rest = { ...Object.fromEntries(own), ...laneSettings(lanes) };
  if (lanes.length > most) rest.columns = lanes.length;
  note(type, rest, at, context);
  const children = kept.map((blocks, index) => ({
    ...element('split-lane', filled(blocks)),
    lane: laneIds[index],
  }));
  return [
    {
      ...element('split', children),
      layout: 'sideBySide',
      ...(kept.length === 2 ? {} : { lanes: kept.length }),
    },
  ];
}

/** A title that opens and closes the blocks under it. */
export function section(
  type: string,
  { open, status, isOpen, isInitiallyOpen, ...settings }: Settings,
  title: JsonNode[],
  body: JsonNode[],
  at: string,
  context: MigrationContext
): JsonNode {
  const isShown = [open, isOpen, isInitiallyOpen, status === 'open'];
  note(type, loud(settings), at, context);
  const lane = (blocks: JsonNode[], index: number) => ({
    ...element('split-lane', filled(blocks)),
    lane: laneIds[index],
  });
  // The title is one line. Anything else in it goes to the blocks below.
  const [line, ...rest] = title;
  const isLine = line?.type === 'paragraph' || line?.type === 'heading';
  return {
    ...element('split', [
      lane(isLine ? [line] : [], 0),
      lane([...(isLine ? rest : title), ...body], 1),
    ]),
    layout: 'collapsible',
    open: isShown.includes(true),
  };
}

export const settingsOf = (value: unknown): Settings =>
  isRecord(value) ? value : {};
