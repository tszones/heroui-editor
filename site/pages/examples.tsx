import { Button } from '@heroui/react';
import { useState } from 'react';

import { ExamplePreview } from '../components/docs/example-preview.tsx';
import { exampleCatalog, exampleCategories } from '../lib/example-catalog.ts';

const filters = ['All', ...exampleCategories] as const;

type Filter = (typeof filters)[number];

function examplesFor(filter: Filter) {
  return filter === 'All'
    ? exampleCatalog
    : exampleCatalog.filter((entry) => entry.category === filter);
}

export function ExamplesPage() {
  const [filter, setFilter] = useState<Filter>('All');

  return (
    <div className="site-container py-14 sm:py-20">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Examples
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Try a feature in a live editor, then open View code to copy its React
          component.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {filters.map((item) => {
          const count = examplesFor(item).length;
          return (
            <Button
              key={item}
              size="sm"
              aria-pressed={filter === item}
              variant={filter === item ? 'primary' : 'secondary'}
              onPress={() => setFilter(item)}
            >
              {item} {count}
            </Button>
          );
        })}
      </div>
      <div className="mt-10 grid items-start gap-x-8 gap-y-4 lg:grid-cols-2">
        {/* Keep each editor mounted so filtering preserves its draft and history. */}
        {exampleCatalog.map((entry) => (
          <ExamplePreview
            key={entry.id}
            hidden={filter !== 'All' && entry.category !== filter}
            example={entry.id}
            title={entry.title}
            description={entry.description}
            controls={false}
          />
        ))}
      </div>
    </div>
  );
}
