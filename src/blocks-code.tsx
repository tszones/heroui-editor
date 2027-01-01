import { $createCodeNode, $isCodeNode } from '@lexical/code';
import { SquareCode } from 'lucide-react';
import {
  $blockAtSelection,
  BlockButton,
  type BlockKit,
  toggleBlock,
} from './block-editor-parts.tsx';
import { $mergeIntoCodeBlock } from './code-block-convert.ts';
import { CodeLayerOnDemand } from './code-layer-on-demand.tsx';
import { withLineRules } from './block-line-rules.ts';
import {
  codeFrameExtension,
  codeHighlightExtension,
} from './code-highlight.ts';
import { useFirstMessages } from './first-messages.tsx';

function CodeTools() {
  const { blocks } = useFirstMessages();
  return (
    <BlockButton
      icon={SquareCode}
      label={blocks.code}
      isActive={() => $blockAtSelection($isCodeNode) !== null}
      onPress={(editor) =>
        toggleBlock(
          editor,
          () => $blockAtSelection($isCodeNode) !== null,
          $mergeIntoCodeBlock
        )
      }
    />
  );
}

/** Code blocks with colors, a language menu, and Mermaid diagrams. */
export const codeBlocks: BlockKit = {
  name: 'codeBlocks',
  extensions: [codeHighlightExtension, codeFrameExtension],
  Tools: CodeTools,
  Layer: CodeLayerOnDemand,
  markdown: withLineRules(
    () => import('./block-markdown.ts').then((all) => all.codeRules),
    { code: $createCodeNode }
  ),
};
