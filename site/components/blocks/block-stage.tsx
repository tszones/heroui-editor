import { Link } from 'wouter';

import {
  type LocalizedBlockEntry,
  localizedBlocks,
} from '../../i18n/localized-catalog.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { installCommand } from '../../lib/registry-catalog.ts';
import { CommandLine } from '../command-line.tsx';
import { ExamplePreview } from '../docs/example-preview.tsx';
import { Preview } from '../docs/preview.tsx';
import { InlineText } from '../inline-text.tsx';
import { EmailEditorPreview } from './email-editor-preview.tsx';
import { FlashcardPreview } from './flashcard-preview.tsx';
import { ProOfferDetails } from './pro-offer.tsx';
import { WorkspacePreview } from './workspace-preview.tsx';

const previews = {
  flashcards: FlashcardPreview,
  workspace: WorkspacePreview,
};

export function BlockStage({ entry }: { entry: LocalizedBlockEntry }) {
  const { locale, t } = useI18n();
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
            window.location.origin
          )}
        />
      </div>
    );
  }
  if (entry.id === 'email-editor') {
    return (
      <div className="not-prose">
        <EmailEditorPreview />
      </div>
    );
  }
  const Demo = previews[entry.id as keyof typeof previews];
  const otherPreview = localizedBlocks(locale).find(
    (item) => item.access === 'preview' && item.id !== entry.id
  );
  return (
    <div className="not-prose">
      <Preview>
        <Demo />
      </Preview>
      <div className="mt-5">
        <ProOfferDetails entry={entry} />
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link
          href="/pricing"
          className="text-(--accent-text) underline underline-offset-4"
        >
          {t.templates.seePricing}
        </Link>
        {otherPreview ? (
          <Link
            href={'/blocks/' + otherPreview.id}
            className="text-(--accent-text) underline underline-offset-4"
          >
            {t.templates.tryOtherPro}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
