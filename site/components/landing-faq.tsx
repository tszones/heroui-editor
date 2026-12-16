import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';

const faqs: { question: string; answer: ReactNode }[] = [
  {
    question: 'Is HeroUI Editor open source?',
    answer: (
      <>
        The editor code is MIT-licensed and the core package is published on npm
        as <code className="font-mono text-[0.9em]">heroui-editor</code>, with
        its MIT source included. The editable toolbar, layout and free block
        source are available through the source registry. The documentation
        presentation includes Apache-2.0 HeroUI adaptations noted in{' '}
        <Link
          href="/licenses/NOTICE.txt"
          className="text-accent hover:underline"
        >
          the notices
        </Link>
        .
      </>
    ),
  },
  {
    question: 'How do I install the editor?',
    answer: (
      <>
        Install the core with{' '}
        <code className="font-mono text-[0.9em]">bun add heroui-editor</code> or
        your package manager, then import{' '}
        <code className="font-mono text-[0.9em]">heroui-editor/styles.css</code>{' '}
        after Tailwind and HeroUI. The{' '}
        <Link href="/docs/installation" className="text-accent hover:underline">
          installation guide
        </Link>{' '}
        covers styles and TypeScript settings; the{' '}
        <Link
          href="/docs/source-registry"
          className="text-accent hover:underline"
        >
          source registry
        </Link>{' '}
        copies editable files into your app with the shadcn CLI.
      </>
    ),
  },
  {
    question: 'What stack do I need?',
    answer: (
      <>
        React 19, Tailwind CSS v4 and HeroUI v3 (
        <code className="font-mono text-[0.9em]">@heroui/react</code> and{' '}
        <code className="font-mono text-[0.9em]">@heroui/styles</code>). The
        editor uses Lexical 0.54. Strict TypeScript projects may need
        ES2023.Intl and ESNext.Disposable in their lib list; see{' '}
        <Link href="/docs/installation" className="text-accent hover:underline">
          installation
        </Link>
        .
      </>
    ),
  },
  {
    question: 'How is this different from Tiptap, BlockNote or Lexical?',
    answer: (
      <>
        It is built directly on Lexical with HeroUI v3 controls and React Aria
        interactions. Lexical is the document engine here, not a separate
        product layer; Tiptap and BlockNote each bring their own extension and
        UI layers. If your app already uses Lexical and HeroUI, you keep both
        and edit the toolbar source in your repo. See the{' '}
        <Link href="/docs/roadmap" className="text-accent hover:underline">
          roadmap
        </Link>{' '}
        for what works today.
      </>
    ),
  },
  {
    question: 'Can I use it commercially, and what does Blocks Pro add?',
    answer: (
      <>
        The MIT core can be used in commercial apps. Blocks Pro is a planned
        one-time $29 license per developer for additional workflow source,
        integration guides and tests, with 12 months of updates. It is preview
        only; sales have not opened. See{' '}
        <Link href="/pricing" className="text-accent hover:underline">
          pricing
        </Link>
        .
      </>
    ),
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      className="border-t border-separator py-16 sm:py-24"
      aria-labelledby="faq-title"
    >
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="max-w-md">
          <h2
            id="faq-title"
            className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
          >
            Questions before you install
          </h2>
          <p className="mt-4 text-base leading-7 text-muted">
            Short answers with links to the source of each fact.
          </p>
        </div>
        <div className="min-w-0 border-b border-separator">
          {faqs.map((item) => (
            <details
              key={item.question}
              className="group border-t border-separator py-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
                {item.question}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="mt-3 max-w-2xl text-sm leading-6 text-muted">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
