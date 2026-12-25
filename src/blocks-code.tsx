import { $createCodeNode, $isCodeNode } from '@lexical/code';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { SquareCode } from 'lucide-react';
import {
  $blockAtSelection,
  BlockButton,
  type BlockKit,
  toggleBlock,
} from './block-editor-parts.tsx';
import { $mergeIntoCodeBlock } from './code-block-convert.ts';
import { codeBlockChrome } from './code-chrome.ts';
import { withLineRules } from './block-line-rules.ts';
import {
  codeFrameExtension,
  codeHighlightExtension,
} from './code-highlight.ts';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import { useEditorMessages } from './editor-messages.tsx';

function CodeTools() {
  const { blocks } = useEditorMessages();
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

const layer = demandStore(() => import('./code-layer.tsx'));
const Parts = demandPart(layer, (all) => all.CodeLayer, { quiet: true });

/** Headers and diagrams arrive with the first code block. */
function CodeLayer() {
  const chrome = useLexicalSubscription(codeBlockChrome);
  return chrome.size > 0 ? <Parts /> : null;
}

/** Code blocks with colors, a language menu, and Mermaid diagrams. */
export const codeBlocks: BlockKit = {
  name: 'codeBlocks',
  extensions: [codeHighlightExtension, codeFrameExtension],
  Tools: CodeTools,
  Layer: CodeLayer,
  markdown: withLineRules(
    () => import('./block-markdown.ts').then((all) => all.codeRules),
    { code: $createCodeNode }
  ),
};
