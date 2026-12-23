import { version } from '../../package.json';
import { docCatalog } from '../lib/doc-catalog.ts';
import { faqEntries } from '../lib/faq-data.ts';
import { offerOnSale } from '../lib/offer.ts';
import { PUBLIC_SITE_ORIGIN } from '../lib/site-origin.ts';
import { type Locale, localizePath } from './config.ts';
import { docMeta as enDocMeta } from './messages/en/catalog-docs.ts';
import { docMeta as zhDocMeta } from './messages/zh-CN/catalog-docs.ts';

export type PageDescription = {
  title: string;
  description: string;
  locale: Locale;
  /** Unprefixed site path. */
  path: string;
  type: 'website' | 'article';
};

const context = 'https://schema.org';

const breadcrumbLabels: Record<Locale, { home: string; docs: string }> = {
  en: { home: 'Home', docs: 'Docs' },
  'zh-CN': { home: '首页', docs: '文档' },
};

function site(locale: Locale) {
  return {
    '@type': 'WebSite',
    name: 'HeroUI Editor',
    alternateName: 'heroui-editor',
    url: PUBLIC_SITE_ORIGIN + localizePath(locale, '/'),
  };
}

/** The free core and, while it is on sale, the optional paid page editor. */
function offers(locale: Locale) {
  return [
    {
      '@type': 'Offer',
      name: 'heroui-editor (MIT)',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
    ...(offerOnSale
      ? [
          {
            '@type': 'Offer',
            name: offerOnSale.name,
            price: (offerOnSale.cents / 100).toFixed(2),
            priceCurrency:
              offerOnSale.currency === 'usd' ? 'USD' : offerOnSale.currency,
            url: PUBLIC_SITE_ORIGIN + localizePath(locale, '/pricing'),
          },
        ]
      : []),
  ];
}

function home({ description, locale }: PageDescription) {
  return {
    '@context': context,
    '@graph': [
      { ...site(locale), description, inLanguage: locale },
      {
        '@type': 'SoftwareSourceCode',
        '@id': PUBLIC_SITE_ORIGIN + '/#source',
        name: 'heroui-editor',
        alternateName: 'HeroUI Editor',
        description,
        url: PUBLIC_SITE_ORIGIN + '/',
        codeRepository: 'https://github.com/tszones/heroui-editor',
        sameAs: [
          'https://github.com/tszones/heroui-editor',
          'https://www.npmjs.com/package/heroui-editor',
        ],
        programmingLanguage: 'TypeScript',
        runtimePlatform: 'React 19',
        license: 'https://opensource.org/license/mit',
      },
      {
        '@type': 'SoftwareApplication',
        '@id': PUBLIC_SITE_ORIGIN + '/#app',
        name: 'heroui-editor',
        alternateName: 'HeroUI Editor',
        description,
        url: PUBLIC_SITE_ORIGIN + '/',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web browser',
        softwareVersion: version,
        license: 'https://opensource.org/license/mit',
        offers: offers(locale),
      },
    ],
  };
}

/** The guide's visible title in one language, without its search-result suffix. */
function docTitle(locale: Locale, slug: string): string | undefined {
  const meta = locale === 'en' ? enDocMeta : zhDocMeta;
  return meta[slug as keyof typeof meta]?.title;
}

/** Home → Docs → the guide, using the same labels and URLs as the site navigation. */
function breadcrumbList(page: PageDescription, url: string) {
  if (!page.path.startsWith('/docs/')) return undefined;
  const slug = page.path.slice('/docs/'.length);
  if (slug.includes('/') || !docCatalog.some((entry) => entry.slug === slug))
    return undefined;
  const labels = breadcrumbLabels[page.locale];
  const title = docTitle(page.locale, slug) ?? page.title;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: labels.home,
        item: PUBLIC_SITE_ORIGIN + localizePath(page.locale, '/'),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: labels.docs,
        item:
          PUBLIC_SITE_ORIGIN +
          localizePath(page.locale, '/docs/introduction'),
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: title,
        item: url,
      },
    ],
  };
}

/**
 * The FAQ page's questions and answers, taken from the same MDX source that
 * renders the visible copy, so search results and the page cannot drift apart.
 */
function faqPage(page: PageDescription, url: string) {
  if (page.path !== '/docs/faq') return undefined;
  return {
    '@type': 'FAQPage',
    description: page.description,
    inLanguage: page.locale,
    url,
    isPartOf: site(page.locale),
    mainEntity: faqEntries(page.locale).map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

/** Structured data for one page: what it is, where it sits and which site it belongs to. */
export function structuredData(page: PageDescription): Record<string, unknown> {
  if (page.path === '/') return home(page);
  const url = PUBLIC_SITE_ORIGIN + localizePath(page.locale, page.path);
  const shared = {
    description: page.description,
    inLanguage: page.locale,
    url,
    isPartOf: site(page.locale),
  };
  const primary =
    page.type === 'article'
      ? {
          '@type': 'TechArticle',
          ...shared,
          headline: page.title,
          mainEntityOfPage: url,
        }
      : { '@type': 'WebPage', ...shared, name: page.title };
  const graph: Record<string, unknown>[] = [primary];
  const breadcrumb = breadcrumbList(page, url);
  if (breadcrumb) graph.push(breadcrumb);
  const faq = faqPage(page, url);
  if (faq) graph.push(faq);
  return { '@context': context, '@graph': graph };
}
