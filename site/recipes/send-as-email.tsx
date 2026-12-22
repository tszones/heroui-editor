import { Editor } from 'heroui-editor';
import type { SerializedEditorState } from 'heroui-editor/runtime';
import { useMemo, useState } from 'react';
import { renderNoteEmail } from '../../examples/recipes/lib/note-email.ts';
import { useI18n, useMessages } from '../i18n/provider.tsx';
import { letterEn } from '../reader/letter.en.ts';
import { letterZh } from '../reader/letter.zh.ts';

export default function EmailDemo() {
  const { email } = useMessages().recipeDemo;
  const { locale } = useI18n();
  const letter = locale === 'zh-CN' ? letterZh : letterEn;
  const [content, setContent] = useState<SerializedEditorState>(letter);
  const { subject, html } = useMemo(() => renderNoteEmail(content), [content]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Editor
        aria-label={email.text}
        placeholder={email.placeholder}
        toolbar="compact"
        className="h-[32rem]"
        defaultValue={letter}
        onChange={setContent}
      />
      <div className="flex h-[32rem] min-w-0 flex-col overflow-hidden rounded-xl border border-border">
        <p className="truncate border-b border-separator px-4 py-3 text-sm font-medium">
          {subject}
        </p>
        <iframe
          title={email.preview}
          srcDoc={html}
          sandbox=""
          className="min-h-0 w-full flex-1"
        />
      </div>
    </div>
  );
}
