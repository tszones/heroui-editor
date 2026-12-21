import { $createCodeNode } from '@lexical/code';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { markdownTransformers } from 'heroui-editor';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

/** Runs once inside the landing editor's initial update. */
export function seedDocument() {
  $convertFromMarkdownString(
    [
      '## Release checklist',
      '',
      'The **editor** is ready for a final pass. Who owns each task? Ask @Mina.',
      '',
      '| Task | Owner | Status |',
      '| --- | --- | --- |',
      '| Keyboard review | Mina | Done |',
      '| Mobile layout | Leo | In progress |',
      '',
      '- [x] Check the shortcuts',
      '- [ ] Add a screenshot',
      '',
      'Select a cell to edit the table, or type /image on a new line.',
    ].join('\n'),
    markdownTransformers
  );
}

/** A second preset that shows Prism highlighting and the Mermaid diagram slot. */
export function codeDiagramDocument() {
  $getRoot()
    .clear()
    .append(
      $createCodeNode('typescript').append(
        $createTextNode(
          'function greet(name: string) {\n  // Greet the caller by name.\n  const message = "Hello, " + name;\n  return message;\n}'
        )
      ),
      $createCodeNode('mermaid').append(
        $createTextNode(
          'flowchart LR\n  A[Type /] --> B[Pick a block]\n  B --> C[Edit it in place]'
        )
      ),
      $createParagraphNode().append(
        $createTextNode(
          'Edit the fence language or type / to insert another block.'
        )
      )
    );
}
