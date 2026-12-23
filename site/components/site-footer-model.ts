import type { Messages } from '../i18n/messages/index.ts';

export type FooterItem = {
  href: string;
  label: string;
  kind: 'route' | 'file' | 'external';
};

function item(
  href: string,
  label: string,
  kind: FooterItem['kind']
): FooterItem {
  return { href, label, kind };
}

export function footerModel(t: Messages): {
  groups: { title: string; items: FooterItem[] }[];
  legal: FooterItem[];
} {
  return {
    groups: [
      {
        title: t.footer.groups.product,
        items: [
          item('/components', t.header.nav.components, 'route'),
          item('/templates', t.header.nav.templates, 'route'),
          item('/examples', t.footer.examples, 'route'),
          item('/playground', t.footer.playground, 'route'),
          item('/themes', t.themes.nav, 'route'),
          item('/word-to-markdown', t.markdownTool.title, 'route'),
          item('/pricing', t.header.nav.pricing, 'route'),
        ],
      },
      {
        title: t.footer.groups.resources,
        items: [
          item('/docs/introduction', t.footer.documentation, 'route'),
          item('/docs/compare', t.footer.compare, 'route'),
          item('/docs/how-we-test', t.footer.howWeTest, 'route'),
          item('/docs/ai-tools', t.footer.aiTools, 'route'),
          item('/feedback', t.feedback.title, 'route'),
          item('/llms.txt', t.footer.llms, 'file'),
          item(
            'https://github.com/tszones/heroui-editor',
            'GitHub',
            'external'
          ),
        ],
      },
    ],
    legal: [
      item('/terms', t.footer.terms, 'route'),
      item('/privacy', t.footer.privacy, 'route'),
      item('/licenses/NOTICE.txt', t.footer.licenses, 'file'),
      item(
        'https://heroui.com/docs/react/getting-started/quick-start',
        'HeroUI',
        'external'
      ),
    ],
  };
}
