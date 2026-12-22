import { apiPageNames } from './api-pages.ts';

type SearchPage = {
  slug: string;
  title: string;
  description: string;
  keywords?: string;
  path?: string;
  titleWeight?: number;
  /** Added to a positive query score so documentation wins equal matches. */
  rankBias?: number;
};
export type Section = {
  title: string;
  id: string;
  text: string;
  aliases: string;
};
export type DocSearchEntry<T extends SearchPage> = {
  page: T;
  sections: Section[];
};
export type DocSearchResult<T extends SearchPage> = T & {
  href: string;
  sectionTitle?: string;
};

// Names people type that the guide does not use, and features under a broader heading.
const sectionAliases: Record<string, string> = {
  'commands#history': 'undo redo',
  'editor#writing-tools': 'mention mentions completion completions',
  'blocks#media-previews': 'embed embeds',
  'blocks#dragging-blocks': 'drag and drop 拖拽',
  'floating-toolbar#format-a-selection':
    'floating toolbar bubble menu popup 浮动工具栏 气泡菜单 悬浮工具栏',
  'theming#dark-mode-in-an-app': 'dark theme night mode 暗色 暗黑 夜间模式',
};

function normalize(text: string) {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

function plainText(text: string) {
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`_]/g, '');
}

function sectionsFromSource(slug: string, source: string): Section[] {
  const sections: Section[] = [];
  const ids = new Set<string>();
  let current: Section = { title: '', id: '', text: '', aliases: '' };
  sections.push(current);
  let fence = '';
  for (const line of source.split('\n')) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length)
        fence = '';
      continue;
    }
    const heading = !fence && line.match(/^#{2,3}\s+(.+?)\s*#*$/);
    if (heading) {
      const explicit = heading[1].match(/\s*\\?\{#([\w-]+)\}\s*$/);
      const headingText = explicit
        ? heading[1].slice(0, explicit.index).trim()
        : heading[1];
      const title = plainText(headingText).trim();
      const base = title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}_ -]/gu, '')
        .replace(/ /g, '-');
      let id = explicit?.[1] ?? base;
      for (let suffix = 1; ids.has(id); suffix++) id = `${base}-${suffix}`;
      ids.add(id);
      current = {
        title,
        id,
        text: '',
        aliases: sectionAliases[`${slug}#${id}`] ?? '',
      };
      sections.push(current);
    } else {
      current.text += ' ' + plainText(line);
    }
  }
  return sections;
}

/** Index the same MDX sources that render the documentation. */
export function createDocSearchIndex<T extends SearchPage>(
  pages: readonly T[],
  sources: Record<string, string>
): DocSearchEntry<T>[] {
  return pages.map((page) => {
    const source = sources[`../docs/${page.slug}.mdx`];
    if (source === undefined)
      throw new Error(`Missing search source: ${page.slug}`);
    return { page, sections: sectionsFromSource(page.slug, source) };
  });
}

function queryPattern(query: string) {
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Latin words may complete a prefix (table → tables), but never start inside
  // another word (ai → plain). Tiny tokens must match a whole word.
  const start = /^[a-z0-9_]/.test(query) ? '(?<![\\p{L}\\p{N}_])' : '';
  const end = /^[a-z0-9_]{1,2}$/.test(query) ? '(?![\\p{L}\\p{N}_])' : '';
  return new RegExp(`${start}${escaped}${end}`, 'u');
}

function matchScore(text: string, pattern: RegExp, weight: number) {
  return pattern.test(normalize(text)) ? weight : 0;
}

/** A page called exactly that comes before pages that only mention it. */
function titleScore(
  title: string,
  query: string,
  pattern: RegExp,
  weight: number
) {
  const score = matchScore(title, pattern, weight);
  return normalize(title) === query ? score + 1 : score;
}

/** A guide explains a topic, so the reference comes first only for exact names. */
function referencePenalty(page: SearchPage, query: string, section?: Section) {
  if (!apiPageNames.some((name) => name === page.slug)) return 1;
  const titles = [page.title, section?.title ?? ''].map(normalize);
  return titles.includes(query) ? 1 : 0.25;
}

function bestSectionMatch(
  sections: readonly Section[],
  query: string,
  pattern: RegExp
) {
  return sections
    .map((section) => ({
      section,
      score: Math.max(
        titleScore(section.title, query, pattern, 8),
        matchScore(section.aliases, pattern, 7),
        matchScore(section.text, pattern, 1)
      ),
    }))
    .sort((a, b) => b.score - a.score)[0];
}

export function searchDocs<T extends SearchPage>(
  index: readonly DocSearchEntry<T>[],
  input: string
): DocSearchResult<T>[] {
  const query = normalize(input);
  const pattern = queryPattern(query);
  const matches = index
    .flatMap(({ page, sections }) => {
      const metadataScore = query
        ? Math.max(
            titleScore(page.title, query, pattern, page.titleWeight ?? 10),
            matchScore(page.description, pattern, 4),
            matchScore(page.keywords ?? '', pattern, 6)
          )
        : 1;
      const best = query
        ? bestSectionMatch(sections, query, pattern)
        : undefined;
      const matched = Math.max(metadataScore, best?.score ?? 0);
      if (!matched) return [];
      const section =
        best && best.score > metadataScore ? best.section : undefined;
      const score = query
        ? matched * referencePenalty(page, query, best?.section) +
          (page.rankBias ?? 0)
        : matched;
      const base = page.path ?? `/docs/${page.slug}`;
      return [
        {
          result: {
            ...page,
            href: `${base}${section?.id ? '#' + section.id : ''}`,
            sectionTitle: section?.title || undefined,
            score,
          },
          bodyOnly: matched === 1 && Boolean(query),
        },
      ];
    })
    .sort((a, b) => b.result.score - a.result.score);
  // A body mention is useful when no catalog/heading/alias explains the query.
  // Once an explicit match exists, incidental prose must not fill the results.
  const hasExplicitMatch = matches.some((match) => !match.bodyOnly);
  return matches
    .filter((match) => !hasExplicitMatch || !match.bodyOnly)
    .map(({ result }) => result);
}
