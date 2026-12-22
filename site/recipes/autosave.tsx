import { useState } from 'react';
import { AutosaveEditor } from '../../examples/recipes/components/autosave-editor.tsx';
import type { Note } from '../../examples/recipes/lib/notes.ts';
import { useMessages } from '../i18n/provider.tsx';
import { answer } from './in-page-server.ts';

/** Keeps one note, and refuses a save that started from an older version. */
function createNoteServer() {
  let saved: Note | undefined;
  return (_id: string, { content, version }: Note) =>
    answer(() => {
      if (saved && saved.version !== version) return { theirs: saved };
      saved = { content, version: version + 1 };
      return { version: saved.version };
    });
}

export default function AutosaveDemo() {
  const t = useMessages();
  const [send] = useState(createNoteServer);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {[t.recipeDemo.firstTab, t.recipeDemo.secondTab].map((name) => (
        <section key={name} aria-label={name} className="min-w-0">
          <p className="mb-2 text-sm font-medium">{name}</p>
          <AutosaveEditor
            id="demo"
            note={{}}
            send={send}
            labels={t.recipeDemo.autosave}
          />
        </section>
      ))}
    </div>
  );
}
