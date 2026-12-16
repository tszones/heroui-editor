'use client';

import { Button, Drawer } from '@heroui/react';
import { Editor } from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
  type SerializedEditorState,
} from 'heroui-editor/runtime';
import { useRef, useState } from 'react';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'Ask three readers to test the new search filters before Friday.'
        )
      )
    );
}

function BriefDrawer({
  saved,
  onSave,
}: {
  saved?: SerializedEditorState;
  onSave: (state: SerializedEditorState) => void;
}) {
  const [open, setOpen] = useState(false);
  const draft = useRef<LexicalEditor | null>(null);
  function save() {
    if (!draft.current) return;
    onSave(draft.current.getEditorState().toJSON());
    setOpen(false);
  }

  return (
    <Drawer isOpen={open} onOpenChange={setOpen}>
      <Button size="sm" variant="secondary">
        Edit brief
      </Button>
      <Drawer.Backdrop>
        <Drawer.Content placement="right">
          <Drawer.Dialog className="w-screen max-w-xl">
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading>Project brief</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body>
              <Editor
                ariaLabel="Edit project brief"
                className="h-[60dvh]"
                seed={$seed}
                initialState={saved}
                onEditorReady={(editor) => {
                  draft.current = editor;
                }}
              />
            </Drawer.Body>
            <Drawer.Footer>
              <Button variant="ghost" onPress={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onPress={save}>Save changes</Button>
            </Drawer.Footer>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}

export default function SheetEditor() {
  const [saved, setSaved] = useState<SerializedEditorState>();
  const [version, setVersion] = useState(0);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-medium">Reader research</h3>
        <BriefDrawer
          saved={saved}
          onSave={(state) => {
            setSaved(state);
            setVersion((value) => value + 1);
          }}
        />
      </div>
      <Editor
        key={version}
        readOnly
        ariaLabel="Saved brief"
        seed={$seed}
        initialState={saved}
        className="h-36"
      />
    </div>
  );
}
