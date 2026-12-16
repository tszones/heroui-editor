import { CodeNode } from '@lexical/code';
import type { LexicalEditor, NodeKey } from 'lexical';

/**
 * The non-editable DOM a code block owns besides its source: a header slot and a
 * preview slot. Lexical only manages the children between the two, so the slots
 * survive editing, selection and serialization.
 */
export type CodeBlockChrome = {
  header: Element | null;
  preview: Element | null;
  language: string | null;
};

function chromeOf(element: Element): CodeBlockChrome {
  let header: Element | null = null;
  let preview: Element | null = null;
  for (const child of element.children) {
    if (child.hasAttribute('data-code-header')) header = child;
    else if (child.hasAttribute('data-code-preview')) preview = child;
  }
  return { header, preview, language: element.getAttribute('data-language') };
}

function sameChrome(prev: CodeBlockChrome | undefined, next: CodeBlockChrome) {
  return (
    prev?.header === next.header &&
    prev.preview === next.preview &&
    prev.language === next.language
  );
}

/** Re-notifies only when a block's chrome or its language actually changes. */
export function codeBlockChrome(editor: LexicalEditor) {
  const chrome = new Map<NodeKey, CodeBlockChrome>();
  return {
    initialValueFn: () => chrome,
    subscribe: (notify: (value: Map<NodeKey, CodeBlockChrome>) => void) =>
      editor.registerMutationListener(
        CodeNode,
        (mutations) => {
          let changed = false;
          for (const [key, type] of mutations) {
            const element = editor.getElementByKey(key);
            if (type === 'destroyed' || !element) {
              if (chrome.delete(key)) changed = true;
              continue;
            }
            const next = chromeOf(element);
            if (sameChrome(chrome.get(key), next)) continue;
            chrome.set(key, next);
            changed = true;
          }
          if (changed) notify(new Map(chrome));
        },
        { skipInitialization: false }
      ),
  };
}
