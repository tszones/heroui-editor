import {
  shareImageKind,
  shareImagePath,
  shareImageSize,
} from '../lib/share-image.ts';
import { PUBLIC_SITE_ORIGIN } from '../lib/site-origin.ts';
import { localeOgLocale, locales, localizePath } from './config.ts';
import { useI18n } from './provider.tsx';

export type SeoProps = {
  title: string;
  description: string;
  type?: 'website' | 'article';
  noindex?: boolean;
};

/**
 * Head tags for one page. React moves them into `<head>`, both when the page is
 * written to HTML during the build and when a visitor changes pages.
 */
export function Seo({
  title,
  description,
  type = 'website',
  noindex = false,
}: SeoProps) {
  const { locale, path, t } = useI18n();
  if (noindex)
    return (
      <>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="robots" content="noindex" />
      </>
    );
  const url = PUBLIC_SITE_ORIGIN + localizePath(locale, path);
  const kind = shareImageKind(path);
  const image = PUBLIC_SITE_ORIGIN + shareImagePath(kind, locale);
  const imageAlt = t.shareImage[kind];
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {locales.map((target) => (
        <link
          key={target}
          rel="alternate"
          hrefLang={target}
          href={PUBLIC_SITE_ORIGIN + localizePath(target, path)}
        />
      ))}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={PUBLIC_SITE_ORIGIN + localizePath('en', path)}
      />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="HeroUI Editor" />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content={String(shareImageSize.width)} />
      <meta
        property="og:image:height"
        content={String(shareImageSize.height)}
      />
      <meta property="og:image:alt" content={imageAlt} />
      <meta property="og:locale" content={localeOgLocale[locale]} />
      {locales
        .filter((target) => target !== locale)
        .map((target) => (
          <meta
            key={target}
            property="og:locale:alternate"
            content={localeOgLocale[target]}
          />
        ))}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={imageAlt} />
    </>
  );
}
