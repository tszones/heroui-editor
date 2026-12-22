import './prism-global.ts';
import { CodeNode } from '@lexical/code';
import { CodePrismExtension, PrismTokenizer } from '@lexical/code-prism';
import { DOMRenderExtension, domOverride } from '@lexical/html';
import {
  type AnyLexicalExtension,
  configExtension,
  type LexicalExtensionConfig,
  setDOMUnmanaged,
} from 'lexical';
// Prism's JSX and TSX grammars build on the JavaScript and TypeScript
// grammars loaded by @lexical/code-prism. Keep that import first.
// `reader-code.ts` loads the same five.
import 'prismjs/components/prism-bash.js';
import 'prismjs/components/prism-json.js';
import 'prismjs/components/prism-jsx.js';
import 'prismjs/components/prism-tsx.js';
import 'prismjs/components/prism-yaml.js';

// Keep the public declaration expressible without Lexical's private build types.
type Configured<E extends AnyLexicalExtension> = [
  E,
  ...Partial<LexicalExtensionConfig<E>>[],
];

export const codeHighlightExtension: Configured<typeof CodePrismExtension> =
  configExtension(CodePrismExtension, {
    // A bare Markdown fence must stay bare when exported again.
    tokenizer: { ...PrismTokenizer, defaultLanguage: null },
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
          let preview: Element | null = null;
          for (const child of element.children) {
            if (child.hasAttribute('data-code-header')) header = child;
            else if (child.hasAttribute('data-code-preview')) preview = child;
          }
          return $next().withAfter(header).withBefore(preview);
        },
      }),
    ],
  });
