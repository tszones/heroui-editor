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
 * name the part they show, as in `<FromArchive part="install" />`. `APP` is the
 * README of the app that `heroui-editor-pro create` makes, `starter/` in the archive.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
export const manualFolder = join(root, 'site/pro-manual');

export type ManualText = 'README' | 'COMPATIBILITY' | 'APP';
/** The texts that pages take their parts from. */
export const guideTexts = ['README', 'APP'] as const;
type Guide = (typeof guideTexts)[number];
type Section = { title: string; body: string };
type Named = { title: string; id: string };
type Part = Section & {
  id: string;
  /** Headings inside the section. */
  inside: Named[];
  more: (Section & { id: string })[];
};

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

const heading = (level: string, { title, id }: { title: string; id: string }) =>
  `${level} ${title} \\{#${id}}`;

function headingsIn(body: string): string[] {
  const titles: string[] = [];
  outsideCode(body, (line) => {
    if (line.startsWith('### ')) titles.push(line.slice(4));
    return line;
  });
  return titles;
}

/** The sections of a README. Both languages get the English anchors. */
export function manualParts(locale: Locale, guide: Guide = 'README'): Part[] {
  const english = sectionsOf(manualText(guide, 'en'));
  const own = sectionsOf(manualText(guide, locale));
  if (own.length !== english.length)
    throw new Error(`${guide} has other sections in ${locale}`);
  return own.map((section, index) => {
    const { body: inEnglish, more: names } = unfold(english[index]);
    const { body, more } = unfold(section);
    const ids = headingsIn(inEnglish).map(anchor);
    const inside = headingsIn(body).map((title, at) => ({
      title,
      id: ids[at],
    }));
    if (inside.length !== ids.length)
      throw new Error(`"${section.title}" has other headings in ${locale}`);
    const left = [...inside];
    return {
      id: anchor(english[index].title),
      title: section.title,
      body: outsideCode(body, (line) =>
        line.startsWith('### ') ? heading('###', left.shift() as Named) : line
      ),
      inside,
      more: more.map((item, at) => ({ ...item, id: anchor(names[at].title) })),
    };
  });
}

const allParts = (locale: Locale) =>
  guideTexts.flatMap((guide) => manualParts(locale, guide));

const partTag = /^<FromArchive part="([\w-]+)" \/>$/;

export function manualPartsOn(source: string): string[] {
  return source
    .split('\n')
    .flatMap((line) => line.match(partTag)?.slice(1) ?? []);
}

/** Address of the page that shows a part, and of a heading inside it. */
function partAddress(id: string, heading = id): string {
  const page = proPages.find(({ slug }) =>
    manualPartsOn(readFileSync(join(root, docFile('en', slug)), 'utf8')).some(
      (part) => part === id
    )
  );
  if (!page) throw new Error(`No page shows "${id}" of the paid README`);
  return `/docs/${page.slug}#${heading}`;
}

function siteAddress(target: string, locale: Locale): string {
  if (/^COMPATIBILITY(?:\.[\w-]+)?\.md$/.test(target))
    return partAddress('compatibility');
  for (const part of allParts(locale))
    for (const { title, id } of [part, ...part.inside, ...part.more])
      if ('#' + anchor(title) === target) return partAddress(part.id, id);
  throw new Error(`The paid README links to ${target}`);
}

function partText(id: string, locale: Locale): string {
  if (id === 'files') return filesTable(manualRelease(), locale);
  if (id === 'compatibility') {
    const [title, ...lines] = manualText('COMPATIBILITY', locale).split('\n');
    const name = { id, title: title.replace(/^# /, '') };
    return [heading('##', name), lines.join('\n').trim()].join('\n\n');
  }
  const part = allParts(locale).find((item) => item.id === id);
  if (!part) throw new Error(`The paid README has no part "${id}"`);
  return [
    heading('##', part),
    part.body,
    ...part.more.flatMap((item) => [heading('###', item), item.body]),
  ].join('\n\n');
}

/** The README names the version of the command that was newest at the time. */
export const withCliVersion = (text: string) =>
  text.replace(/(heroui-editor-pro@)\d+(?:\.\d+)+/g, `$1${proCliVersion}`);

/** Puts the text of the archive where a page names it. */
export function withManualText(source: string, locale: Locale): string {
  const text = source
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
  return withCliVersion(text);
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
        ...guideTexts.flatMap((guide) => [
          manualFile(guide, 'en'),
          manualFile(guide, locale),
        ]),
        manualFile('COMPATIBILITY', locale),
        'release.json',
      ])
        this.addWatchFile(join(manualFolder, file));
      return { code: withManualText(source, locale), map: null };
    },
  };
}
