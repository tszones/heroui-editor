import { Link } from 'wouter';

import { localizedExamplesInSidebarOrder } from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { exampleCategories } from '../../lib/example-catalog.ts';

export function DocsExamplesNav({
  currentExample,
  onNavigate,
}: {
  currentExample?: string;
  onNavigate?: () => void;
}) {
  const { locale, t } = useI18n();
  const examples = localizedExamplesInSidebarOrder(locale);
  return (
    <>
      {exampleCategories.map((category) => (
        <div key={category} className="docs-nav-section">
          <p className="docs-nav-group">{t.examples.categories[category]}</p>
          {examples
            .filter((entry) => entry.category === category)
            .map((entry) => (
              <Link
                key={entry.id}
                href={`/examples/${entry.id}`}
                aria-current={entry.id === currentExample ? 'page' : undefined}
                className="docs-nav-row"
                onClick={onNavigate}
              >
                {entry.title}
              </Link>
            ))}
        </div>
      ))}
    </>
  );
}
