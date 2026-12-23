import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { useRef, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import {
  type FlashcardEditors,
  validateFlashcard,
} from '../../lib/flashcard.ts';

const sideKeys = ['Front', 'Back'] as const;

export function FlashcardPreview() {
  const copy = useMessages().blockPreviews.flashcard;
  const [mode, setMode] = useState<'edit' | 'question' | 'answer'>('edit');
  const [missingSide, setMissingSide] = useState<string | null>(null);
  const editors = useRef<FlashcardEditors>({ Front: null, Back: null });
  const editing = mode === 'edit';
  function testCard() {
    const missing = validateFlashcard(editors.current);
    setMissingSide(missing);
    if (!missing) setMode('question');
  }
  return (
    <div className="space-y-5">
      <div className={editing ? 'grid gap-4 lg:grid-cols-2' : 'space-y-3'}>
        {sideKeys.map((key) => {
          const side = copy.sides[key];
          return (
            <div
              className="min-w-0"
              key={key}
              hidden={mode === 'question' && key === 'Back'}
            >
              <p className="mb-2 text-sm font-medium">{side.label}</p>
              <Editor
                aria-label={side.label}
                toolbar={false}
                className="h-36"
                placeholder={side.placeholder}
                readOnly={!editing}
                onEditorReady={(editor) => {
                  editors.current[key] = editor;
                }}
                onChange={() => setMissingSide(null)}
                seed={() => {
                  $getRoot()
                    .clear()
                    .append(
                      $createParagraphNode().append($createTextNode(side.text))
                    );
                }}
              />
            </div>
          );
        })}
      </div>
      {missingSide ? (
        <p role="alert" className="text-sm text-danger-soft-foreground">
          {missingSide === 'Front' ? copy.missingFront : copy.missingBack}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        {editing ? (
          <Button size="sm" onPress={testCard}>
            {copy.testCard}
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onPress={() => setMode('edit')}>
            {copy.editCard}
          </Button>
        )}
        {mode === 'question' ? (
          <Button size="sm" onPress={() => setMode('answer')}>
            {copy.showAnswer}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
