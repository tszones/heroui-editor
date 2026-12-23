import { version } from '../../package.json';
import { offerOnSale } from '../lib/offer.ts';
import { PUBLIC_SITE_ORIGIN } from '../lib/site-origin.ts';
import { type Locale, localizePath } from './config.ts';

export type PageDescription = {
  title: string;
  description: string;
  locale: Locale;
  /** Unprefixed site path. */
  path: string;
  type: 'website' | 'article';
};

const context = 'https://schema.org';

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

/** Structured data for one page: what it is and which site it belongs to. */
export function structuredData(page: PageDescription): Record<string, unknown> {
  if (page.path === '/') return home(page);
  const url = PUBLIC_SITE_ORIGIN + localizePath(page.locale, page.path);
  const shared = {
    '@context': context,
    description: page.description,
    inLanguage: page.locale,
    url,
    isPartOf: site(page.locale),
  };
  return page.type === 'article'
    ? {
        ...shared,
        '@type': 'TechArticle',
        headline: page.title,
        mainEntityOfPage: url,
      }
    : { ...shared, '@type': 'WebPage', name: page.title };
}
