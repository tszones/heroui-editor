import { CodeNode } from '@lexical/code';
import type { LexicalEditor, NodeKey } from 'lexical';
import { CodeGroupNode } from './code-group-node.ts';

/**
 * The non-editable DOM a code block owns besides its source: a header, a preview
 * and a footer slot. Lexical only manages the children between the first two, so
 * the slots survive editing, selection and serialization.
 */
export type CodeBlockChrome = {
  header: Element | null;
  preview: Element | null;
  footer: Element | null;
  language: string | null;
  /** Set while long code can be folded. */
  fold: string | null;
  /** Lines of source, for a block that can be folded. */
  lines: number;
};

type Chrome = Map<NodeKey, CodeBlockChrome>;

function chromeOf(element: Element): CodeBlockChrome {
  let header: Element | null = null;
  let preview: Element | null = null;
  let footer: Element | null = null;
  let lines = 1;
  for (const child of element.children) {
    if (child.hasAttribute('data-code-header')) header = child;
    else if (child.hasAttribute('data-code-preview')) preview = child;
    else if (child.hasAttribute('data-code-footer')) footer = child;
    else if (
      child.tagName === 'BR' &&
      !child.hasAttribute('data-lexical-managed-linebreak')
    )
      lines++;
  }
  const fold = element.getAttribute('data-code-fold');
  return {
    header,
    preview,
    footer,
    language: element.getAttribute('data-language'),
    fold,
    // Only folding shows the count, so Enter elsewhere re-renders nothing.
    lines: fold ? lines : 0,
  };
}

function sameChrome(prev: CodeBlockChrome | undefined, next: CodeBlockChrome) {
  return (
    prev?.header === next.header &&
    prev.preview === next.preview &&
    prev.footer === next.footer &&
    prev.fold === next.fold &&
    prev.lines === next.lines &&
    prev.language === next.language
  );
}

const foldListeners = new WeakMap<LexicalEditor, Set<() => void>>();

/** Folding is not an edit, so Lexical reports no mutation for it. */
export function notifyCodeFold(editor: LexicalEditor): void {
  for (const listener of foldListeners.get(editor) ?? []) listener();
}

/** Re-notifies only when a block's chrome or its language actually changes. */
export function codeBlockChrome(editor: LexicalEditor) {
  const chrome: Chrome = new Map();
  const read = (key: NodeKey): boolean => {
    const element = editor.getElementByKey(key);
    if (!element) return chrome.delete(key);
    const next = chromeOf(element);
    if (sameChrome(chrome.get(key), next)) return false;
    chrome.set(key, next);
    return true;
  };
  return {
    initialValueFn: () => chrome,
    subscribe: (notify: (value: Chrome) => void) => {
      const update = (keys: Iterable<NodeKey>) => {
        let changed = false;
        for (const key of keys) changed = read(key) || changed;
        if (changed) notify(new Map(chrome));
      };
      const updateAll = () => update([...chrome.keys()]);
      const listeners = foldListeners.get(editor) ?? new Set();
      foldListeners.set(editor, listeners.add(updateAll));
      const unregister = [
        editor.registerMutationListener(
          CodeNode,
          (mutations) => update(mutations.keys()),
          { skipInitialization: false }
        ),
        // A switch on a group changes its parts without touching their nodes.
        editor.hasNodes([CodeGroupNode])
          ? editor.registerMutationListener(CodeGroupNode, updateAll)
          : () => {},
        () => listeners.delete(updateAll),
      ];
      return () => {
        for (const stop of unregister) stop();
      };
    },
  };
}
