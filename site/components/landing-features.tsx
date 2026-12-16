import {
  ArrowUpRight,
  Blocks,
  Code2,
  Keyboard,
  MousePointer2,
  Palette,
  TextCursorInput,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';

const snippetClass =
  'overflow-x-auto whitespace-pre font-mono text-[11px] leading-5 text-muted';

const features: {
  icon: typeof Blocks;
  title: string;
  body: string;
  href: string;
  preview: ReactNode;
}[] = [
  {
    icon: Blocks,
    title: 'A document made of blocks',
    body: 'Headings, lists, checklists, quotes, code, and dividers. A home for more than plain text.',
    href: '/docs/blocks',
    preview: (
      <div className="space-y-2.5">
        <div className="grid grid-cols-[1.4fr_0.8fr] overflow-hidden rounded-lg border border-separator text-[11px]">
          <span className="border-e border-b border-separator bg-surface px-2 py-1.5 font-medium">
            Task
          </span>
          <span className="border-b border-separator bg-surface px-2 py-1.5 font-medium">
            Owner
          </span>
          <span className="border-e border-separator px-2 py-1.5">
            Mobile layout
          </span>
          <span className="px-2 py-1.5 text-muted">Leo</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted">
          <span className="grid size-3.5 place-items-center rounded border border-accent bg-accent text-[9px] text-accent-foreground">
            ✓
          </span>
          Check the shortcuts
        </div>
      </div>
    ),
  },
  {
    icon: Keyboard,
    title: 'Stay on the keyboard',
    body: 'Markdown shortcuts, slash commands, and familiar formatting keys keep ideas moving.',
    href: '/docs/keyboard-shortcuts',
    preview: (
      <pre className={snippetClass}>
        {`# Release notes
- [x] Check the shortcuts
/table ↵`}
      </pre>
    ),
  },
  {
    icon: MousePointer2,
    title: 'Controls where you need them',
    body: 'A formatting toolbar, a selection toolbar, and a block gutter. Use the parts that fit.',
    href: '/docs/toolbar',
    preview: (
      <pre className={snippetClass}>
        {`<Editor
  toolbar={<FormatToolbar />}
  statusBar
/>`}
      </pre>
    ),
  },
  {
    icon: Palette,
    title: 'Your theme, all the way through',
    body: 'HeroUI components and tokens, from the first paragraph to the last menu. Light and dark included.',
    href: '/docs/theming',
    preview: (
      <pre className={snippetClass}>
        {`@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";`}
      </pre>
    ),
  },
  {
    icon: Code2,
    title: 'Keep your content portable',
    body: 'Save Lexical JSON or move documents through Markdown and HTML import and export.',
    href: '/docs/content-state',
    preview: (
      <pre className={snippetClass}>
        {`const markdown = exportMarkdown(editor);
const json = editor.getEditorState().toJSON();
importMarkdown(editor, markdown);`}
      </pre>
    ),
  },
  {
    icon: TextCursorInput,
    title: 'Room for your own ideas',
    body: 'Start with the Editor component, then compose your own controls with Lexical extensions.',
    href: '/docs/extensions',
    preview: (
      <pre className={snippetClass}>
        {`<Editor
  mentions={[{ id: 'mina', name: 'Mina' }]}
  textPatterns
  embeds
/>`}
      </pre>
    ),
  },
];

export function LandingFeatures() {
  return (
    <section
      className="border-t border-separator py-16 sm:py-24"
      aria-labelledby="features-title"
    >
      <div className="max-w-2xl">
        <h2
          id="features-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          Everything a writing surface should feel like.
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">
          Familiar to write in. Flexible to build with. Each card links to the
          docs; browse examples for live editors.
        </p>
      </div>
      <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, body, href, preview }) => (
          <article key={title} className="flex min-w-0 flex-col">
            <div className="mb-5 flex min-h-[132px] flex-col justify-center overflow-hidden rounded-xl border border-separator bg-surface-secondary/40 p-4">
              {preview}
            </div>
            <Icon
              aria-hidden="true"
              className="mb-3 size-4 text-muted"
              strokeWidth={1.5}
            />
            <Link
              href={href}
              className="group inline-flex items-start justify-between gap-2 text-base font-medium outline-offset-4"
            >
              {title}
              <ArrowUpRight
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted transition-colors group-hover:text-foreground"
              />
            </Link>
            <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            <Link
              href="/examples"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline hover:underline-offset-4"
            >
              Try live examples
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
