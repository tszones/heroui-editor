import { Button } from '@heroui/react';
import { CommentsPanel, SuggestionsPanel } from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { useI18n } from '../../i18n/provider.tsx';
import {
  effectiveConfig,
  type PlaygroundConfig,
} from '../../lib/playground-config.ts';
import { LoadingIcon } from '../loading-icon.tsx';

function SuggestionsReview({
  editor,
  onSuggest,
}: {
  editor: LexicalEditor;
  onSuggest: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="playground-setting-hint">
          {t.playground.mockSuggestHint}
        </p>
        <Button size="sm" variant="secondary" onPress={onSuggest}>
          {t.playground.mockSuggest}
        </Button>
      </div>
      <SuggestionsPanel editor={editor} />
    </div>
  );
}

export function PlaygroundReviewPanels({
  editor,
  config,
  onSuggest,
}: {
  editor: LexicalEditor | null;
  config: PlaygroundConfig;
  onSuggest: () => void;
}) {
  const { t } = useI18n();
  const effective = effectiveConfig(config);
  if (!effective.comments && !effective.suggestionsPanel) return null;
  return (
    <div className="playground-review-grid">
      {effective.comments ? (
        editor ? (
          <CommentsPanel editor={editor} author="You" />
        ) : (
          <div className="flex min-h-12 items-center">
            <LoadingIcon size="sm" label={t.playground.loading} />
          </div>
        )
      ) : null}
      {effective.suggestionsPanel ? (
        editor ? (
          <SuggestionsReview editor={editor} onSuggest={onSuggest} />
        ) : (
          <div className="flex min-h-12 items-center">
            <LoadingIcon size="sm" label={t.playground.loading} />
          </div>
        )
      ) : null}
    </div>
  );
}
