'use client';

import { EmptyDocument } from 'heroui-editor';

export interface EmptyTemplate {
  title: string;
  /** Markdown that fills the page. */
  content: string;
}

/** Replace these with your own, or pass `templates`. */
const samples: EmptyTemplate[] = [
  {
    title: 'Meeting notes',
    content:
      '# Meeting notes\n\n## Decisions\n\n- \n\n## Next steps\n\n- [ ] Send the summary\n- [ ] Book the next date\n',
  },
  {
    title: 'Weekly plan',
    content:
      '# This week\n\n- [ ] Most important thing\n- [ ] Second thing\n- [ ] Something small\n\n## Later\n\n- \n',
  },
  {
    title: 'Project brief',
    content:
      '# Project brief\n\n> The idea in one sentence.\n\n## Why now\n\n## Who it is for\n\n## First version\n\n1. \n',
  },
];

/** The page in small: a bar per line, wider for headings. */
function PageSketch({ content }: { content: string }) {
  const lines = content.split('\n').filter(Boolean).slice(0, 7);
  return (
    <span
      aria-hidden="true"
      className="flex h-28 flex-col gap-1.5 overflow-hidden rounded-xl border border-separator bg-background p-3 transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none"
    >
      {lines.map((line, index) => {
        const isHeading = line.startsWith('#');
        const width = Math.min(90, 28 + line.length * 1.8);
        return (
          <span key={`${index}-${line}`} className="flex items-center gap-1.5">
            {/^(-|\d)/.test(line) ? (
              <span className="size-1.5 shrink-0 rounded-[2px] bg-foreground/40" />
            ) : null}
            <span
              className={`rounded-full ${isHeading ? 'h-1.5 bg-foreground/70' : 'h-1 bg-foreground/25'}`}
              style={{ width: `${width}%` }}
            />
          </span>
        );
      })}
    </span>
  );
}

/** Whole pages to choose from, shown as small sheets. */
export function EmptyTemplates({
  templates = samples,
}: {
  templates?: readonly EmptyTemplate[];
}) {
  return (
    <EmptyDocument className="absolute inset-x-5 bottom-5">
      {({ fill }) => (
        <ul className="grid grid-cols-3 gap-3 @max-md/editor:gap-2">
          {templates.map(({ title, content }) => (
            <li key={title}>
              <button
                type="button"
                className="group flex w-full cursor-pointer flex-col gap-2 rounded-xl text-start outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
                onClick={() => fill(content)}
              >
                <PageSketch content={content} />
                <span className="px-0.5 text-sm font-medium">{title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </EmptyDocument>
  );
}
