'use client';

import { type ReactNode, useState, useSyncExternalStore } from 'react';
import { BlockBoundary } from './block-boundary.tsx';
import { readBlockData } from './block-data.ts';
import { GuardedContents } from './contents-block.tsx';
import { contentsEntries } from './contents-entries.ts';
import { ContentsList } from './contents-html.tsx';
import { ReadingPosition } from './contents-position.ts';
import type { ContentsDefinition } from './define-contents.ts';
import type { ReaderNode } from './reader-json.ts';
import { type DocumentOutlineEntry, outlineOf } from './reader-outline.ts';
import type { ReaderScope } from './reader-scope.ts';

/** Null for a node of another type. */
export type ReadContents = (saved: ReaderNode, scope: ReaderScope) => ReactNode;

interface InReaderProps {
  definition: ContentsDefinition;
  data: object;
  headings: readonly DocumentOutlineEntry[];
}

/** Plain links, so they work before the page has loaded its code. */
function ContentsInReader({ definition, data, headings }: InReaderProps) {
  const [position] = useState(() => new ReadingPosition());
  const entries = contentsEntries(headings);
  position.ids = headings.map(({ id }) => id);
  const activeId = useSyncExternalStore(
    position.subscribe,
    position.getSnapshot,
    position.getServerSnapshot
  );
  return (
    <GuardedContents
      definition={definition}
      data={data}
      entries={entries}
      activeId={activeId}
      isEditable={false}
      isSelected={false}
      linkTo={({ id }) => ({
        href: `#${id}`,
        'aria-current': id === activeId ? 'true' : undefined,
        onClick: () => position.choose(id),
      })}
    />
  );
}

export function readContents(
  definition: ContentsDefinition,
  saved: ReaderNode,
  { ids, interactive, nodes, options: { lang } }: ReaderScope
): ReactNode {
  const { className, contents, type } = definition;
  if (saved.type !== type) return null;
  const data = readBlockData(definition, saved);
  const headings = outlineOf(nodes, ids);
  const list = (
    <ContentsList
      entries={contentsEntries(headings)}
      isNumbered={contents.isNumbered?.(data) ?? false}
    />
  );
  // Hooks have nothing to run in where the result is an HTML string.
  if (!interactive)
    return (
      <div data-block={type} data-block-data={JSON.stringify(data)}>
        {list}
      </div>
    );
  return (
    <div
      className={className ?? 'relative my-4 first:mt-0 last:mb-0'}
      data-block={type}
    >
      <BlockBoundary data={data} lang={lang} isReader notice={null} rest={list}>
        <ContentsInReader
          definition={definition}
          data={data}
          headings={headings}
        />
      </BlockBoundary>
    </div>
  );
}
