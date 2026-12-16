/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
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
  if (headings.length === 0) return null;

  return (
    <nav aria-label="On this page" className="flex flex-col">
      <p className="text-[13px] leading-[18px] font-medium text-[var(--docs-fg-subtle)]">
        On this page
      </p>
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
