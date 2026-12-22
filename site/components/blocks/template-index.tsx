import { Link } from 'wouter';

import { localizedTemplates } from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { RetiredNotice } from './retired-notice.tsx';

export function TemplateIndex() {
  const { locale } = useI18n();
  return (
    <div className="not-prose flex flex-col gap-8">
      <RetiredNotice />
      <div className="grid gap-4 sm:grid-cols-2">
        {localizedTemplates(locale).map((entry) => (
          <Link
            key={entry.id}
            href={'/blocks/' + entry.id}
            className="template-card group flex flex-col gap-2 rounded-xl border border-separator bg-surface p-5 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
          >
            <h2 className="text-base font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
              {entry.title}
            </h2>
            <p className="text-sm leading-6 text-muted">{entry.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
