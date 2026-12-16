import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { CodeBlock } from './code-block.tsx';

const installSnippet = `bun add heroui-editor`;

const stylesSnippet = `@import "tailwindcss";
@import "@heroui/styles";
@import "heroui-editor/styles.css";`;

const editorSnippet = `import { Editor } from 'heroui-editor';

export function Note() {
  return <Editor ariaLabel="Note" className="h-56" />;
}`;

function Step({
  title,
  body,
  code,
}: {
  title: string;
  body: string;
  code: string;
}) {
  return (
    <div>
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="mt-1.5 text-sm leading-6 text-muted">{body}</p>
      <div className="mt-3">
        <CodeBlock>
          <code>{code}</code>
        </CodeBlock>
      </div>
    </div>
  );
}

export function QuickStartSection() {
  return (
    <section
      id="quick-start"
      className="border-t border-separator py-16 sm:py-24"
      aria-labelledby="quick-start-title"
    >
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="max-w-md">
          <h2
            id="quick-start-title"
            className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
          >
            Quick start
          </h2>
          <p className="mt-5 text-base leading-7 text-muted">
            The MIT core is published on npm as{' '}
            <code className="font-mono text-sm">heroui-editor</code>. Install
            it, load the styles and render an editor. Copy the layout or toolbar
            source from the registry when you want to edit them in your app.
          </p>
          <Link
            href="/docs/installation"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline hover:underline-offset-4"
          >
            Read the installation guide
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <div className="min-w-0 space-y-7">
          <Step
            title="1. Install the core"
            body="From your React app directory, with React 19, HeroUI v3 and Tailwind CSS v4 installed."
            code={installSnippet}
          />
          <Step
            title="2. Load the styles"
            body="Keep these imports in order in the stylesheet Tailwind processes. If Tailwind and HeroUI are already imported, add the final line."
            code={stylesSnippet}
          />
          <Step
            title="3. Render an editor"
            body="Give the editor a height. It creates its own Lexical instance and includes the toolbar, slash menu and floating toolbar."
            code={editorSnippet}
          />
        </div>
      </div>
    </section>
  );
}
