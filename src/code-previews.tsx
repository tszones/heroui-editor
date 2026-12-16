import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { createPortal } from 'react-dom';

import { codeBlockChrome } from './code-chrome.ts';
import { isMermaidLanguage } from './mermaid-diagram.ts';
import { MermaidPreview } from './mermaid-preview.tsx';

/** Mounts a diagram under every code block whose language is Mermaid. */
export function CodeBlockPreviews() {
  const chrome = useLexicalSubscription(codeBlockChrome);
  return Array.from(chrome, ([key, { preview, language }]) =>
    preview && isMermaidLanguage(language)
      ? createPortal(<MermaidPreview blockKey={key} />, preview, key)
      : null
  );
}
