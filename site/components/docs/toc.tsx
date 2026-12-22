/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { useMessages } from '../../i18n/provider.tsx';

export interface Heading {
  id: string;
  text: string;
  level: number;
}

export function DocsToc({
  headings,
  activeId,
  onNavigate,
}: {
  headings: Heading[];
  activeId: string;
  onNavigate?: () => void;
}) {
  const t = useMessages();
  if (headings.length === 0) return null;

  return (
    <nav aria-label={t.toc.title} className="flex flex-col">
      <p className="text-sm leading-5 font-medium text-muted">{t.toc.title}</p>
      <div className="flex flex-col py-3">
        {headings.map((heading) => (
          <a
            key={heading.id}
            href={`#${heading.id}`}
            onClick={onNavigate}
            aria-current={heading.id === activeId ? 'location' : undefined}
            className={`docs-toc-link ${heading.level === 3 ? 'ps-3' : ''}`}
          >
            {heading.text}
          </a>
        ))}
      </div>
    </nav>
  );
}
