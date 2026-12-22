import { Link } from 'wouter';

import { localizedTemplates } from '../../i18n/localized-catalog.ts';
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
  return (
    <div className="docs-nav-section">
      <span className="docs-nav-group">{t.shell.templates}</span>
      <div className="docs-templates-links">
        {localizedTemplates(locale).map((entry) => (
          <Link
            key={entry.id}
            href={'/blocks/' + entry.id}
            aria-current={currentTemplate === entry.id ? 'page' : undefined}
            className="docs-nav-row"
            onClick={onNavigate}
          >
            {entry.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
