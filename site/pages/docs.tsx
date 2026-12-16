import type { ComponentProps } from 'react';

import { CodeBlock } from '../components/code-block.tsx';
import { AgentPrompts } from '../components/docs/agent-prompts.tsx';
import { DocumentExample } from '../components/docs/document-example.tsx';
import { MdxHeading } from '../components/docs/mdx-heading.tsx';
import { PmTabs } from '../components/docs/pm-tabs.tsx';
import { Preview } from '../components/docs/preview.tsx';
import { RegistryDemo } from '../components/docs/registry-demo.tsx';
import { DocsShell } from '../components/docs-shell.tsx';
import { mdxComponents } from '../components/mdx.tsx';
import { BlockGallery } from '../components/showcase/block-gallery.tsx';
import { getDocPage } from '../lib/docs.ts';
import { NotFoundPage } from './not-found.tsx';

const components = {
  ...mdxComponents,
  pre: CodeBlock,
  table: (props: ComponentProps<'table'>) => (
    <div className="my-6 overflow-x-auto">
      <table {...props} />
    </div>
  ),
  h2: (props: ComponentProps<'h2'>) => <MdxHeading level={2} {...props} />,
  h3: (props: ComponentProps<'h3'>) => <MdxHeading level={3} {...props} />,
  AgentPrompts,
  DocumentExample,
  BlockGallery,
  PmTabs,
  Preview,
  RegistryDemo,
};

export function DocsPage({ slug }: { slug?: string }) {
  const page = getDocPage(slug);
  if (!page) return <NotFoundPage />;

  const Content = page.content;

  return (
    <DocsShell key={page.slug} page={page}>
      <title>{`${page.title} — HeroUI Editor`}</title>
      <Content components={components} />
    </DocsShell>
  );
}
