import type { ComponentProps } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { docContent } from '../../lib/doc-content.ts';
import type { DocSlug } from '../../lib/doc-icons.ts';
import { CodeBlock } from '../code-block.tsx';
import { AgentPrompts } from '../docs/agent-prompts.tsx';
import { DocumentExample } from '../docs/document-example.tsx';
import { Framework, Frameworks } from '../docs/frameworks.tsx';
import { MdxHeading } from '../docs/mdx-heading.tsx';
import { PmTabs } from '../docs/pm-tabs.tsx';
import { Preview } from '../docs/preview.tsx';
import { RecipeDemo } from '../docs/recipe-demo.tsx';
import { RegistryDemo } from '../docs/registry-demo.tsx';
import { mdxComponents } from '../mdx.tsx';
import { MigrateTool } from '../migrate/migrate-tool.tsx';
import { BlockGallery } from '../showcase/block-gallery.tsx';

const components = {
  ...mdxComponents,
  pre: CodeBlock,
  table: (props: ComponentProps<'table'>) => (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to reach wide tables.
    <div className="docs-table-scroll my-6 overflow-x-auto" tabIndex={0}>
      <table className="max-sm:[&_:is(th,td):last-child]:min-w-56" {...props} />
    </div>
  ),
  h2: (props: ComponentProps<'h2'>) => <MdxHeading level={2} {...props} />,
  h3: (props: ComponentProps<'h3'>) => <MdxHeading level={3} {...props} />,
  AgentPrompts,
  DocumentExample,
  BlockGallery,
  Framework,
  Frameworks,
  MigrateTool,
  PmTabs,
  Preview,
  RecipeDemo,
  RegistryDemo,
};

export function DocsContent({ slug }: { slug: DocSlug }) {
  const { locale } = useI18n();
  const Content = docContent(locale, slug);
  return <Content components={components} />;
}
