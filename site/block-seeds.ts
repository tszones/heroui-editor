import { $createCodeNode } from '@lexical/code';
import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text';
import { $createParagraphNode, $createTextNode, $getRoot } from 'lexical';

export interface BlockDemo {
  id: string;
  title: string;
  /** Markdown input rule that produces this block while typing. */
  shortcut: string | null;
  /** The `$`-prefixed call that produces the block programmatically. */
  api: string;
  seed: () => void;
}

function paragraphSeed() {
  $getRoot().append(
    $createParagraphNode().append(
      $createTextNode(
        'A paragraph is the default block. Press Enter for another one.'
      )
    )
  );
}

function headingSeed(tag: 'h1' | 'h2' | 'h3') {
  return () => {
    $getRoot().append(
      $createHeadingNode(tag).append($createTextNode(`Heading ${tag.slice(1)}`))
    );
  };
}

function listSeed(kind: 'bullet' | 'number') {
  return () => {
    $getRoot().append(
      $createListNode(kind).append(
        $createListItemNode().append($createTextNode('First item')),
        $createListItemNode().append($createTextNode('Second item')),
        $createListItemNode().append($createTextNode('Third item'))
      )
    );
  };
}

function checkSeed() {
  $getRoot().append(
    $createListNode('check').append(
      $createListItemNode(true).append($createTextNode('Done and checked')),
      $createListItemNode(false).append($createTextNode('Still open')),
      $createListItemNode(false).append($createTextNode('Add your own item'))
    )
  );
}

function quoteSeed() {
  $getRoot().append(
    $createQuoteNode().append(
      $createTextNode('A quote is a block, not a styled paragraph.')
    )
  );
}

function codeSeed() {
  $getRoot().append(
    $createCodeNode().append(
      $createTextNode('const blocks = await editor.read($listBlocks);')
    )
  );
}

function dividerSeed() {
  $getRoot().append(
    $createParagraphNode().append($createTextNode('Content above the rule.')),
    $createHorizontalRuleNode(),
    $createParagraphNode().append($createTextNode('Content below the rule.'))
  );
}

export const blockDemos: BlockDemo[] = [
  {
    id: 'paragraph',
    title: 'Paragraph',
    shortcut: null,
    api: '$createParagraphNode()',
    seed: paragraphSeed,
  },
  {
    id: 'heading-1',
    title: 'Heading 1',
    shortcut: '# ',
    api: "$createHeadingNode('h1')",
    seed: headingSeed('h1'),
  },
  {
    id: 'heading-2',
    title: 'Heading 2',
    shortcut: '## ',
    api: "$createHeadingNode('h2')",
    seed: headingSeed('h2'),
  },
  {
    id: 'heading-3',
    title: 'Heading 3',
    shortcut: '### ',
    api: "$createHeadingNode('h3')",
    seed: headingSeed('h3'),
  },
  {
    id: 'bulleted-list',
    title: 'Bulleted list',
    shortcut: '- ',
    api: "$createListNode('bullet')",
    seed: listSeed('bullet'),
  },
  {
    id: 'numbered-list',
    title: 'Numbered list',
    shortcut: '1. ',
    api: "$createListNode('number')",
    seed: listSeed('number'),
  },
  {
    id: 'checklist',
    title: 'Checklist',
    shortcut: '[] ',
    api: "$createListNode('check')",
    seed: checkSeed,
  },
  {
    id: 'quote',
    title: 'Quote',
    shortcut: '> ',
    api: '$createQuoteNode()',
    seed: quoteSeed,
  },
  {
    id: 'divider',
    title: 'Divider',
    shortcut: '--- + Enter',
    api: 'insertHorizontalRule(editor)',
    seed: dividerSeed,
  },
  {
    id: 'code-block',
    title: 'Code block',
    shortcut: '``` ',
    api: '$createCodeNode()',
    seed: codeSeed,
  },
];
