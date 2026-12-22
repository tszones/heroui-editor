import { type ComponentType, lazy, Suspense, useState } from 'react';
import { DemoLanguage } from '../editor-language.tsx';
import { ExampleActions } from './example-controls.tsx';

const demos = import.meta.glob<{ default: ComponentType }>(
  '../../recipes/*.tsx'
);
const loaded = new Map<string, ComponentType>();

function demo(id: string) {
  const known = loaded.get(id);
  if (known) return known;
  const load = demos[`../../recipes/${id}.tsx`];
  if (!load) throw new Error(`Unknown recipe demo: ${id}`);
  const Demo = lazy(load);
  loaded.set(id, Demo);
  return Demo;
}

/** Runs the component a recipe page shows, with a server that lives in the page. */
export function RecipeDemo({ id, label }: { id: string; label: string }) {
  const Demo = demo(id);
  const [revision, setRevision] = useState(0);
  return (
    <div className="not-prose docs-example-card my-6">
      <div className="docs-example-card-header">
        <ExampleActions
          label={label}
          open={false}
          ownLanguage={false}
          onReset={() => setRevision((value) => value + 1)}
          onToggle={() => undefined}
        />
      </div>
      <div className="docs-example">
        <div className="docs-example-stage">
          <div className="docs-example-demo">
            <Suspense fallback={<div className="min-h-96" />}>
              <DemoLanguage key={revision}>
                <Demo />
              </DemoLanguage>
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
