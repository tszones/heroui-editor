import type { Locale } from '../i18n/config.ts';
import { localizePath } from '../i18n/config.ts';
import { messages } from '../i18n/messages/index.ts';
import { formatMessage } from '../i18n/provider.tsx';

const DOCS_ORIGIN = 'https://heroui-editor.tszones.com';

export const pagePath = (
  slug: string,
  template: boolean,
  templateIndex = false
) =>
  template ? (templateIndex ? '/blocks' : `/blocks/${slug}`) : `/docs/${slug}`;

export const docPublicUrl = (
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false
) =>
  `${DOCS_ORIGIN}${localizePath(
    locale,
    pagePath(slug, template, templateIndex)
  )}`;

export const docAssistantPrompt = (
  title: string,
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false
) =>
  formatMessage(messages[locale].pageHeader.assistantPrompt, {
    title,
    url: docPublicUrl(slug, locale, template, templateIndex),
  });

const assistantUrl = (
  base: string,
  title: string,
  slug: string,
  locale: Locale,
  template: boolean,
  templateIndex: boolean
) =>
  `${base}${encodeURIComponent(
    docAssistantPrompt(title, slug, locale, template, templateIndex)
  )}`;

export const openInChatGptUrl = (
  title: string,
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false
) =>
  assistantUrl(
    'https://chatgpt.com/?q=',
    title,
    slug,
    locale,
    template,
    templateIndex
  );

export const openInClaudeUrl = (
  title: string,
  slug: string,
  locale: Locale = 'en',
  template = false,
  templateIndex = false
) =>
  assistantUrl(
    'https://claude.ai/new?q=',
    title,
    slug,
    locale,
    template,
    templateIndex
  );
