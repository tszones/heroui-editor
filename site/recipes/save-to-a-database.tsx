import { Button } from '@heroui/react';
import { useState } from 'react';
import { NoteEditor } from '../../examples/recipes/components/note-editor.tsx';
import type { Note } from '../../examples/recipes/lib/notes.ts';
import { useMessages } from '../i18n/provider.tsx';
import { answer } from './in-page-server.ts';

export default function NoteDemo() {
  const t = useMessages();
  const [note, setNote] = useState<Note>();
  const [visit, setVisit] = useState(0);
  return (
    <div className="flex flex-col gap-3">
      <NoteEditor
        key={visit}
        content={note?.content}
        version={note?.version ?? 0}
        labels={t.recipeDemo.note}
        save={(content, version) =>
          answer(() => {
            setNote({ content, version: version + 1 });
            return version + 1;
          })
        }
      />
      <Button
        size="sm"
        variant="ghost"
        className="self-end"
        onPress={() => setVisit(visit + 1)}
      >
        {t.recipeDemo.openAgain}
      </Button>
    </div>
  );
}
