import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { LexicalEditor } from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  $documentFootnotes,
  $getFootnoteLook,
  setFootnoteLook,
} from './footnote-data.ts';
import { registerFootnoteKeys } from './footnote-keys.ts';
import type { FootnoteLook } from './footnote-look.ts';
import { openFootnote } from './footnote-session.ts';
import { useEditorComposer } from './use-editor-instance.ts';

interface Snapshot {
  footnotes: { key: string; number: number; note: string }[];
  look: FootnoteLook;
}

function readSnapshot(editor: LexicalEditor): Snapshot {
  return editor.getEditorState().read(() => ({
    footnotes: $documentFootnotes().map(({ key, number, note }) => ({
      key,
      number,
      note,
    })),
    look: $getFootnoteLook(),
  }));
}

function useFootnotes(editor: LexicalEditor): Snapshot {
  const subscribe = useCallback(
    (notify: () => void) => {
      const stopKeys = registerFootnoteKeys(editor);
      const stopUpdates = editor.registerUpdateListener(notify);
      return () => {
        stopKeys();
        stopUpdates();
      };
    },
    [editor]
  );
  const snapshot = useCallback(
    () => JSON.stringify(readSnapshot(editor)),
    [editor]
  );
  return JSON.parse(
    useSyncExternalStore(subscribe, snapshot, snapshot)
  ) as Snapshot;
}

export default function FootnotesLayer() {
  const editor = useEditorComposer();
  const editable = useLexicalEditable();
  const { footnote } = useEditorMessages();
  const { footnotes, look } = useFootnotes(editor);
  if (footnotes.length === 0) return null;
  return (
    <section
      className="footnote-section"
      data-footnotes={look}
      aria-label={footnote.notes}
    >
      <div className="footnote-head">
        <span className="footnote-title">{footnote.notes}</span>
        {editable ? (
          <ToggleButtonGroup
            aria-label={footnote.look}
            size="sm"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[look]}
            onSelectionChange={([next]) => {
              if (typeof next === 'string')
                setFootnoteLook(editor, next as FootnoteLook);
            }}
          >
            <ToggleButton id="end">{footnote.end}</ToggleButton>
            <ToggleButton id="side">{footnote.side}</ToggleButton>
          </ToggleButtonGroup>
        ) : null}
      </div>
      <ol className="footnote-list">
        {footnotes.map((entry) => (
          <li key={entry.key} id={`fn-${entry.key}`} className="footnote-item">
            <span className="footnote-number">{entry.number}</span>
            {editable ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="footnote-edit"
                onPress={() => openFootnote(editor, entry.key)}
              >
                {entry.note.trim() ? (
                  entry.note
                ) : (
                  <span className="footnote-empty">{footnote.empty}</span>
                )}
              </Button>
            ) : (
              <span className="footnote-text">{entry.note}</span>
            )}
            <a
              className="footnote-back"
              href={`#fnref-${entry.key}`}
              aria-label={footnote.back.replace(
                '{number}',
                String(entry.number)
              )}
            >
              ↩
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
