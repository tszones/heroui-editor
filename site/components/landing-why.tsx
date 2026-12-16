import { ArrowRight } from 'lucide-react';
import { Link } from 'wouter';

const reasons = [
  {
    title: 'Lexical keeps the document model.',
    body: 'Headings, tables, checklists, history and Markdown/HTML conversion share one Lexical state. Export JSON or Markdown when content needs to move.',
    href: '/docs/content-state',
    linkLabel: 'Content and state',
  },
  {
    title: 'React Aria handles interactions.',
    body: 'Menus, dialogs, tooltips and toolbar controls use React Aria interactions, so keyboard and focus behavior come from the same primitives as HeroUI.',
    href: '/docs/toolbar',
    linkLabel: 'Toolbar controls',
  },
  {
    title: 'HeroUI tokens carry the appearance.',
    body: 'Controls and document styles read HeroUI semantic tokens in light and dark themes. There is no second design system to override.',
    href: '/docs/theming',
    linkLabel: 'Theming',
  },
  {
    title: 'The toolbar source is yours.',
    body: 'Copy basic-editor.tsx and format-toolbar.tsx into your app. Edit the button list, and package updates leave your files alone.',
    href: '/docs/source-registry',
    linkLabel: 'Source registry',
  },
];

export function WhySection() {
  return (
    <section
      id="why"
      className="border-t border-separator py-16 sm:py-24"
      aria-labelledby="why-title"
    >
      <div className="max-w-2xl">
        <h2
          id="why-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          Built for the stack you already use.
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">
          Lexical for the document, React Aria for controls, HeroUI for tokens.
          Each piece is inspectable in the docs and live examples.
        </p>
      </div>
      <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {reasons.map((reason) => (
          <article
            key={reason.title}
            className="border-t border-separator pt-5"
          >
            <h3 className="text-base font-medium">{reason.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{reason.body}</p>
            <Link
              href={reason.href}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline hover:underline-offset-4"
            >
              {reason.linkLabel}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
