import { Button } from '@heroui/react';
import { Editor } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';
import { useRef, useState } from 'react';
import {
  type FlashcardEditors,
  validateFlashcard,
} from '../../lib/flashcard.ts';

const sides = [
  { name: 'Front', text: 'What does “komorebi” mean in Japanese?' },
  { name: 'Back', text: 'Sunlight filtering through the leaves of trees.' },
] as const;

export function FlashcardPreview() {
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
        {sides.map(({ name, text }) => (
          <div
            className="min-w-0"
            key={name}
            hidden={mode === 'question' && name === 'Back'}
          >
            <p className="mb-2 text-sm font-medium">{name}</p>
            <Editor
              ariaLabel={name}
              toolbar={false}
              className="h-36"
              placeholder={
                name === 'Front' ? 'Write a question' : 'Write the answer'
              }
              readOnly={!editing}
              onEditorReady={(editor) => {
                editors.current[name] = editor;
              }}
              onChange={() => setMissingSide(null)}
              seed={() => {
                $getRoot()
                  .clear()
                  .append($createParagraphNode().append($createTextNode(text)));
              }}
            />
          </div>
        ))}
      </div>
      {missingSide ? (
        <p role="alert" className="text-sm text-danger">
          {missingSide === 'Front'
            ? 'Write a question before testing the card.'
            : 'Write an answer before testing the card.'}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        {editing ? (
          <Button size="sm" onPress={testCard}>
            Test card
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onPress={() => setMode('edit')}>
            Edit card
          </Button>
        )}
        {mode === 'question' ? (
          <Button size="sm" onPress={() => setMode('answer')}>
            Show answer
          </Button>
        ) : null}
      </div>
    </div>
  );
}
