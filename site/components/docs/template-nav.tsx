import { Link } from 'wouter';

import { localizedBlocks } from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';

export const TEMPLATE_INDEX = '__templates__';

export function DocsTemplatesNav({
  currentTemplate,
  onNavigate,
}: {
  currentTemplate?: string;
  onNavigate?: () => void;
}) {
  const { locale, t } = useI18n();
  const templates = localizedBlocks(locale);
  const isIndex = currentTemplate === TEMPLATE_INDEX;
  return (
    <div className="docs-nav-section">
      <Link
        href="/blocks"
        aria-current={isIndex ? 'page' : undefined}
        className="docs-nav-group rounded-md transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] aria-[current=page]:text-foreground"
        onClick={onNavigate}
      >
        {t.shell.templates}
      </Link>
      <div className="docs-templates-links">
        {templates.map((entry) => {
          const preview = entry.access === 'preview';
          const notice = preview ? t.shell.proPreviewNotice : undefined;
          return (
            <Link
              key={entry.id}
              href={'/blocks/' + entry.id}
              aria-current={currentTemplate === entry.id ? 'page' : undefined}
              aria-label={preview ? `${entry.title} — ${notice}` : undefined}
              title={notice}
              className="docs-nav-row"
              onClick={onNavigate}
            >
              <span className="min-w-0 flex-1">{entry.title}</span>
              {preview ? (
                <span
                  className="docs-nav-pro"
                  aria-hidden="true"
                  title={notice}
                >
                  {t.shell.proBadge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
      <p className="docs-nav-note">{t.shell.templatesNote}</p>
    </div>
  );
}
