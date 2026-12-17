import snippets from 'virtual:landing-code';
import {
  Blocks,
  Code2,
  Keyboard,
  MousePointer2,
  Palette,
  TextCursorInput,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { useMessages } from '../i18n/provider.tsx';
import { HighlightedCode } from './docs/highlighted-code.tsx';

const snippetClass =
  'landing-snippet overflow-x-auto whitespace-pre font-mono text-xs leading-6 text-muted';

type FeatureSnippet = keyof typeof snippets;

function Snippet({ id }: { id: FeatureSnippet }) {
  return (
    <HighlightedCode
      lines={snippets[id].lines}
      className={snippetClass}
      tabIndex={0}
    />
  );
}

const featureIcons: Record<string, typeof Blocks> = {
  blocks: Blocks,
  keyboard: Keyboard,
  controls: MousePointer2,
  theme: Palette,
  portable: Code2,
  extend: TextCursorInput,
};

function BlocksPreview({
  labels,
}: {
  labels: ReturnType<typeof useMessages>['features']['preview'];
}) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-[1.4fr_0.8fr] overflow-hidden rounded-lg border border-separator text-xs">
        <span className="border-e border-b border-separator bg-surface px-2 py-1.5 font-medium">
          {labels.task}
        </span>
        <span className="border-b border-separator bg-surface px-2 py-1.5 font-medium">
          {labels.owner}
        </span>
        <span className="border-e border-separator px-2 py-1.5">
          {labels.mobileLayout}
        </span>
        <span className="px-2 py-1.5 text-muted">{labels.leo}</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="grid size-3.5 place-items-center rounded border border-accent bg-accent text-xs text-accent-foreground">
          {labels.checkmark}
        </span>
        {labels.checkShortcuts}
      </div>
    </div>
  );
}

const featurePreviews: Record<string, ReactNode> = {
  keyboard: <Snippet id="markdownShortcuts" />,
  controls: <Snippet id="toolbar" />,
  theme: <Snippet id="stylesPreset" />,
  portable: <Snippet id="portable" />,
  extend: <Snippet id="compose" />,
};

const featureHrefs: Record<string, string> = {
  blocks: '/blocks/click-to-edit',
  keyboard: '/docs/keyboard-shortcuts',
  controls: '/blocks/workspace',
  theme: '/docs/theming',
  portable: '/docs/content-state',
  extend: '/docs/extensions',
};

export function LandingFeatures() {
  const t = useMessages();
  return (
    <section
      className="landing-section landing-features"
      aria-labelledby="features-title"
    >
      <div className="landing-section-heading">
        <h2
          id="features-title"
          className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          {t.features.title}
        </h2>
        <p className="mt-4 text-base leading-7 text-muted">{t.features.body}</p>
      </div>
      <div className="landing-feature-grid">
        {t.features.items.map(({ key, title, body }) => {
          const Icon = featureIcons[key];
          const href = featureHrefs[key];
          const preview =
            key === 'blocks' ? (
              <BlocksPreview labels={t.features.preview} />
            ) : (
              featurePreviews[key]
            );
          return (
            <article key={key} className="landing-feature group">
              <div className="landing-feature-sample">{preview}</div>
              <Link
                href={href}
                className="inline-flex items-center gap-2 text-base font-medium outline-offset-4 group-hover:underline group-hover:underline-offset-4"
              >
                <Icon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted"
                  strokeWidth={1.5}
                />
                {title}
              </Link>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
