import type { LocalizedBlockEntry } from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { installCommand } from '../../lib/registry-catalog.ts';
import { PUBLIC_SITE_ORIGIN } from '../../lib/site-origin.ts';
import { CommandLine } from '../command-line.tsx';
import { ExamplePreview } from '../docs/example-preview.tsx';
import { Preview } from '../docs/preview.tsx';
import { InlineText } from '../inline-text.tsx';
import { FlashcardPreview } from './flashcard-preview.tsx';
import { RetiredNotice } from './retired-notice.tsx';
import { WorkspacePreview } from './workspace-preview.tsx';

const previews = {
  flashcards: FlashcardPreview,
  workspace: WorkspacePreview,
};

export function BlockStage({ entry }: { entry: LocalizedBlockEntry }) {
  const { t } = useI18n();
  if (entry.access === 'free') {
    return (
      <div className="not-prose">
        <ExamplePreview example={entry.id} controls={false} />
        <p className="mb-3 text-sm text-muted">
          <InlineText
            text={t.templates.withCorePackage}
            linkClassName="text-(--accent-text) underline underline-offset-4"
          />
        </p>
        <CommandLine
          command={installCommand(
            entry.id as Parameters<typeof installCommand>[0],
            PUBLIC_SITE_ORIGIN
          )}
        />
      </div>
    );
  }
  const Demo = previews[entry.id as keyof typeof previews];
  return (
    <div className="not-prose">
      <RetiredNotice className="mb-5" />
      <Preview>
        <Demo />
      </Preview>
    </div>
  );
}
