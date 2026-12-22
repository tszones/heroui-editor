import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { type Locale, locales } from '../i18n/config.ts';
import { proPages } from './doc-catalog-pro.ts';
import { docFile } from './doc-file.ts';
import { proCliVersion } from './pro-cli.ts';
import { filesTable, type ManualRelease } from './pro-files.ts';

/**
 * The manual of the paid editor. Its words are the ones in the archive buyers
 * download: `bun run pro-manual <archive.zip>` copies them here and the pages
 * name the part they show, as in `<FromArchive part="install" />`.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
export const manualFolder = join(root, 'site/pro-manual');

export type ManualText = 'README' | 'COMPATIBILITY';
type Section = { title: string; body: string };
type Part = Section & { id: string; more: (Section & { id: string })[] };

export const manualFile = (text: ManualText, locale: Locale) =>
  locale === 'en' ? `${text}.md` : `${text}.${locale}.md`;

function manualText(text: ManualText, locale: Locale): string {
  return readFileSync(join(manualFolder, manualFile(text, locale)), 'utf8');
}

export function manualRelease(): ManualRelease {
  return JSON.parse(readFileSync(join(manualFolder, 'release.json'), 'utf8'));
}

/** The anchor GitHub gives a heading, which links inside the README use. */
const anchor = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_ -]/gu, '')
    .replaceAll(' ', '-');

function outsideCode(text: string, change: (line: string) => string): string {
  let fenced = false;
  return text
    .split('\n')
    .map((line) => {
      if (line.startsWith('```')) fenced = !fenced;
      return fenced ? line : change(line);
    })
    .join('\n');
}

function sectionsOf(text: string): Section[] {
  const mark = '\0';
  const marked = outsideCode(text, (line) => line.replace(/^## /, mark));
  return marked
    .split(mark)
    .slice(1)
    .map((section) => {
      const end = section.indexOf('\n');
      return { title: section.slice(0, end), body: section.slice(end).trim() };
    });
}

const folded =
  /<details>\n<summary>(.+)<\/summary>\n([\s\S]*?)\n<\/details>\n?/g;

/** Folded text gets a heading at the end of its section, so links reach it. */
function unfold({ body }: Section): { body: string; more: Section[] } {
  const more = [...body.matchAll(folded)].map(([, title, text]) => ({
    title,
    body: text.trim(),
  }));
  const rest = body.replace(folded, '').trim();
  return { body: rest, more };
}

/** The sections of the README. Both languages get the English anchors. */
export function manualParts(locale: Locale): Part[] {
  const english = sectionsOf(manualText('README', 'en'));
  const own = sectionsOf(manualText('README', locale));
  if (own.length !== english.length)
    throw new Error(`README has other sections in ${locale}`);
  return own.map((section, index) => {
    const names = unfold(english[index]).more;
    const { body, more } = unfold(section);
    return {
      id: anchor(english[index].title),
      title: section.title,
      body,
      more: more.map((item, at) => ({ ...item, id: anchor(names[at].title) })),
    };
  });
}

const partTag = /^<FromArchive part="([\w-]+)" \/>$/;

export function manualPartsOn(source: string): string[] {
  return source
    .split('\n')
    .flatMap((line) => line.match(partTag)?.slice(1) ?? []);
}

/** Address of the page that shows a part. */
function partAddress(id: string): string {
  const page = proPages.find(({ slug }) =>
    manualPartsOn(readFileSync(join(root, docFile('en', slug)), 'utf8')).some(
      (part) => part === id
    )
  );
  if (!page) throw new Error(`No page shows "${id}" of the paid README`);
  return `/docs/${page.slug}#${id}`;
}

function siteAddress(target: string, locale: Locale): string {
  if (/^COMPATIBILITY(?:\.[\w-]+)?\.md$/.test(target))
    return partAddress('compatibility');
  const part = manualParts(locale).find(
    ({ title }) => '#' + anchor(title) === target
  );
  if (!part) throw new Error(`The paid README links to ${target}`);
  return partAddress(part.id);
}

const heading = (level: string, { title, id }: { title: string; id: string }) =>
  `${level} ${title} \\{#${id}}`;

function partText(id: string, locale: Locale): string {
  if (id === 'files') return filesTable(manualRelease(), locale);
  if (id === 'compatibility') {
    const [title, ...lines] = manualText('COMPATIBILITY', locale).split('\n');
    const name = { id, title: title.replace(/^# /, '') };
    return [heading('##', name), lines.join('\n').trim()].join('\n\n');
  }
  const part = manualParts(locale).find((item) => item.id === id);
  if (!part) throw new Error(`The paid README has no part "${id}"`);
  return [
    heading('##', part),
    part.body,
    ...part.more.flatMap((item) => [heading('###', item), item.body]),
  ].join('\n\n');
}

/** Puts the text of the archive, and the version for pnpm, where a page names it. */
export function withManualText(source: string, locale: Locale): string {
  return source
    .replaceAll('{proCliVersion}', proCliVersion)
    .split('\n')
    .map((line) => {
      const id = line.match(partTag)?.[1];
      if (!id) return line;
      return outsideCode(partText(id, locale), (text) =>
        text.replace(
          /\]\((?!https?:|\/)([^)\s]+)\)/g,
          (_, target: string) => `](${siteAddress(target, locale)})`
        )
      );
    })
    .join('\n');
}

export function proManualPlugin(): Plugin {
  return {
    name: 'editor-pro-manual',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('.mdx') || !source.includes('<FromArchive ')) return;
      const locale =
        locales.find((name) => id.includes(`/docs/${name}/`)) ?? 'en';
      for (const file of [
        manualFile('README', 'en'),
        manualFile('README', locale),
        manualFile('COMPATIBILITY', locale),
        'release.json',
      ])
        this.addWatchFile(join(manualFolder, file));
      return { code: withManualText(source, locale), map: null };
    },
  };
}
