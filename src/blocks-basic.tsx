import {
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
} from '@lexical/list';
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
} from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';
import {
  $blockAtSelection,
  BlockButton,
  type BlockKit,
  toggleBlock,
} from './block-editor-parts.tsx';
import { ListButton } from './block-list-button.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { mirrored } from './mirrored-icon.tsx';
import { listExtension } from './plain-lists.ts';
import { registerTabIndentation } from './tab-indentation.ts';

const headingTags = [
  ['h1', Heading1],
  ['h2', Heading2],
  ['h3', Heading3],
] as const;

function HeadingTools() {
  const { blocks } = useEditorMessages();
  return headingTags.map(([tag, icon]) => {
    const isActive = () => $blockAtSelection($isHeadingNode)?.getTag() === tag;
    return (
      <BlockButton
        key={tag}
        icon={icon}
        label={blocks[tag]}
        isActive={isActive}
        onPress={(editor) =>
          toggleBlock(editor, isActive, (selection) =>
            $setBlocksType(selection, () => $createHeadingNode(tag))
          )
        }
      />
    );
  });
}

/** Headings 1 to 3 in the toolbar, 1 to 6 in Markdown and saved documents. */
export const headings: BlockKit = {
  name: 'headings',
  Tools: HeadingTools,
  markdown: () => import('./block-markdown.ts').then((all) => all.headingRules),
};

const QuoteIcon = mirrored(Quote);

function QuoteTools() {
  const { blocks } = useEditorMessages();
  const isActive = () => $blockAtSelection($isQuoteNode) !== null;
  return (
    <BlockButton
      icon={QuoteIcon}
      label={blocks.quote}
      isActive={isActive}
      onPress={(editor) =>
        toggleBlock(editor, isActive, (selection) =>
          $setBlocksType(selection, () => $createQuoteNode())
        )
      }
    />
  );
}

export const quotes: BlockKit = {
  name: 'quotes',
  Tools: QuoteTools,
  markdown: () => import('./block-markdown.ts').then((all) => all.quoteRules),
};

const listTypes = [
  ['bullet', mirrored(List), INSERT_UNORDERED_LIST_COMMAND],
  ['number', ListOrdered, INSERT_ORDERED_LIST_COMMAND],
] as const;

function ListTools() {
  return listTypes.map(([type, icon, insert]) => (
    <ListButton key={type} type={type} icon={icon} insert={insert} />
  ));
}

/** Bulleted and numbered lists, nested with Tab. */
export const lists: BlockKit = {
  name: 'lists',
  extensions: [listExtension],
  register: registerTabIndentation,
  Tools: ListTools,
  markdown: () => import('./block-markdown.ts').then((all) => all.listRules),
};
