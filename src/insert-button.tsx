import { Button, Dropdown } from '@heroui/react';
import type { BaseSelection, LexicalEditor } from 'lexical';
import { Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import type { InsertSession } from './insert-menu.tsx';
import { captureSelection } from './link-url.ts';
import { InsertForm, InsertList } from './panels-on-demand.tsx';
import { useHasInserts } from './use-insert-actions.ts';

export function InsertMenu({ editor }: { editor: LexicalEditor }) {
  const { writing } = useEditorMessages();
  const saved = useRef<BaseSelection | null>(null);
  const [session, setSession] = useState<InsertSession | null>(null);
  if (!useHasInserts(editor)) return null;
  return (
    <>
      <Dropdown
        onOpenChange={(open) => {
          if (open) saved.current = captureSelection(editor);
        }}
      >
        <Button
          size="sm"
          variant="ghost"
          className="h-8 gap-1 rounded-md px-1.5 text-sm"
        >
          <Plus className="size-4" />
          {writing.insert}
        </Button>
        <Dropdown.Popover data-editor-overlay="">
          <InsertList editor={editor} saved={saved} onOpen={setSession} />
        </Dropdown.Popover>
      </Dropdown>
      {session ? (
        <InsertForm
          editor={editor}
          session={session}
          close={() => setSession(null)}
        />
      ) : null}
    </>
  );
}
