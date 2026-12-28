import { type ComponentProps, lazy } from 'react';
import { useI18n } from '../../i18n/provider.tsx';
import { docContent } from '../../lib/doc-content.ts';
import type { DocSlug } from '../../lib/doc-icons.ts';
import { useLibrary } from '../../ui/library.ts';
import { LibraryGuide } from '../library-guide.tsx';
import { ProjectButton } from '../project/project-buttons.tsx';
import { CodeBlock } from '../code-block.tsx';
import { AgentPrompts } from '../docs/agent-prompts.tsx';
import { Framework, Frameworks } from '../docs/frameworks.tsx';
import { LibraryMigration } from './library-migration.tsx';
import { MdxHeading } from '../docs/mdx-heading.tsx';
import { PmTabs } from '../docs/pm-tabs.tsx';
import { mdxComponents } from '../mdx.tsx';

// Only the guides that show an editor download it. The pages that read like a
// handbook without live demos keep the smaller bundle.
const DocumentExample = lazy(async () => ({
  default: (await import('../docs/document-example.tsx')).DocumentExample,
}));
const RecipeDemo = lazy(async () => ({
  default: (await import('../docs/recipe-demo.tsx')).RecipeDemo,
}));
const RegistryDemo = lazy(async () => ({
  default: (await import('../docs/registry-demo.tsx')).RegistryDemo,
}));
const MigrateTool = lazy(async () => ({
  default: (await import('../migrate/migrate-tool.tsx')).MigrateTool,
}));
const BlockGallery = lazy(async () => ({
  default: (await import('../showcase/block-gallery.tsx')).BlockGallery,
}));
const Preview = lazy(async () => ({
  default: (await import('../docs/preview.tsx')).Preview,
}));

const ShadcnStart = lazy(() => import('./shadcn-start.tsx'));
const components = {
  ...mdxComponents,
  pre: CodeBlock,
  table: (props: ComponentProps<'table'>) => (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to reach wide tables.
    <div className="docs-table-scroll my-6 overflow-x-auto" tabIndex={0}>
      <table {...props} />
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
  const library = useLibrary();
  const Content = docContent(locale, slug);
  if (slug === 'installation' && library === 'shadcn') return <ShadcnStart />;
  return <>
    {slug === 'installation' ? <ProjectButton action="download" load={async page => {
      const [{siteProject},{default:app}] = await Promise.all([import('../project/project-source.ts'),import('../../../examples/vite/src/app.tsx?raw')]);
      return siteProject(page,{app});
    }}/> : library === 'shadcn' && slug.startsWith('migrate') ? <LibraryMigration /> : <LibraryGuide commercial={slug.startsWith('pro-')} />}
    <Content components={components} />
  </>;
}
