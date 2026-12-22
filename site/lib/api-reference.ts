import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Locale } from '../i18n/config.ts';
import { messages } from '../i18n/messages/index.ts';
import { type ApiExample, examplesOn } from './api-examples.ts';
import { type ApiPage, apiPageNames } from './api-pages.ts';
import { entryText, memberDefault, memberDescription } from './api-text.ts';
import type { ApiEntry, ApiMember } from './api-types.ts';

export const apiModelFile = fileURLToPath(
  new URL('../api/model.txt', import.meta.url)
);

export function readModel(): Map<string, ApiEntry> {
  const lines = readFileSync(apiModelFile, 'utf8').trim().split('\n');
  const entries = lines.map((line): ApiEntry => JSON.parse(line));
  return new Map(entries.map((entry) => [entry.name, entry]));
}

/** `FindPanelProps` needs no table of its own next to `FindPanel`. */
export function componentOf(name: string, model: Map<string, ApiEntry>) {
  const component = name.replace(/Props$/, '');
  return component !== name && model.get(component)?.kind === 'component'
    ? component
    : undefined;
}

const cell = (text: string) => text.replaceAll('|', '\\|');
const code = (text: string) => `\`${cell(text)}\``;

/** Outside code, MDX reads `<` and `{` as its own. */
function prose(text: string): string {
  return text
    .split(/(`[^`]*`)/)
    .map((part) =>
      part.startsWith('`') ? part : part.replace(/[<{]/g, (sign) => `\\${sign}`)
    )
    .join('');
}

function defaultCell(entry: ApiEntry, member: ApiMember, locale: Locale) {
  const copy = messages[locale].apiReference;
  if (!member.optional && entry.kind === 'component') return copy.required;
  const value = memberDefault(entry, member);
  return value ? code(value) : '–';
}

function table(entry: ApiEntry, members: ApiMember[], locale: Locale) {
  const copy = messages[locale].apiReference;
  const isComponent = entry.kind === 'component';
  const hasDefaults =
    isComponent || members.some((member) => memberDefault(entry, member));
  const head = [
    { component: copy.prop, class: copy.method }[entry.kind as string] ??
      copy.field,
    copy.type,
    ...(hasDefaults ? [copy.defaultValue] : []),
    copy.description,
  ];
  const rows = members.map((member) => [
    code(member.name + (member.optional && !isComponent ? '?' : '')),
    code(member.type),
    ...(hasDefaults ? [defaultCell(entry, member, locale)] : []),
    cell(prose(memberDescription(entry, member, locale) ?? '')),
  ]);
  return [head, head.map(() => '---'), ...rows]
    .map((row) => `| ${row.join(' | ')} |`)
    .join('\n');
}

function details(
  entry: ApiEntry,
  model: Map<string, ApiEntry>,
  locale: Locale
): string[] {
  const copy = messages[locale].apiReference;
  const component = componentOf(entry.name, model);
  if (component) return [copy.propsOf.replace('{name}', `\`${component}\``)];
  const members = (entry.members ?? []).filter(({ deprecated }) => !deprecated);
  return [
    prose(entryText(entry, locale) ?? ''),
    ...(entry.code ? entry.code.split('\n').map((line) => `\`${line}\``) : []),
    ...(members.length > 0 ? [table(entry, members, locale)] : []),
    ...(entry.isElement ? [copy.elementProps] : []),
  ];
}

/** Description, example, then the details of every name in it. */
function section(
  { names, code }: ApiExample,
  model: Map<string, ApiEntry>,
  locale: Locale
): string[] {
  const entries = names.map((name) => {
    const entry = model.get(name);
    if (!entry) throw new Error(`${name} is not public: bun run api`);
    return entry;
  });
  const [main, ...others] = entries;
  const [description, ...rest] = details(main, model, locale);
  return [
    `## ${main.name}`,
    description,
    ['```tsx', code, '```'].join('\n'),
    ...rest,
    ...others.flatMap((entry) => [
      `### ${entry.name}`,
      ...details(entry, model, locale),
    ]),
  ];
}

/** Old names that still work, with what the source says to use instead. */
export function renamedNames(model: Map<string, ApiEntry>): string[][] {
  return [...model.values()].flatMap((entry) =>
    entry.deprecated !== undefined
      ? [[entry.name, entry.deprecated]]
      : (entry.members ?? []).flatMap(({ name, deprecated }) =>
          deprecated === undefined
            ? []
            : [[`${entry.name}.${name}`, deprecated]]
        )
  );
}

function renamedSection(model: Map<string, ApiEntry>, locale: Locale) {
  const copy = messages[locale].apiReference;
  const rows = renamedNames(model);
  if (rows.length === 0) return [];
  return [
    `## ${copy.renamed}`,
    copy.renamedIntro,
    [
      `| ${copy.oldName} | ${copy.newName} |`,
      '| --- | --- |',
      ...rows.map(([name, text]) => `| ${code(name)} | ${cell(prose(text))} |`),
    ].join('\n'),
  ];
}

export function apiReference(page: ApiPage, locale: Locale): string {
  const model = readModel();
  return [
    ...examplesOn(page).flatMap((example) => section(example, model, locale)),
    ...(page === apiPageNames[0] ? renamedSection(model, locale) : []),
  ].join('\n\n');
}

/** The names on a page, for the search index. */
export function apiHeadings(page: ApiPage): string {
  return examplesOn(page)
    .flatMap(({ names }) => names.map((name) => `### ${name}`))
    .join('\n');
}

/** Reads `<ApiReference page="api-editor" />`. */
export function apiPageIn(line: string): ApiPage | undefined {
  const page = line.match(/^<ApiReference page="([\w-]+)" \/>$/)?.[1];
  if (!page) return;
  const known = apiPageNames.find((name) => name === page);
  if (!known) throw new Error(`Unknown API page: ${page}`);
  return known;
}
