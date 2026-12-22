import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { codeBlockChrome } from './code-chrome.ts';
import { codePart, warmMermaid } from './code-on-demand.ts';
import { isMermaidLanguage } from './mermaid-language.ts';

/** Mounts a diagram under every code block whose language is Mermaid. */
export function CodeBlockPreviews() {
  const chrome = useLexicalSubscription(codeBlockChrome);
  const code = useSyncExternalStore(
    codePart.listen,
    codePart.read,
    codePart.readOnServer
  );
  if (!('module' in code)) {
    const languages = Array.from(chrome.values(), (block) => block.language);
    return languages.some(isMermaidLanguage) ? (
      <span hidden ref={warmMermaid} />
    ) : null;
  }
  const { MermaidPreview } = code.module;
  return Array.from(chrome, ([key, { preview, language }]) =>
    preview && isMermaidLanguage(language)
      ? createPortal(<MermaidPreview blockKey={key} />, preview, key)
      : null
  );
}
