import { Button } from '@heroui/react';
import {
  Editor,
  setBlockType,
  toggleInlineFormat,
  useEditorMessages,
} from 'heroui-editor';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  type LexicalEditor,
} from 'heroui-editor/runtime';
import { useState } from 'react';

function $seed() {
  $getRoot()
    .clear()
    .append(
      $createParagraphNode().append(
        $createTextNode(
          'Click this paragraph or select a few words, then use the buttons below.'
        )
      )
    );
}

export default function CommandsExample() {
  const labels = useEditorMessages();
  const [editor, setEditor] = useState<LexicalEditor | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <Editor
        toolbar={false}
        selectionToolbar={false}
        seed={$seed}
        onEditorReady={setEditor}
        className="h-48"
      />
      <div
        className="flex flex-wrap gap-2"
        onMouseDown={(event) => event.preventDefault()}
      >
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!editor}
          onPress={() => editor && setBlockType(editor, 'h2')}
        >
          {labels.blocks.h2}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!editor}
          onPress={() => editor && setBlockType(editor, 'paragraph')}
        >
          {labels.blocks.paragraph}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          isDisabled={!editor}
          onPress={() => editor && toggleInlineFormat(editor, 'bold')}
        >
          {labels.formats.bold}
        </Button>
      </div>
    </div>
  );
}
