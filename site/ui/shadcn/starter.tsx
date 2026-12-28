import { $createCodeNode, CodeNode } from '@lexical/code';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import {
  LexicalTypeaheadMenuPlugin,
  MenuOption,
  useBasicTypeaheadTriggerMatch,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { $createHeadingNode, HeadingNode } from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { Bold, Italic, Code, Undo2, Redo2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from './button';

const commands = ['Heading', 'Code', 'Paragraph'].map((title) =>
  Object.assign(new MenuOption(title), { title })
);
function setBlock(key: string) {
  const selection = $getSelection();
  if ($isRangeSelection(selection))
    $setBlocksType(selection, () =>
      key === 'Code'
        ? $createCodeNode()
        : key === 'Heading'
          ? $createHeadingNode('h2')
          : $createParagraphNode()
    );
}
function Tools() {
  const [editor] = useLexicalComposerContext();
  const [query, filter] = useState<string | null>(null);
  const trigger = useBasicTypeaheadTriggerMatch('/', { minLength: 0 });
  return (
    <>
      <div role="group" aria-label="Formatting" className="tools">
        <Button
          variant="ghost"
          aria-label="Bold"
          onPress={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
        >
          <Bold />
        </Button>
        <Button
          variant="ghost"
          aria-label="Italic"
          onPress={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
        >
          <Italic />
        </Button>
        <Button
          variant="ghost"
          aria-label="Code block"
          onPress={() => editor.update(() => setBlock('Code'))}
        >
          <Code />
        </Button>
        <Button
          variant="ghost"
          aria-label="Undo"
          onPress={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
        >
          <Undo2 />
        </Button>
        <Button
          variant="ghost"
          aria-label="Redo"
          onPress={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
        >
          <Redo2 />
        </Button>
      </div>
      <LexicalTypeaheadMenuPlugin
        triggerFn={trigger}
        onQueryChange={filter}
        options={commands.filter((item) =>
          item.key.toLowerCase().startsWith(query?.toLowerCase() ?? '')
        )}
        anchorClassName="notes-commands"
        onSelectOption={(item, node, close) => {
          node?.remove();
          setBlock(item.key);
          close();
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <LexicalComposer
      initialConfig={{
        namespace: 'Notes',
        nodes: [HeadingNode, CodeNode],
        onError(error) {
          throw error;
        },
        theme: { code: 'code-block' },
        editorState() {
          $getRoot().append(
            $createHeadingNode('h2').append(
              $createTextNode('Spring release notes')
            ),
            $createParagraphNode().append(
              $createTextNode(
                'Mina finished the release notes. Leo is testing the mobile layout.'
              )
            ),
            $createParagraphNode().append(
              $createTextNode('Type / on a new line to insert a block.')
            )
          );
        },
      }}
    >
      <main className="notes-editor">
        <Tools />
        <RichTextPlugin
          contentEditable={
            <ContentEditable aria-label="Notes" className="document" />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HistoryPlugin />
      </main>
    </LexicalComposer>
  );
}
