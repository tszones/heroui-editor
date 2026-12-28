import type { Locale } from '../i18n/config.ts';
import {
  localizedExamples,
  localizedTemplates,
} from '../i18n/localized-catalog.ts';
import { siteMessages } from '../i18n/locale-data.ts';
import { styleGroups } from './component-styles.ts';
import type { DocPage } from './doc-pages.ts';
import type { DocSearchEntry } from './doc-search.ts';
import { inlineCards } from './inline-chips.ts';
import { readyCards } from './ready-blocks.ts';
import type { Library } from '../ui/library-context.ts';
import { starterGuide, starterSections } from './starter-guide.ts';
import { templateGroups } from './template-groups.ts';

export type SearchKind =
  | 'docs'
  | 'examples'
  | 'templates'
  | 'layouts'
  | 'tools';

export type SiteSearchPage = {
  slug: string;
  title: string;
  description: string;
  kind: SearchKind;
  path: string;
  keywords?: string;
  titleWeight?: number;
  rankBias?: number;
  icon?: DocPage['icon'];
};

type IndexedDoc = {
  slug: string;
  title: string;
  description: string;
  icon?: DocPage['icon'];
};

/** One entry per group on the components page. */
function componentEntries(locale: Locale): DocSearchEntry<SiteSearchPage>[] {
  const { groups, names, ready, inline } = siteMessages(locale).componentStyles;
  const blocks: DocSearchEntry<SiteSearchPage> = {
    page: {
      slug: 'blocks',
      title: ready.group,
      description: Object.values(ready.names).join(', '),
      kind: 'examples',
      path: '/components#blocks',
      keywords: readyCards.map(({ id }) => id).join(' '),
      titleWeight: 8,
    },
    sections: [],
  };
  const chips: DocSearchEntry<SiteSearchPage> = {
    page: {
      slug: 'inline',
      title: inline.group,
      description: Object.values(inline.names).join(', '),
      kind: 'examples',
      path: '/components#inline',
      keywords: inlineCards.map(({ id }) => id).join(' '),
      titleWeight: 8,
    },
    sections: [],
  };
  const styled = styleGroups.map(
    ({ id, styles }): DocSearchEntry<SiteSearchPage> => ({
      page: {
        slug: id,
        title: groups[id],
        description: styles.map((style) => names[style]).join(', '),
        kind: 'examples',
        path: `/components#${id}`,
        keywords: styles.join(' '),
        titleWeight: 8,
      },
      sections: [],
    })
  );
  return [blocks, chips, ...styled];
}

/** Pages that do one job, for people who may not need an editor. */
function toolEntries(locale: Locale): DocSearchEntry<SiteSearchPage>[] {
  const { title, metaDescription } = siteMessages(locale).markdownTool;
  return [
    {
      page: {
        slug: 'word-to-markdown',
        title,
        description: metaDescription,
        kind: 'tools',
        path: '/word-to-markdown',
        keywords: 'docx google docs to markdown html converter paste',
        titleWeight: 8,
      },
      sections: [],
    },
  ];
}

/** One entry per group on the templates page. */
function freeTemplateEntries(locale: Locale): DocSearchEntry<SiteSearchPage>[] {
  const { groups, names } = siteMessages(locale).templateStyles;
  return templateGroups.map(({ id, looks }) => ({
    page: {
      slug: id,
      title: groups[id],
      description: looks.map((look) => names[look]).join(', '),
      kind: 'templates',
      path: `/templates#${id}`,
      keywords: looks.join(' '),
      titleWeight: 8,
    },
    sections: [],
  }));
}

/** Docs keep section search. Examples and templates add localized titles, descriptions and categories. */
export function buildSiteSearchIndex(
  locale: Locale,
  docs: readonly DocSearchEntry<IndexedDoc>[],
  library: Library = 'hero'
): DocSearchEntry<SiteSearchPage>[] {
  const categories = siteMessages(locale).exampleCategories;
  const starter = library === 'shadcn' ? starterGuide(locale) : undefined;
  const docEntries: DocSearchEntry<SiteSearchPage>[] = docs.map(
    ({ page, sections }) => {
      const entry: DocSearchEntry<SiteSearchPage> = {
        page: {
          slug: page.slug,
          title: page.title,
          description: page.description,
          kind: 'docs',
          path: `/docs/${page.slug}`,
          icon: page.icon,
          rankBias: 0.1,
        },
        sections,
      };
      if (starter && page.slug === 'installation') {
        entry.page.description = starter.description;
        entry.page.keywords = 'shadcn/ui shadcn starter 起步工程';
        entry.sections = starterSections(starter);
      } else if (starter && page.slug === 'introduction') {
        entry.page.description = locale === 'zh-CN'
          ? '预览 shadcn/ui 控件，了解 HeroUI Editor 的功能和组成。'
          : 'Preview shadcn/ui controls and explore the features of HeroUI Editor.';
      } else if (starter && page.slug === 'quick-start') {
        entry.page.description = locale === 'zh-CN'
          ? '用 heroui-editor 包在 HeroUI 项目中显示编辑器、设置初始内容和读取改动。'
          : 'Use heroui-editor in a HeroUI app to render an editor, set initial content and read changes.';
      } else if (!starter && page.slug === 'introduction') {
        entry.page.keywords = 'getting started 入门';
      }
      return entry;
    }
  );
  const exampleEntries: DocSearchEntry<SiteSearchPage>[] = localizedExamples(
    locale
  ).map((entry) => ({
    page: {
      slug: entry.id,
      title: entry.title,
      description: entry.description,
      kind: 'examples',
      path: `/examples/${entry.id}`,
      keywords: `${entry.id} ${categories[entry.category]}`,
      titleWeight: 8,
    },
    sections: [],
  }));
  const templateEntries: DocSearchEntry<SiteSearchPage>[] = localizedTemplates(
    locale
  ).map((entry) => ({
    page: {
      slug: entry.id,
      title: entry.title,
      description: entry.description,
      kind: 'layouts',
      path: `/blocks/${entry.id}`,
      keywords: entry.id,
      titleWeight: 8,
    },
    sections: [],
  }));
  return [
    ...docEntries,
    ...exampleEntries,
    ...componentEntries(locale),
    ...toolEntries(locale),
    ...freeTemplateEntries(locale),
    ...templateEntries,
  ];
}
