import type { Locale } from '../i18n/config.ts';
import { localizePath } from '../i18n/config.ts';
import { siteMessages } from '../i18n/locale-data.ts';
import { formatMessage } from '../i18n/provider.tsx';

const DOCS_ORIGIN = 'https://heroui-editor.tszones.com';

export const pagePath = (
  slug: string,
  template: boolean,
  templateIndex = false,
  examples = false
) =>
  examples
    ? `/examples/${slug}`.replace(/\/$/, '')
    : template
      ? templateIndex
        ? '/blocks'
        : `/blocks/${slug}`
      : `/docs/${slug}`;

export const docPublicUrl = (
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false,
  examples = false
) =>
  `${DOCS_ORIGIN}${localizePath(
    locale,
    pagePath(slug, template, templateIndex, examples)
  )}`;

export const docAssistantPrompt = (
  title: string,
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false,
  examples = false
) =>
  formatMessage(siteMessages(locale).pageHeader.assistantPrompt, {
    title,
    url: docPublicUrl(slug, locale, template, templateIndex, examples),
  });

const assistantUrl = (
  base: string,
  title: string,
  slug: string,
  locale: Locale,
  template: boolean,
  templateIndex: boolean,
  examples: boolean
) =>
  `${base}${encodeURIComponent(
    docAssistantPrompt(title, slug, locale, template, templateIndex, examples)
  )}`;

export const openInChatGptUrl = (
  title: string,
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false,
  examples = false
) =>
  assistantUrl(
    'https://chatgpt.com/?q=',
    title,
    slug,
    locale,
    template,
    templateIndex,
    examples
  );

export const openInClaudeUrl = (
  title: string,
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false,
  examples = false
) =>
  assistantUrl(
    'https://claude.ai/new?q=',
    title,
    slug,
    locale,
    template,
    templateIndex,
    examples
  );
