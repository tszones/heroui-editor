import './prism-global.ts';
import { CodePrismExtension, PrismTokenizer } from '@lexical/code-prism';
import { mergeRegister } from '@lexical/utils';
import {
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import { $keepCodeCaret, keepCodeSelection } from './code-caret.ts';
import { registerCodeExit } from './code-exit.ts';
// Prism's JSX and TSX grammars build on the JavaScript and TypeScript
// grammars loaded by @lexical/code-prism. Keep that import first.
// `reader-code.ts` loads the same five.
import 'prismjs/components/prism-bash.js';
import 'prismjs/components/prism-json.js';
import 'prismjs/components/prism-jsx.js';
import 'prismjs/components/prism-tsx.js';
import 'prismjs/components/prism-yaml.js';

const config = {
  disabled: false,
  // A bare Markdown fence must stay bare when exported again.
  tokenizer: {
    ...PrismTokenizer,
    defaultLanguage: null,
    $tokenize(code, language) {
      $keepCodeCaret(code);
      return PrismTokenizer.$tokenize.call(this, code, language);
    },
  } satisfies typeof PrismTokenizer,
};

/**
 * Starts `CodePrismExtension` on an editor that already runs. Lexical exports
 * the coloring only as part of that extension; the version is pinned, and
 * `code-colors.test.ts` covers the two members used here. Its keyboard half is
 * `CodeIndentExtension`, which the editor has from the beginning.
 */
export function registerCodeColors(editor: LexicalEditor): () => void {
  const { build, register } = CodePrismExtension;
  if (!build || !register) return () => {};
  const output = build(editor, config, {} as Parameters<typeof build>[2]);
  let stop = () => {};
  const start = () => {
    stop = register(editor, config, {
      getOutput: () => output,
    } as Parameters<typeof register>[2]);
  };
  keepCodeSelection(editor, () => {
    if (hasFocus(editor)) start();
    else
      editor.update(start, {
        tag: [HISTORY_MERGE_TAG, SKIP_DOM_SELECTION_TAG],
      });
  });
  // Here because it is only needed once there is a code block.
  return mergeRegister(stop, registerCodeExit(editor));
}

/** Lexical would take the focus back from somebody who has left the text. */
function hasFocus(editor: LexicalEditor) {
  const root = editor.getRootElement();
  return root?.contains(root.ownerDocument.activeElement) ?? false;
}
