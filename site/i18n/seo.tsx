import { useLayoutEffect } from 'react';
import {
  type Locale,
  localeOgLocale,
  locales,
  localizePath,
} from './config.ts';
import { useI18n } from './provider.tsx';

const FALLBACK_ORIGIN = 'https://heroui-editor.tszones.com';

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`
  );
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.setAttribute('content', content);
}

function setLink(rel: string, href: string, hreflang?: string) {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let element = document.head.querySelector<HTMLLinkElement>(selector);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    if (hreflang) element.setAttribute('hreflang', hreflang);
    document.head.append(element);
  }
  element.setAttribute('href', href);
}

export type SeoProps = {
  title: string;
  description: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
};

function defaultJsonLd(
  title: string,
  description: string,
  locale: Locale,
  url: string,
  type: 'website' | 'article',
  localePath: string
) {
  if (type === 'article')
    return {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: title,
      description,
      inLanguage: locale,
      url,
      mainEntityOfPage: url,
      isPartOf: {
        '@type': 'WebSite',
        name: 'HeroUI Editor',
        url: url.replace(localePath, '/'),
      },
    };
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'HeroUI Editor',
    description,
    inLanguage: locale,
    url,
  };
}

const MANAGED_SELECTOR = [
  'meta[name]',
  'meta[property]',
  'link[rel="canonical"]',
  'link[rel="alternate"][hreflang]',
  'script#site-jsonld',
].join(',');

type HeadSnapshot = {
  title: string;
  elements: Array<{
    element: Element;
    attributes: Array<[string, string]>;
    text: string | null;
  }>;
};

function captureHead(): HeadSnapshot {
  return {
    title: document.title,
    elements: Array.from(document.head.querySelectorAll(MANAGED_SELECTOR)).map(
      (element) => ({
        element,
        attributes: Array.from(element.attributes).map((attribute) => [
          attribute.name,
          attribute.value,
        ]),
        text: element.textContent,
      })
    ),
  };
}

function restoreHead(snapshot: HeadSnapshot): void {
  const saved = new Set(snapshot.elements.map(({ element }) => element));
  for (const element of Array.from(
    document.head.querySelectorAll(MANAGED_SELECTOR)
  )) {
    if (!saved.has(element)) element.remove();
  }
  for (const { element, attributes, text } of snapshot.elements) {
    for (const attribute of Array.from(element.attributes))
      element.removeAttribute(attribute.name);
    for (const [name, value] of attributes) element.setAttribute(name, value);
    if (text !== null) element.textContent = text;
    if (!element.parentNode) document.head.append(element);
  }
  document.title = snapshot.title;
}

export function applySeo(props: SeoProps, locale: Locale, path: string): void {
  const origin =
    typeof window === 'undefined' ? FALLBACK_ORIGIN : window.location.origin;
  const localePath = localizePath(locale, path);
  const canonical = origin + localePath;
  const image = origin + '/og-image.png';
  document.title = props.title;
  setMeta('name', 'description', props.description);
  setMeta('property', 'og:title', props.title);
  setMeta('property', 'og:description', props.description);
  setMeta('property', 'og:type', props.type ?? 'website');
  setMeta('property', 'og:site_name', 'HeroUI Editor');
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:image', image);
  setMeta('property', 'og:locale', localeOgLocale[locale]);
  setMeta(
    'property',
    'og:locale:alternate',
    localeOgLocale[locale === 'en' ? 'zh-CN' : 'en']
  );
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', props.title);
  setMeta('name', 'twitter:description', props.description);
  setMeta('name', 'twitter:image', image);
  setLink('canonical', canonical);
  for (const target of locales)
    setLink('alternate', origin + localizePath(target, path), target);
  setLink('alternate', origin + localizePath('en', path), 'x-default');
  const robots = document.head.querySelector<HTMLMetaElement>(
    'meta[name="robots"]'
  );
  if (props.noindex) {
    setMeta('name', 'robots', 'noindex');
  } else if (robots) {
    robots.remove();
  }
  const jsonLd =
    props.jsonLd ??
    defaultJsonLd(
      props.title,
      props.description,
      locale,
      canonical,
      props.type ?? 'website',
      localePath
    );
  const existing = document.getElementById('site-jsonld');
  let script: HTMLScriptElement;
  if (existing instanceof HTMLScriptElement) {
    script = existing;
  } else {
    script = document.createElement('script');
    script.id = 'site-jsonld';
    script.type = 'application/ld+json';
    document.head.append(script);
  }
  script.textContent = JSON.stringify(jsonLd);
}

let activeSeoOwner: symbol | null = null;

/** Keeps head metadata in sync with the active route and locale after commit. */
export function Seo(props: SeoProps) {
  const { locale, path } = useI18n();
  const jsonLdKey = props.jsonLd ? JSON.stringify(props.jsonLd) : '';
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    const owner = Symbol('seo');
    activeSeoOwner = owner;
    const snapshot = captureHead();
    applySeo(props, locale, path);
    return () => {
      if (activeSeoOwner !== owner) return;
      restoreHead(snapshot);
      activeSeoOwner = null;
    };
  }, [
    props.title,
    props.description,
    props.type,
    props.noindex,
    jsonLdKey,
    locale,
    path,
  ]);
  return null;
}
