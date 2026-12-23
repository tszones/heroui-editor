'use client';

import { Button, ToggleButton } from '@heroui/react';
import {
  EditorButton,
  SelectionToolbar,
  useEditorMessages,
  useSelectionToolbar,
  useTextColors,
} from 'heroui-editor';
import { MessageSquareText, PencilLine, Strikethrough } from 'lucide-react';
import type { ReactNode } from 'react';

/** Marker strokes. Press the active one again to remove it. */
function Markers() {
  const { writing } = useEditorMessages();
  const { highlightOptions, setHighlight } = useTextColors();
  return (
    <div className="flex items-center">
      {highlightOptions
        .filter(({ value }) => value)
        .map(({ value, label, isActive }) => (
          <ToggleButton
            key={value}
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={`${writing.highlightColor}: ${label}`}
            isSelected={isActive}
            className="h-8 w-8 min-w-8 rounded-md"
            onPress={() => setHighlight(isActive ? '' : value)}
          >
            <span
              aria-hidden="true"
              className="h-4 w-6 -skew-x-12 rounded-sm border border-separator"
              style={{ background: value }}
            />
          </ToggleButton>
        ))}
    </div>
  );
}

function ReviewActions({ isNarrow }: { isNarrow: boolean }) {
  const { can, openComment, openSuggestion } = useSelectionToolbar();
  const { comments, suggestions } = useEditorMessages();
  return (
    <>
      {can.comment ? (
        <Button
          size="sm"
          className="h-8 gap-1.5 rounded-full px-3"
          onPress={openComment}
        >
          <MessageSquareText aria-hidden="true" />
          {comments.add}
        </Button>
      ) : null}
      {can.suggest ? (
        <Button
          size="sm"
          variant="ghost"
          isIconOnly={isNarrow}
          aria-label={suggestions.suggest}
          className={`h-8 gap-1.5 rounded-full ${isNarrow ? '' : 'px-3'}`}
          onPress={openSuggestion}
        >
          <PencilLine aria-hidden="true" />
          {isNarrow ? null : suggestions.suggest}
        </Button>
      ) : null}
    </>
  );
}

/** For reading someone else's draft: comment, propose new words, mark. */
export function ReviewSelectionToolbar({ start }: { start?: ReactNode }) {
  return (
    <SelectionToolbar
      data-editor-overlay=""
      align="end"
      className="rounded-3xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay"
    >
      {({ availableWidth, can }) => (
        <div className="flex flex-wrap items-center gap-0.5">
          {start}
          <ReviewActions isNarrow={availableWidth < 440} />
          {can.inline ? (
            <>
              {availableWidth < 440 ? null : (
                <span
                  aria-hidden="true"
                  className="mx-1 h-5 w-px bg-separator"
                />
              )}
              <Markers />
              <EditorButton command="strikethrough">
                <Strikethrough aria-hidden="true" className="size-4" />
              </EditorButton>
            </>
          ) : null}
        </div>
      )}
    </SelectionToolbar>
  );
}
