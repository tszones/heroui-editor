import { account } from './account.ts';
import { playground } from './playground.ts';

export const pages = {
  examples: {
    title: 'Examples',
    description:
      'Try a feature in a live editor, then open View code to copy its React component.',
    metaDescription:
      'Try live HeroUI Editor examples and copy their React source: tables, code blocks, Mermaid diagrams, embeds and more.',
    searchLabel: 'Search examples',
    searchPlaceholder: 'Search examples…',
    searchClear: 'Clear example search',
    emptyMatch: 'No examples match “{query}”.',
    clearSearch: 'Clear search',
    showing: 'Showing {shown} of {total} examples{matching}.',
    matching: ' matching “{query}”',
    docsLink: 'Read the documentation',
    openPlayground: 'Open in Playground',
    blocksGuideLink: 'Blocks and formatting guide',
    templatesLink: 'Browse templates',
    categories: {
      All: 'All',
      Writing: 'Writing',
      Formatting: 'Formatting',
      Blocks: 'Blocks',
      Document: 'Document',
    },
  },
  templates: {
    title: 'Templates',
    description:
      'Copy a free React component or try a preview of a Blocks Pro workflow.',
    metaDescription:
      'Free editor templates and public previews of Blocks Pro workflows.',
    pageTitle: '{title} | Templates | HeroUI Editor',
    freeSource: 'Free source',
    proPreviews: 'Pro previews',
    plannedLabel: 'Planned',
    backToTemplates: 'All templates',
    withCorePackage:
      'With the [core package](/docs/installation) installed, add this file from the [source registry](/docs/source-registry).',
    seePricing: 'See pricing',
    openPlayground: 'Open in Playground',
    tryOtherPro: 'Try another Pro preview',
  },
  pricing: {
    pageTitle: 'Pricing | HeroUI Editor',
    title: 'Pricing',
    description:
      'Start with the free editor. Blocks Pro adds complete workflows you can adapt to your app.',
    metaDescription:
      'The MIT editor core is free. Blocks Pro is $29 one-time per developer with both workflow source packs, guides and tests.',
    core: {
      name: 'Editor core',
      price: 'Free',
      body: 'Use the editor, conversions and editable toolbar in commercial apps under MIT. Install heroui-editor from npm.',
      cta: 'Explore the free source',
    },
    pro: {
      name: 'Blocks Pro',
      priceNote: 'one-time payment per developer',
      body: 'Source code, integration guides and tests for both workflows, with 12 months of updates. After purchase, install and update with the heroui-editor-pro CLI.',
      cta: 'Try a Pro preview',
    },
    license: {
      title: 'Blocks Pro license',
      whoPays: 'Who pays',
      whoPaysBody:
        'One license per developer with source access. No fees per document or end user.',
      commercialUse: 'Commercial use',
      commercialUseBody:
        'Ship multiple apps. You can’t resell or redistribute the source as a template.',
      updates: 'Updates',
      updatesBody:
        'Includes 12 months of updates. Keep those versions indefinitely. No automatic renewal.',
      support: 'Support',
      supportEmail: 'support@tszones.com',
    },
  },
  account,
  playground,
};
