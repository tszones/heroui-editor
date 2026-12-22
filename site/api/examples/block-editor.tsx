import { Button } from '@heroui/react';
import { $createQuoteNode, $isQuoteNode } from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import {
  $blockAtSelection,
  $insertMention,
  BlockButton,
  BlockEditor,
  type BlockEditorProps,
  type BlockKit,
  BlockToolbarRow,
  BlockTools,
  checkLists,
  codeBlocks,
  dividers,
  FormatButtons,
  headings,
  images,
  imagesWithUpload,
  links,
  lists,
  quotes,
  setMarkdown,
  type TaskProgressState,
  type ToolbarFormat,
  tables,
  toggleBlock,
  useEditorValue,
  useTaskProgress,
} from 'heroui-editor/blocks';
import { $getRoot, useLexicalComposerContext } from 'heroui-editor/runtime';
import { Quote } from 'lucide-react';
import { editor, save } from './your-app.ts';

// #region BlockEditor BlockEditorProps
const blocks = [headings, lists, links];

export const notes = (
  <BlockEditor aria-label="Notes" blocks={blocks} onChange={save} />
);
// #endregion

// #region headings lists checkLists quotes links dividers codeBlocks tables images
export const everything: BlockEditorProps['blocks'] = [
  headings,
  lists,
  checkLists,
  quotes,
  links,
  dividers,
  codeBlocks,
  tables,
  images,
];
// #endregion

// #region imagesWithUpload
export const withPictures = [
  headings,
  imagesWithUpload(async (file) => {
    const response = await fetch('/api/images', { method: 'POST', body: file });
    if (!response.ok) throw new Error('Not stored');
    return response.text();
  }),
];
// #endregion

// #region BlockKit
export const plainQuotes: BlockKit = { ...quotes, Tools: QuoteButton };
// #endregion

// #region BlockButton $blockAtSelection toggleBlock
const isQuote = () => $blockAtSelection($isQuoteNode) !== null;

export function QuoteButton() {
  return (
    <BlockButton
      icon={Quote}
      label="Quote"
      isActive={isQuote}
      onPress={(editor) =>
        toggleBlock(editor, isQuote, (selection) =>
          $setBlocksType(selection, $createQuoteNode)
        )
      }
    />
  );
}
// #endregion

// #region BlockToolbarRow BlockTools FormatButtons
export const shortToolbar = (
  <BlockEditor
    blocks={blocks}
    toolbar={
      <BlockToolbarRow className="border-b border-separator p-1">
        <FormatButtons formats={['bold', 'italic']} />
        <BlockTools blocks={blocks} />
      </BlockToolbarRow>
    }
  />
);
// #endregion

// #region ToolbarFormat
export const forComments: ToolbarFormat[] = ['bold', 'italic', 'code'];
// #endregion

// #region useEditorValue
/** Place it inside the editor. */
export function LengthLimit() {
  const length = useEditorValue(() => $getRoot().getTextContentSize());
  return <output>{length} / 280</output>;
}
// #endregion

// #region useTaskProgress TaskProgressState
export function Progress() {
  const { done, total }: TaskProgressState = useTaskProgress();
  return total > 0 ? <output>{`${done} of ${total}`}</output> : null;
}
// #endregion

// #region setMarkdown
export function BugTemplate() {
  const [editor] = useLexicalComposerContext();
  return (
    <Button onPress={() => setMarkdown(editor, '## Steps\n\n1. ')}>Bug</Button>
  );
}
// #endregion

export function answer() {
  // #region $insertMention
  editor.update(() => $insertMention({ id: 'u1', name: 'Mia Chen' }));
  // #endregion
}
