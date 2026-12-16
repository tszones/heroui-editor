/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Popover } from '@heroui/react';
import { ChevronDown, List } from 'lucide-react';
import { useState } from 'react';

import { DocsToc, type Heading } from './toc.tsx';

export function DocsTocBar({
  title,
  headings,
  activeId,
}: {
  title: string;
  headings: Heading[];
  activeId: string;
}) {
  const [isOpen, setOpen] = useState(false);
  const current = headings.find((heading) => heading.id === activeId);
  if (headings.length === 0) return null;

  return (
    <div className="docs-toc-bar">
      <Popover isOpen={isOpen} onOpenChange={setOpen}>
        <Popover.Trigger className="docs-toc-trigger" aria-label="On this page">
          <List className="size-3.5 shrink-0" aria-hidden="true" />
          <strong className="truncate">{title}</strong>
          {current ? <span className="truncate">{current.text}</span> : null}
          <ChevronDown className="size-3 shrink-0" aria-hidden="true" />
        </Popover.Trigger>
        <Popover.Content placement="bottom start" className="docs-toc-popover">
          <Popover.Dialog aria-label="On this page">
            <DocsToc
              headings={headings}
              activeId={activeId}
              onNavigate={() => setOpen(false)}
            />
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    </div>
  );
}
