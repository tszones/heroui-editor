import { Button } from '@heroui/react';
import { $isCodeNode } from '@lexical/code';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import { $getNodeByKey, type NodeKey } from 'lexical';
import { Check, Copy, CopyX } from 'lucide-react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { codeBlockChrome } from './code-chrome.ts';
import { CodeLanguageMenu } from './code-language-menu.tsx';
import { useEditorMessages } from './editor-messages.tsx';

function CopyCode({ blockKey }: { blockKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  const { code } = useEditorMessages();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const reset = useRef<number>(undefined);
  const copy = async () => {
    const source = editor.read(() => {
      const node = $getNodeByKey(blockKey);
      return $isCodeNode(node) ? node.getTextContent() : null;
    });
    if (source === null) return;
    try {
      await navigator.clipboard.writeText(source);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setStatus('idle'), 1800);
  };
  const Icon = status === 'copied' ? Check : status === 'failed' ? CopyX : Copy;
  const label =
    status === 'copied'
      ? code.copied
      : status === 'failed'
        ? code.copyFailed
        : code.copy;
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={status === 'idle' ? code.copyAria : label}
      onPress={copy}
      className="h-8 min-w-0 gap-1.5 rounded-md px-2 text-xs text-muted"
    >
      <Icon className="size-3.5" />
      <span aria-live="polite">{label}</span>
    </Button>
  );
}

/** One header for each mounted block. No positioning or scroll listeners. */
export function CodeBlockControls() {
  const [editor] = useLexicalComposerContext();
  const chrome = useLexicalSubscription(codeBlockChrome);
  return Array.from(chrome, ([key, { header, language }]) =>
    header
      ? createPortal(
          <span className="-mt-1.5 -me-2 mb-1 flex select-none items-center justify-between gap-2 font-sans text-xs font-medium text-muted">
            <CodeLanguageMenu
              editor={editor}
              language={language}
              blockKey={key}
              className="-ms-2 h-8 min-w-0 pe-2 text-muted hover:text-foreground"
            />
            <CopyCode blockKey={key} />
          </span>,
          header,
          key
        )
      : null
  );
}
