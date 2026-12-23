import { agentPrompts } from '../lib/agent-prompts.ts';
import { blockCatalog } from '../lib/block-catalog.ts';
import { isStyleId } from '../lib/component-styles.ts';
import { type DocGroup, docCatalog } from '../lib/doc-catalog.ts';
import { exampleCatalog } from '../lib/example-catalog.ts';
import { exampleCategories } from '../lib/example-entry.ts';
import { registryItems } from '../lib/registry-catalog.ts';
import { isTemplateId, templateTitle } from '../lib/template-groups.ts';
import type { Locale } from './config.ts';
import { siteMessages } from './locale-data.ts';

export function localizedDocCatalog(locale: Locale) {
  const meta = siteMessages(locale).docMeta;
  return docCatalog.map((page) => ({
    ...page,
    title: meta[page.slug].title,
    description: meta[page.slug].description,
  }));
}

export function localizedDocGroup(locale: Locale, group: DocGroup): string {
  return siteMessages(locale).docGroups[group];
}

export function localizedExamples(locale: Locale) {
  const meta = siteMessages(locale).exampleMeta;
  return exampleCatalog.map((entry) => ({
    ...entry,
    title: meta[entry.id as keyof typeof meta].title,
    description: meta[entry.id as keyof typeof meta].description,
  }));
}

export function localizedExamplesInSidebarOrder(locale: Locale) {
  const examples = localizedExamples(locale);
  return exampleCategories.flatMap((category) =>
    examples.filter((entry) => entry.category === category)
  );
}

export type LocalizedBlockEntry = {
  id: string;
  access: 'free' | 'retired';
  title: string;
  description: string;
};

export function localizedBlocks(locale: Locale): LocalizedBlockEntry[] {
  const meta = siteMessages(locale).blockMeta;
  return blockCatalog.map((entry) => {
    const copy = meta[entry.id];
    return {
      id: entry.id,
      access: entry.access,
      title: copy.title,
      description: copy.description,
    };
  });
}

/** The templates the site offers; retired demos only open by address. */
export function localizedTemplates(locale: Locale): LocalizedBlockEntry[] {
  return localizedBlocks(locale).filter((entry) => entry.access === 'free');
}

export function localizedRegistryMeta(locale: Locale, name: string) {
  const meta = siteMessages(locale).registryMeta;
  return meta[name as keyof typeof meta];
}

export function localizedAgentPrompts(locale: Locale) {
  const meta = siteMessages(locale).agentPromptsMeta;
  return agentPrompts.map((prompt) => ({
    ...prompt,
    title: meta[prompt.id].title,
    text: meta[prompt.id].text,
  }));
}

export function localizedRegistryItems(locale: Locale) {
  const { componentStyles, registryMeta, templateStyles } =
    siteMessages(locale);
  return registryItems.map((item) => {
    if (isStyleId(item.name))
      return {
        ...item,
        title: componentStyles.names[item.name],
        description: componentStyles.descriptions[item.name],
      };
    if (isTemplateId(item.name))
      return {
        ...item,
        title: templateTitle(item.name, templateStyles),
        description: templateStyles.descriptions[item.name],
      };
    const { title, description } = registryMeta[item.name];
    return { ...item, title, description };
  });
}
