import { Link } from 'wouter';

import type { LocalizedBlockEntry } from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';

function TemplateCard({ entry }: { entry: LocalizedBlockEntry }) {
  const { t } = useI18n();
  const preview = entry.access === 'preview';
  const notice = preview ? t.shell.proPreviewNotice : undefined;
  return (
    <Link
      href={'/blocks/' + entry.id}
      className="template-card group flex min-h-40 flex-col gap-2 rounded-xl border border-separator bg-surface p-5 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-base font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
          {entry.title}
        </span>
        {preview ? (
          <span className="docs-nav-pro shrink-0" title={notice}>
            {t.shell.proBadge}
          </span>
        ) : null}
      </span>
      <span className="text-sm leading-6 text-muted">{entry.description}</span>
      {preview && entry.planned ? (
        <span className="mt-auto pt-2 text-xs leading-5 text-muted">
          {t.templates.plannedLabel}: {entry.planned}
        </span>
      ) : null}
    </Link>
  );
}

function TemplateSection({
  id,
  title,
  note,
  entries,
}: {
  id: string;
  title: string;
  note?: string;
  entries: readonly LocalizedBlockEntry[];
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id={id}
          className="text-xl font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {note ? <p className="text-xs leading-5 text-muted">{note}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {entries.map((entry) => (
          <TemplateCard key={entry.id} entry={entry} />
        ))}
      </div>
    </section>
  );
}

export function TemplateIndex({
  entries,
}: {
  entries: readonly LocalizedBlockEntry[];
}) {
  const { t } = useI18n();
  return (
    <div className="not-prose flex flex-col gap-10">
      <p className="text-sm text-muted">
        <Link
          href="/playground?preset=writing"
          className="text-accent hover:underline hover:underline-offset-4"
        >
          {t.templates.openPlayground}
        </Link>
      </p>
      <TemplateSection
        id="free-source"
        title={t.templates.freeSource}
        entries={entries.filter((entry) => entry.access === 'free')}
      />
      <TemplateSection
        id="pro-previews"
        title={t.templates.proPreviews}
        note={t.shell.templatesNote}
        entries={entries.filter((entry) => entry.access === 'preview')}
      />
    </div>
  );
}
