import { CodeNode } from '@lexical/code';
import { DOMRenderExtension, domOverride } from '@lexical/html';
import { mergeRegister } from '@lexical/utils';
import {
  type AnyLexicalExtension,
  configExtension,
  defineExtension,
  type LexicalEditor,
  type LexicalExtensionConfig,
  setDOMUnmanaged,
} from 'lexical';
import { betweenWords } from './between-words.ts';
import { codePart } from './code-on-demand.ts';
import { registerPlainCode } from './plain-code.ts';
import { codeIndentExtension } from './plain-code-block.ts';

// Keep the public declaration expressible without Lexical's private build types.
type Configured<E extends AnyLexicalExtension> = [
  E,
  ...Partial<LexicalExtensionConfig<E>>[],
];

/** Downloads the colors when the first code block appears. */
function registerColorsOnDemand(editor: LexicalEditor): () => void {
  let stopColors: (() => void) | null = null;
  let wanted = false;
  // Without colors the code stays readable and editable. The next edit, or the
  // network coming back, asks again.
  const start = () => {
    if (wanted) void codePart.start();
  };
  const attach = () => {
    const state = codePart.read();
    if (wanted && 'module' in state)
      stopColors ??= betweenWords(editor, () => {
        const stopColors = state.module.registerCodeColors(editor);
        const stopLines = state.module.registerCodeLines(editor);
        return () => {
          stopColors();
          stopLines();
        };
      });
  };
  const stopListening = codePart.listen(attach);
  const stopWatching = editor.registerMutationListener(
    CodeNode,
    (mutations) => {
      for (const change of mutations.values()) {
        if (change === 'destroyed') continue;
        wanted = true;
        start();
        attach();
        return;
      }
    },
    { skipInitialization: false }
  );
  if (typeof window !== 'undefined') window.addEventListener('online', start);
  return () => {
    stopWatching();
    stopListening();
    stopColors?.();
    if (typeof window !== 'undefined')
      window.removeEventListener('online', start);
  };
}

export const codeHighlightExtension = defineExtension({
  name: '@heroui-editor/code-colors',
  dependencies: [codeIndentExtension],
  register: (editor) =>
    mergeRegister(registerPlainCode(editor), registerColorsOnDemand(editor)),
});

// Keep controls outside the child list that Lexical edits and serializes.
// CodeNode.exportDOM creates its own <pre>, without these slots.
export const codeFrameExtension: Configured<typeof DOMRenderExtension> =
  configExtension(DOMRenderExtension, {
    overrides: [
      domOverride([CodeNode], {
        $createDOM(_node, $next) {
          const element = $next();
          const header = element.ownerDocument.createElement('span');
          header.contentEditable = 'false';
          header.dataset.codeHeader = '';
          setDOMUnmanaged(header, { captureSelection: true });
          // The rendered diagram sits below the source, outside the managed
          // range, so it never enters the document text or the exported markup.
          const preview = element.ownerDocument.createElement('span');
          preview.contentEditable = 'false';
          preview.dataset.codePreview = '';
          // `display: contents` keeps the slot out of the code block's inline
          // flow, so a block without a diagram carries no extra line box.
          preview.style.display = 'contents';
          setDOMUnmanaged(preview, { captureSelection: true });
          const footer = element.ownerDocument.createElement('span');
          footer.contentEditable = 'false';
          footer.dataset.codeFooter = '';
          footer.style.display = 'contents';
          setDOMUnmanaged(footer, { captureSelection: true });
          // `prepend` is also the HTMLRewriter method on the global Element
          // interface, so this DOM call is written as insertBefore.
          element.insertBefore(header, element.firstChild);
          // insertBefore with a null anchor is `append`, written this way because
          // the HTMLRewriter `Element` interface also declares `append`.
          element.insertBefore(preview, null);
          element.insertBefore(footer, null);
          return element;
        },
        $getDOMSlot(_node, element, $next) {
          let header: Element | null = null;
          let end: Element | null = null;
          for (const child of element.children) {
            if (child.hasAttribute('data-code-header')) header = child;
            // Text goes before Lexical's line break for an empty last line. It
            // would stay above the code that is pasted into an empty block.
            else if (
              child.hasAttribute('data-code-preview') ||
              child === Reflect.get(element, '__lexicalLineBreak')
            ) {
              end = child;
              break;
            }
          }
          return $next().withAfter(header).withBefore(end);
        },
      }),
    ],
  });
