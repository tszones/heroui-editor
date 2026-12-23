import { type ChangeEvent, useState } from 'react';
import { type OpenedFile, openWord } from './open-word';
import { WordEditor } from './word-editor';

export function WordPage() {
  const [file, setFile] = useState<OpenedFile | null>(null);
  const [note, setNote] = useState('');

  async function handleChoose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    setNote('Opening…');
    try {
      setFile(await openWord(chosen));
      setNote('');
    } catch (error) {
      // The message of a file that cannot be read is written for readers.
      setNote(error instanceof Error ? error.message : 'Not opened.');
    }
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-10">
      <h1 className="text-2xl font-semibold">Word to Markdown</h1>
      <label className="flex flex-col gap-2">
        Open a Word document
        <input
          accept=".docx"
          className="file:me-3 file:rounded-full file:bg-accent file:px-4 file:py-2 file:text-accent-foreground"
          onChange={handleChoose}
          type="file"
        />
      </label>
      <output>{note}</output>
      {file ? <WordEditor key={file.openedAt} file={file} /> : null}
    </main>
  );
}
